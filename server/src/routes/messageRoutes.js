import { Router } from "express";
import { protect } from "../middleware/auth.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import Post from "../models/Post.js";

const router = Router();

// 1. Kisi user ki detail layein (naam ke liye)
router.get("/user/:userId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select("firstName lastName misId profileImage");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// 1. Chat history layein (aur unread ko read mark karein)
router.get("/:userId/:postId", protect, async (req, res) => {
  try {
    const { userId, postId } = req.params;
    
    // Pehle unread messages ko read mark karein (jo aapko mile hain)
    await Message.updateMany(
      { 
        sender: userId, 
        receiver: req.user._id, 
        post: postId, 
        read: false 
      },
      { $set: { read: true } }
    );
    
    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: userId, post: postId },
        { sender: userId, receiver: req.user._id, post: postId },
      ]
    }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});
// 3. Message send karein
router.post("/", protect, async (req, res) => {
  try {
    const { receiver, post, text } = req.body;
    const msg = await Message.create({
      sender: req.user._id,
      receiver,
      post,
      text
    });
    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// 4. NAYA: Meri saari chats ki list (Profile ke liye)
router.get("/my-chats", protect, async (req, res) => {
  try {
    // Un saari messages ko dhoondein jinme main sender ya receiver hoon
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }]
    }).sort({ createdAt: -1 });

    // Unique (user + post) pairs banayein
    const chatMap = new Map();
    for (const m of messages) {
      const otherUserId = m.sender.toString() === req.user._id.toString() ? m.receiver.toString() : m.sender.toString();
      const key = `${otherUserId}_${m.post}`;
      if (!chatMap.has(key)) {
        chatMap.set(key, {
          userId: otherUserId,
          postId: m.post,
          lastMessage: m.text,
          lastTime: m.createdAt,
          unreadCount: 0
        });
      }
      if (!m.read && m.receiver.toString() === req.user._id.toString()) {
        chatMap.get(key).unreadCount += 1;
      }
    }

    // Har chat ke liye dusre user ka naam aur post ka title laayein
    const chatList = await Promise.all(
      Array.from(chatMap.values()).map(async (chat) => {
        const user = await User.findById(chat.userId).select("firstName lastName misId");
        const post = await Post.findById(chat.postId).select("title");
        return {
          ...chat,
          userName: user ? `${user.firstName} ${user.lastName}` : "Unknown",
          userMisId: user?.misId,
          postTitle: post?.title || "Unknown Item"
        };
      })
    );

    res.json(chatList);
  } catch (err) {
    console.error("My Chats Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;