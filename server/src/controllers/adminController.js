import mongoose from "mongoose";
import User from "../models/User.js";
import Post from "../models/Post.js";
import MisId from "../models/MisId.js";
import AdminLog from "../models/AdminLog.js";
import Complaint, { COMPLAINT_TYPES } from "../models/Complaint.js";
import { deleteImagesByUrl } from "../config/cloudinary.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cleanReason = (r) => String(r ?? "").trim().slice(0, 300);

export const getOverview = async (req, res) => {
  try {
    const [students, blocked, posts, active, resolved, lost, found, misTotal, misUsed] =
      await Promise.all([
        User.countDocuments({ role: "student" }),
        User.countDocuments({ role: "student", isActive: false }),
        Post.countDocuments(),
        Post.countDocuments({ status: "Active" }),
        Post.countDocuments({ status: "Resolved" }),
        Post.countDocuments({ type: "Lost" }),
        Post.countDocuments({ type: "Found" }),
        MisId.countDocuments(),
        MisId.countDocuments({ isUsed: true }),
      ]);

    res.json({
      students: { total: students, blocked, active: students - blocked },
      posts: { total: posts, active, resolved, lost, found },
      misIds: { total: misTotal, used: misUsed },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const listStudents = async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = { role: "student" };
    if (status === "active") filter.isActive = true;
    if (status === "blocked") filter.isActive = false;

    // har lafz naam, email, MIS ID ya department me kahin bhi mile
    const words = String(q ?? "").trim().slice(0, 100).split(/\s+/).filter(Boolean).slice(0, 4);
    if (words.length) {
      filter.$and = words.map((w) => {
        const rx = new RegExp(escapeRegex(w), "i");
        return {
          $or: [{ firstName: rx }, { lastName: rx }, { email: rx }, { misId: rx }, { department: rx }],
        };
      });
    }

    const students = await User.find(filter)
      .select("firstName lastName email misId department isActive blockReason createdAt")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const counts = await Post.aggregate([
      { $match: { author: { $in: students.map((s) => s._id) } } },
      { $group: { _id: "$author", n: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.n]));

    res.json(
      students.map((s) => ({ ...s, postCount: countMap.get(String(s._id)) ?? 0 }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

async function findStudent(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: "Invalid student id" });
    return null;
  }
  const student = await User.findById(id);
  if (!student || student.role !== "student") {
    res.status(404).json({ message: "Student not found" });
    return null;
  }
  return student;
}

const writeLog = (req, action, student, reason) =>
  AdminLog.create({
    admin: req.user._id,
    adminEmail: req.user.email,
    action,
    targetName: `${student.firstName} ${student.lastName}`,
    targetMisId: student.misId,
    reason,
  });

export const blockStudent = async (req, res) => {
  try {
    const student = await findStudent(req, res);
    if (!student) return;
    const reason = cleanReason(req.body?.reason);
    if (!reason) {
      return res.status(400).json({ message: "Please enter a reason for blocking" });
    }
    await User.updateOne({ _id: student._id }, { isActive: false, blockReason: reason });
    await writeLog(req, "block", student, reason);
    res.json({ message: "Student blocked" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const unblockStudent = async (req, res) => {
  try {
    const student = await findStudent(req, res);
    if (!student) return;
    await User.updateOne(
      { _id: student._id },
      { isActive: true, $unset: { blockReason: "" } }
    );
    await writeLog(req, "unblock", student, "");
    res.json({ message: "Student unblocked" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteStudent = async (req, res) => {
  try {
    const student = await findStudent(req, res);
    if (!student) return;
    const reason = cleanReason(req.body?.reason);
    if (!reason) {
      return res.status(400).json({ message: "Please enter a reason for deleting" });
    }

    const posts = await Post.find({ author: student._id }).select("images");
    const urls = posts.flatMap((p) => p.images ?? []);
    if (student.profileImage) urls.push(student.profileImage);

    await Post.deleteMany({ author: student._id });
    await User.deleteOne({ _id: student._id });
    // MIS ID "used" hi rehti hai, taake nikala hua student dobara register na kar sake
    await writeLog(req, "delete_student", student, reason);
    await deleteImagesByUrl(urls);

    res.json({ message: "Student deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
const DAY = 24 * 60 * 60 * 1000;
const ACTIONS = ["Warn User", "Delete Post", "Block Account", "Resolve"];

const logAction = (req, action, targetName, targetMisId, reason) =>
  AdminLog.create({
    admin: req.user._id,
    adminEmail: req.user.email,
    action,
    targetName,
    targetMisId,
    reason,
  });

export const listComplaints = async (req, res) => {
  try {
    const { q, status, type, range } = req.query;
    const filter = {};
    if (status === "Pending" || status === "Resolved") filter.status = status;
    if (COMPLAINT_TYPES.includes(type)) filter.type = type;

    if (range === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      filter.createdAt = { $gte: start };
    } else if (range === "7d" || range === "30d") {
      filter.createdAt = { $gte: new Date(Date.now() - (range === "7d" ? 7 : 30) * DAY) };
    }

    // ID, post ka naam, description ya complaint karne wale student ka naam/MIS ID
    const term = String(q ?? "").trim().slice(0, 100);
    if (term) {
      const rx = new RegExp(escapeRegex(term), "i");
      const words = term.split(/\s+/).filter(Boolean).slice(0, 4);
      const people = await User.find({
        $and: words.map((w) => {
          const r = new RegExp(escapeRegex(w), "i");
          return { $or: [{ firstName: r }, { lastName: r }, { misId: r }] };
        }),
      })
        .select("_id")
        .limit(50);
      filter.$or = [
        { complaintId: rx },
        { postTitle: rx },
        { description: rx },
        { complainant: { $in: people.map((p) => p._id) } },
      ];
    }

    const items = await Complaint.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .populate("complainant", "firstName lastName misId");
    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid complaint id" });
    }
    const complaint = await Complaint.findById(id)
      .populate("complainant", "firstName lastName email misId")
      .populate("targetUser", "firstName lastName email misId isActive warnings");
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const post = complaint.relatedPost
      ? await Post.findById(complaint.relatedPost)
          .select("-verification.answerHash -verificationAnswerHash")
          .populate("author", "firstName lastName misId")
      : null;

    res.json({ complaint, post });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const resolveComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid complaint id" });
    }

    const action = req.body?.action;
    const comment = String(req.body?.comment ?? "").trim().slice(0, 500);
    if (!ACTIONS.includes(action)) {
      return res.status(400).json({ message: "Please choose an action" });
    }
    if (!comment) {
      return res.status(400).json({ message: "Please write a comment for the student" });
    }

    const complaint = await Complaint.findById(id);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });
    if (complaint.status !== "Pending") {
      return res.status(400).json({ message: "This complaint is already resolved" });
    }

    // pehle sab check, taake kuch adhura na rahe
    let target = null;
    if (action === "Warn User" || action === "Block Account") {
      target = complaint.targetUser ? await User.findById(complaint.targetUser) : null;
      if (!target) {
        return res.status(400).json({
          message: "No reported user is linked to this complaint (or the account no longer exists)",
        });
      }
      if (target.role !== "student") {
        return res.status(400).json({ message: "Only student accounts can be warned or blocked" });
      }
    }
    let post = null;
    if (action === "Delete Post") {
      post = complaint.relatedPost ? await Post.findById(complaint.relatedPost) : null;
      if (!post) {
        return res.status(400).json({
          message: "No post is linked to this complaint (or it was already deleted)",
        });
      }
    }

    // double click se bachao: sirf ek hi baar resolve ho sakti hai
    const claimed = await Complaint.findOneAndUpdate(
      { _id: complaint._id, status: "Pending" },
      {
        $set: {
          status: "Resolved",
          resolution: { action, comment, resolvedAt: new Date(), resolvedBy: req.user._id },
        },
      }
    );
    if (!claimed) {
      return res.status(400).json({ message: "This complaint is already resolved" });
    }

    try {
      const note = `${complaint.complaintId}: ${comment}`;
      if (action === "Warn User") {
        await User.updateOne({ _id: target._id }, { $push: { warnings: { message: comment } } });
        await logAction(req, "warn", `${target.firstName} ${target.lastName}`, target.misId, note);
      } else if (action === "Block Account") {
        await User.updateOne({ _id: target._id }, { isActive: false, blockReason: comment });
        await logAction(req, "block", `${target.firstName} ${target.lastName}`, target.misId, note);
      } else if (action === "Delete Post") {
        const urls = post.images ?? [];
        await Post.deleteOne({ _id: post._id });
        await logAction(req, "delete_post", post.title, "", note);
        await deleteImagesByUrl(urls);
      } else {
        await logAction(req, "resolve_complaint", complaint.complaintId, "", comment);
      }
    } catch (err) {
      // action fail ho to complaint wapas Pending
      await Complaint.updateOne(
        { _id: complaint._id },
        { $set: { status: "Pending" }, $unset: { resolution: "" } }
      );
      throw err;
    }

    res.json({ message: "Complaint resolved" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};