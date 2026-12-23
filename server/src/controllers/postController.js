import bcrypt from "bcryptjs";
import Post, { CATEGORIES } from "../models/Post.js";
import { uploadBuffer, deleteImages } from "../config/cloudinary.js";

export const createPost = async (req, res) => {
  const files = req.files ?? [];
  let uploaded = [];

  try {
    // ==========================================
    // POST LIMIT CHECK (3 posts per day)
    // ==========================================
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const todayCount = await Post.countDocuments({
      author: req.user._id,
      createdAt: { $gte: oneDayAgo },
    });
    if (todayCount >= 3) {
      return res.status(429).json({
        message: "You can only post 3 items per day. Please try again tomorrow.",
      });
    }

    const {
      type,
      title,
      description,
      category,
      location,
      dateTime,
      color,
      features,
    } = req.body;

    // form-data me verification JSON string ban kar aati hai
    let { verification } = req.body;
    if (typeof verification === "string") {
      try {
        verification = JSON.parse(verification);
      } catch {
        verification = [];
      }
    }

    // sirf yeh fields lo (status aur author body se kabhi nahi)
    const data = {
      type,
      title,
      description,
      category,
      location,
      color,
      features,
      author: req.user._id,
    };
    if (dateTime) data.dateTime = dateTime;

    if (type === "Found") {
      const pairs = [];
      for (const p of Array.isArray(verification) ? verification : []) {
        const question = String(p?.question ?? "").trim();
        const answer = String(p?.answer ?? "").trim();
        if (!question && !answer) continue;
        if (!question || !answer) {
          return res
            .status(400)
            .json({ message: "Each verification question needs an answer" });
        }
        pairs.push({ question, answer });
      }

      if (pairs.length < 1) {
        return res.status(400).json({
          message:
            "Add at least one verification question and answer for found items",
        });
      }
      if (pairs.length > 3) {
        return res
          .status(400)
          .json({ message: "You can add at most 3 verification questions" });
      }

      data.verification = await Promise.all(
        pairs.map(async (p) => ({
          question: p.question,
          answerHash: await bcrypt.hash(p.answer.toLowerCase(), 10),
        }))
      );
    }

    // sab check ke baad photos Cloudinary par bhejo
    try {
      uploaded = await Promise.all(files.map((f) => uploadBuffer(f.buffer)));
    } catch (e) {
      console.error(e);
      return res
        .status(502)
        .json({ message: "Photo upload failed. Please try again." });
    }
    data.images = uploaded.map((u) => u.secure_url);

    const post = await Post.create(data);

    // jawab (hash bhi) wapas kabhi nahi bhejna, sirf sawal
    const result = post.toObject();
    result.verification = result.verification.map((v) => ({
      question: v.question,
    }));

    res
      .status(201)
      .json({ message: "Post created successfully", post: result });
  } catch (err) {
    // post na bane to Cloudinary par gayi photos wapas hata do
    if (uploaded.length) await deleteImages(uploaded.map((u) => u.public_id));
    if (err.name === "ValidationError") {
      const first = Object.values(err.errors)[0];
      return res.status(400).json({ message: first.message });
    }
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getPosts = async (req, res) => {
  try {
    const { q, type, category, location, range, sort, status } = req.query;
    const filter = {};

    if (status && ["Active", "Resolved", "Pending"].includes(status)) {
      filter.status = status;
    }
    if (type === "Lost" || type === "Found") filter.type = type;
    if (CATEGORIES.includes(category)) filter.category = category;

    const keyword = String(q ?? "").trim().slice(0, 100);
    if (keyword) {
      const rx = new RegExp(escapeRegex(keyword), "i");
      filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
    }

    const place = String(location ?? "").trim().slice(0, 100);
    if (place) filter.location = new RegExp(escapeRegex(place), "i");

    if (range === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      filter.dateTime = { $gte: start };
    } else if (range === "7d" || range === "30d") {
      const days = range === "7d" ? 7 : 30;
      filter.dateTime = { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
    }

    const order = sort === "oldest" ? 1 : -1;

    const posts = await Post.find(filter)
      .select("-verification.answerHash -verificationAnswerHash")
      .sort({ dateTime: order, createdAt: order })
      .limit(100)
      .populate("author", "firstName lastName")
      .populate("handover.givenTo", "firstName lastName")
      .populate("handover.returnedBy", "firstName lastName");

    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};