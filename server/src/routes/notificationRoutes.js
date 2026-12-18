import { Router } from "express";
import { protect } from "../middleware/auth.js";
import Message from "../models/Message.js";
import Post from "../models/Post.js";
import User from "../models/User.js";

const router = Router();

// 1. User ke notifications layein (unread messages + recent posts)
router.get("/", protect, async (req, res) => {
  try {
    // 1. Unread messages (jo aapko mile hain aur read nahi hue)
    const unreadMessages = await Message.find({
      receiver: req.user._id,
      read: false
    })
      .populate("sender", "firstName lastName")
      .populate("post", "title")
      .sort({ createdAt: -1 })
      .limit(20);

    // 2. Recent posts (jo aapne nahi banaye, last 24 hours ke andar)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentPosts = await Post.find({
      author: { $ne: req.user._id },
      status: "Active",
      createdAt: { $gte: yesterday }
    })
      .populate("author", "firstName lastName")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      unreadMessages: unreadMessages.map((m) => ({
        id: m._id,
        type: "message",
        title: `New message from ${m.sender?.firstName || "Someone"}`,
        subtitle: m.text,
        postId: m.post?._id,
        userId: m.sender?._id,
        createdAt: m.createdAt,
      })),
      recentPosts: recentPosts.map((p) => ({
        id: p._id,
        type: "post",
        title: `New ${p.type.toLowerCase()} item posted: ${p.title}`,
        subtitle: `By ${p.author?.firstName || "Someone"}`,
        postId: p._id,
        createdAt: p.createdAt,
      })),
    });
  } catch (err) {
    console.error("Notification Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 2. Message ko read mark karein (jab user chat open kare)
router.put("/messages/:messageId/read", protect, async (req, res) => {
  try {
    await Message.findByIdAndUpdate(req.params.messageId, { read: true });
    res.json({ message: "Message marked as read" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;