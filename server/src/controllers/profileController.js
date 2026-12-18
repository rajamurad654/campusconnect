import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Post from "../models/Post.js";
import MisId from "../models/MisId.js";
import { deleteImagesByUrl } from "../config/cloudinary.js";

const publicUser = (u) => ({
  id: u._id,
  firstName: u.firstName,
  lastName: u.lastName,
  email: u.email,
  misId: u.misId,
  department: u.department ?? "",
  role: u.role,
  profileImage: u.profileImage ?? "",
  createdAt: u.createdAt,
    warnings: (u.warnings ?? []).map((w) => ({ message: w.message, createdAt: w.createdAt })),
});

export const getProfile = async (req, res) => {
  try {
    const posts = await Post.find({ author: req.user._id })
      .select("-verification.answerHash -verificationAnswerHash")
      .sort({ createdAt: -1 });

    const stats = {
      totalPosts: posts.length,
      active: posts.filter((p) => p.status === "Active").length,
      recovered: posts.filter((p) => p.status === "Resolved").length,
    };

    res.json({ user: publicUser(req.user), stats, posts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, department } = req.body;
    const changes = {};

    if (firstName !== undefined) {
      const v = String(firstName).trim();
      if (!v) return res.status(400).json({ message: "First name cannot be empty" });
      if (v.length > 50) return res.status(400).json({ message: "First name is too long" });
      changes.firstName = v;
    }
    if (lastName !== undefined) {
      const v = String(lastName).trim();
      if (!v) return res.status(400).json({ message: "Last name cannot be empty" });
      if (v.length > 50) return res.status(400).json({ message: "Last name is too long" });
      changes.lastName = v;
    }
    if (department !== undefined) {
      changes.department = String(department).trim().slice(0, 100);
    }

    // email aur MIS ID kabhi nahi badalte
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: changes },
      { new: true, runValidators: true }
    );

    res.json({ message: "Profile updated successfully", user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteProfile = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res
        .status(400)
        .json({ message: "Password is required to delete your account" });
    }

    const user = await User.findById(req.user._id).select("+passwordHash");
    if (user.role !== "student") {
      return res
        .status(403)
        .json({ message: "Admin accounts cannot be deleted here" });
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Incorrect password" });

    // photos ke raaste pehle nikaal lo
    const posts = await Post.find({ author: user._id }).select("images");
    const urls = posts.flatMap((p) => p.images ?? []);
    if (user.profileImage) urls.push(user.profileImage);

    await Post.deleteMany({ author: user._id });
    await User.deleteOne({ _id: user._id });
    // MIS ID wapas free, taake student dobara sign up kar sake
    await MisId.updateOne({ misId: user.misId }, { isUsed: false });

    // Cloudinary se photos hatana (best effort)
    await deleteImagesByUrl(urls);

    res.json({ message: "Account deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};