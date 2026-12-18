import express from "express";
import multer from "multer";
import { protect, adminOnly } from "../middleware/auth.js"; 
import { uploadMisIdExcel, getMisIds, deleteMisId } from "../controllers/misIdController.js";
import { getAllPostsAdmin, updatePostAdmin, deletePostAdmin } from "../controllers/adminPostController.js";
import User from "../models/User.js";
import Post from "../models/Post.js";
import MisId from "../models/MisId.js";
import Complaint from "../models/Complaint.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// 1. OVERVIEW ROUTE
router.get("/overview", protect, adminOnly, async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: "student" });
    const activeStudents = await User.countDocuments({ role: "student", isActive: true });
    const blockedStudents = await User.countDocuments({ role: "student", isActive: false });
    const totalPosts = await Post.countDocuments();
    const activePosts = await Post.countDocuments({ status: "Active" });
    const resolvedPosts = await Post.countDocuments({ status: "Resolved" });
    const lostPosts = await Post.countDocuments({ type: "Lost" });
    const foundPosts = await Post.countDocuments({ type: "Found" });
    const totalMisIds = await MisId.countDocuments();
    const usedMisIds = await MisId.countDocuments({ isUsed: true });

    res.json({
      students: { total: totalStudents, active: activeStudents, blocked: blockedStudents },
      posts: { total: totalPosts, active: activePosts, resolved: resolvedPosts, lost: lostPosts, found: foundPosts },
      misIds: { total: totalMisIds, used: usedMisIds },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// 2. STUDENTS ROUTE (With Search & Filters)
router.get("/students", protect, adminOnly, async (req, res) => {
  try {
    const { q, status } = req.query;

    let filter = { role: "student" };

    if (q) {
      filter.$or = [
        { firstName: { $regex: q, $options: "i" } },
        { lastName: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { misId: { $regex: q, $options: "i" } },
      ];
    }

    if (status === "active") {
      filter.isActive = true;
    } else if (status === "blocked") {
      filter.isActive = false;
    }

    const students = await User.find(filter).select("-passwordHash").sort({ createdAt: -1 });
    
    const studentsWithPosts = await Promise.all(
      students.map(async (student) => {
        const postCount = await Post.countDocuments({ author: student._id });
        return { ...student._doc, postCount };
      })
    );

    res.json(studentsWithPosts);
  } catch (err) {
    console.error("Students Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 3. COMPLAINTS ROUTE (List for Admin)
router.get("/complaints", protect, adminOnly, async (req, res) => {
  try {
    const { q, status, type } = req.query;

    let filter = {};
    if (q) {
      filter.$or = [
        { type: { $regex: q, $options: "i" } },
        { complaintId: { $regex: q, $options: "i" } },
        { postTitle: { $regex: q, $options: "i" } },
      ];
    }
    if (status && status !== "all") filter.status = status;
    if (type && type !== "all") filter.type = type;

    const complaints = await Complaint.find(filter).sort({ createdAt: -1 });

    const populatedComplaints = await Promise.all(
      complaints.map(async (c) => {
        let complaintObj = c.toObject();

        const userId = c.student || c.user || c.createdBy || c.complainant;

        if (userId) {
          const user = await User.findById(userId).select("firstName lastName email misId");
          if (user) {
            complaintObj.complainant = user;
            complaintObj.student = user;
            complaintObj.user = user;
          }
        }
        return complaintObj;
      })
    );

    res.json(populatedComplaints);
  } catch (err) {
    console.error("Complaint Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 4. MIS ID ROUTES (UPLOAD, GET, DELETE)
router.post("/mis-ids/upload", protect, adminOnly, upload.single("file"), uploadMisIdExcel);
router.get("/mis-ids", protect, adminOnly, getMisIds);
router.delete("/mis-ids/:id", protect, adminOnly, deleteMisId);

// 5. POST MODERATION ROUTES
router.get("/posts", protect, adminOnly, getAllPostsAdmin);
router.put("/posts/:id", protect, adminOnly, updatePostAdmin);
router.delete("/posts/:id", protect, adminOnly, deletePostAdmin);

// 6. STUDENT BLOCK / UNBLOCK ROUTE
router.patch("/students/:id/:action", protect, adminOnly, async (req, res) => {
  try {
    const { id, action } = req.params;
    const { reason } = req.body;
    
    if (action !== "block" && action !== "unblock") {
      return res.status(400).json({ message: "Invalid action" });
    }

    const student = await User.findById(id);
    if (!student) return res.status(404).json({ message: "Student not found" });

    student.isActive = action === "unblock"; 
    student.blockReason = action === "block" ? reason : undefined;
    
    await student.save();

    res.json({ 
      message: `Student ${action === "block" ? "Blocked" : "Unblocked"} successfully`, 
      student 
    });
  } catch (err) {
    console.error("Block Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 7. STUDENT DELETE ROUTE
router.delete("/students/:id", protect, adminOnly, async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found" });

    await User.findByIdAndDelete(req.params.id);
    
    res.json({ message: "Student deleted permanently" });
  } catch (err) {
    console.error("Delete Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 8. SINGLE COMPLAINT DETAIL (Sahi route — sirf ek dafa)
router.get("/complaints/:id", protect, adminOnly, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const complaintObj = complaint.toObject();

    // Complainant (jisne complaint ki)
    if (complaint.complainant) {
      const user = await User.findById(complaint.complainant).select("firstName lastName email misId");
      if (user) complaintObj.complainant = user;
    }

    // Target user (jiske against complaint hai)
    if (complaint.targetUser) {
      const target = await User.findById(complaint.targetUser).select("firstName lastName email misId isActive warnings");
      if (target) complaintObj.targetUser = target;
    }

    // Related Post — sahi se populate karein
    let postData = null;
    if (complaint.relatedPost) {
      const post = await Post.findById(complaint.relatedPost)
        .select("title category type location status images author")
        .populate("author", "firstName lastName misId");
      if (post) postData = post;
    }

    res.json({ complaint: complaintObj, post: postData });
  } catch (err) {
    console.error("Complaint Detail Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});
// 9. COMPLAINT RESOLVE ROUTE (Admin action)
router.post("/complaints/:id/resolve", protect, adminOnly, async (req, res) => {
  try {
    const { action, comment } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    complaint.status = "Resolved";
    complaint.resolution = {
      action,
      comment,
      resolvedAt: new Date(),
      resolvedBy: req.user._id,
    };
    await complaint.save();

    // Action ke hisaab se extra kaam karein
    if (action === "Block Account" && complaint.targetUser) {
      await User.findByIdAndUpdate(complaint.targetUser, { isActive: false, blockReason: comment });
    }
    if (action === "Warn User" && complaint.targetUser) {
      await User.findByIdAndUpdate(complaint.targetUser, {
        $push: { warnings: { message: comment, createdAt: new Date() } }
      });
    }
    if (action === "Delete Post" && complaint.relatedPost) {
      await Post.findByIdAndDelete(complaint.relatedPost);
    }

    res.json({ message: "Complaint resolved successfully", complaint });
  } catch (err) {
    console.error("Complaint Resolve Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;