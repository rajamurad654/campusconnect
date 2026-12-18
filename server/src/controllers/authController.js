import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import MisId from "../models/MisId.js";
import { namesMatch } from "../utils/studentName.js";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

// ==========================================
// 1. SIGN UP (With Name + MIS ID Verification)
// ==========================================
export const signup = async (req, res) => {
  try {
    const { firstName, lastName, email, password, misId } = req.body;

    if (!firstName || !lastName || !email || !password || !misId) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (String(password).length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }

    const cleanMis = String(misId).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanFirstName = String(firstName).trim();
    const cleanLastName = String(lastName).trim();

    if (!cleanFirstName || !cleanLastName) {
      return res.status(400).json({ message: "Please enter your first and last name" });
    }

    if (await User.exists({ email: cleanEmail })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const rosterEntry = await MisId.findOne({ misId: cleanMis });
    if (!rosterEntry) {
      return res.status(400).json({ message: "Invalid MIS ID. Not found in university list." });
    }
    
    if (!rosterEntry.name?.trim()) {
      return res.status(409).json({
        message: "Student verification data is incomplete. Please contact an administrator.",
      });
    }
    
    if (!namesMatch(`${cleanFirstName} ${cleanLastName}`, rosterEntry.name)) {
      return res.status(400).json({
        message: "The name you entered does not match this MIS ID.",
      });
    }

    const claimed = await MisId.findOneAndUpdate(
      {
        _id: rosterEntry._id,
        name: rosterEntry.name,
        isUsed: false,
      },
      { $set: { isUsed: true } }
    );

    if (!claimed) {
      return res.status(400).json({
        message: "This MIS ID is already registered",
      });
    }

    try {
      const passwordHash = await bcrypt.hash(String(password), 12);
      await User.create({
        firstName: cleanFirstName,
        lastName: cleanLastName,
        email: cleanEmail,
        passwordHash,
        misId: cleanMis,
        role: "student"
      });
      return res
        .status(201)
        .json({ message: "Account created successfully. Please sign in." });
    } catch (err) {
      await MisId.updateOne({ misId: cleanMis }, { isUsed: false });
      if (err.code === 11000) {
        return res
          .status(409)
          .json({ message: "Email or MIS ID already registered" });
      }
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ==========================================
// 2. LOGIN (Updated with profileImage & department)
// ==========================================
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const invalid = () =>
      res.status(401).json({ message: "Invalid email or password" });

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    }).select("+passwordHash");

    if (!user || user.role !== "student") return invalid();

    if (user.lockUntil && user.lockUntil > Date.now()) {
      const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return res.status(423).json({
        message: `Account temporarily locked. Try again in ${mins} minute(s)`,
      });
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);

    if (!ok) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      return invalid();
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Your account is blocked" });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        misId: user.misId,
        role: user.role,
        department: user.department,     // <-- YEH ADD KIYA
        profileImage: user.profileImage, // <-- YEH ADD KIYA
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ==========================================
// 3. ME (Updated with profileImage & department)
// ==========================================
export const me = (req, res) => {
  const u = req.user;
  res.json({
    id: u._id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    misId: u.misId,
    role: u.role,
    department: u.department,     // <-- YEH ADD KIYA
    profileImage: u.profileImage, // <-- YEH ADD KIYA
  });
};

// ==========================================
// 4. CHANGE PASSWORD
// ==========================================
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Current and new password are required" });
    }
    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({ message: "New passwords do not match" });
    }
    if (String(newPassword).length < 8) {
      return res
        .status(400)
        .json({ message: "New password must be at least 8 characters" });
    }
    if (String(newPassword).length > 72) {
      return res
        .status(400)
        .json({ message: "New password is too long (max 72 characters)" });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "New password must be different from the current password",
      });
    }

    const user = await User.findById(req.user._id).select("+passwordHash");

    if (user.lockUntil && user.lockUntil > Date.now()) {
      const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return res.status(423).json({
        message: `Too many wrong attempts. Try again in ${mins} minute(s)`,
      });
    }

    const ok = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!ok) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 12);
    user.passwordChangedAt = new Date();
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    res.json({ message: "Your password has been changed. Please sign in again." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ==========================================
// 5. ADMIN LOGIN (Updated with profileImage & department)
// ==========================================
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const invalid = () =>
      res.status(401).json({ message: "Invalid email or password" });

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    }).select("+passwordHash");

    if (!user || user.role !== "admin") return invalid();

    if (user.lockUntil && user.lockUntil > Date.now()) {
      const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return res.status(423).json({
        message: `Account temporarily locked. Try again in ${mins} minute(s)`,
      });
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      return invalid();
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "This account is disabled" });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "8h",
    });

    res.json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        misId: user.misId,
        role: user.role,
        department: user.department,     // <-- YEH ADD KIYA
        profileImage: user.profileImage, // <-- YEH ADD KIYA
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};