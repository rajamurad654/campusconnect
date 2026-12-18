import crypto from "node:crypto";
import mongoose from "mongoose";
import Complaint, { COMPLAINT_TYPES } from "../models/Complaint.js";
import Post from "../models/Post.js";
import { uploadBuffer, deleteImagesByUrl } from "../config/cloudinary.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const newComplaintId = () =>
  `CMP-${Date.now().toString(36).toUpperCase()}${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;

const HIDE = "-complainant -targetUser";

export const createComplaint = async (req, res) => {
  let uploadedUrl = null;
  try {
    const { type, description, relatedPost } = req.body;
    const text = String(description ?? "").trim();

    if (!COMPLAINT_TYPES.includes(type)) {
      return res.status(400).json({ message: "Please choose a complaint type" });
    }
    if (!text) return res.status(400).json({ message: "Please describe the problem" });
    if (text.length > 1000) {
      return res.status(400).json({ message: "Description is too long (max 1000 characters)" });
    }

    const pending = await Complaint.countDocuments({
      complainant: req.user._id,
      status: "Pending",
    });
    if (pending >= 10) {
      return res.status(429).json({
        message: "You already have 10 pending complaints. Please wait for them to be resolved.",
      });
    }

    const data = {
      complaintId: newComplaintId(),
      type,
      description: text,
      complainant: req.user._id,
    };

    if (relatedPost) {
      if (!mongoose.isValidObjectId(relatedPost)) {
        return res.status(400).json({ message: "Invalid related post" });
      }
      const post = await Post.findById(relatedPost).select("title author");
      if (!post) return res.status(400).json({ message: "The related post was not found" });
      if (String(post.author) === String(req.user._id)) {
        return res.status(400).json({ message: "You cannot report your own post" });
      }
      data.relatedPost = post._id;
      data.postTitle = post.title;
      data.targetUser = post.author;
    }

    if (req.file) {
      try {
        const up = await uploadBuffer(req.file.buffer);
        uploadedUrl = up.secure_url;
      } catch (e) {
        console.error(e);
        return res.status(502).json({ message: "Screenshot upload failed. Please try again." });
      }
      data.evidence = uploadedUrl;
    }

    const complaint = await Complaint.create(data);
    const result = complaint.toObject();
    delete result.complainant;
    delete result.targetUser;

    res.status(201).json({
      message: `Complaint submitted. Your complaint ID is ${complaint.complaintId}.`,
      complaint: result,
    });
  } catch (err) {
    if (uploadedUrl) await deleteImagesByUrl([uploadedUrl]);
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: Object.values(err.errors)[0].message });
    }
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const listMine = async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = { complainant: req.user._id };
    if (status === "Pending" || status === "Resolved") filter.status = status;

    const term = String(q ?? "").trim().slice(0, 100);
    if (term) {
      const rx = new RegExp(escapeRegex(term), "i");
      filter.$or = [{ complaintId: rx }, { type: rx }];
    }

    const items = await Complaint.find(filter)
      .select(HIDE)
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

async function findOwn(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: "Invalid complaint id" });
    return null;
  }
  const c = await Complaint.findOne({ _id: id, complainant: req.user._id });
  if (!c) {
    res.status(404).json({ message: "Complaint not found" });
    return null;
  }
  return c;
}

export const updateMine = async (req, res) => {
  let uploadedUrl = null;
  try {
    const c = await findOwn(req, res);
    if (!c) return;
    if (c.status !== "Pending") {
      return res.status(400).json({ message: "Resolved complaints cannot be changed" });
    }

    const changes = { editedAt: new Date() };

    if (req.body.description !== undefined) {
      const text = String(req.body.description).trim();
      if (!text) return res.status(400).json({ message: "Please describe the problem" });
      if (text.length > 1000) {
        return res.status(400).json({ message: "Description is too long (max 1000 characters)" });
      }
      changes.description = text;
    }

    if (req.file) {
      try {
        const up = await uploadBuffer(req.file.buffer);
        uploadedUrl = up.secure_url;
      } catch (e) {
        console.error(e);
        return res.status(502).json({ message: "Screenshot upload failed. Please try again." });
      }
      changes.evidence = uploadedUrl;
    }

    // sirf tab badlo jab abhi tak Pending ho
    const updated = await Complaint.findOneAndUpdate(
      { _id: c._id, status: "Pending" },
      { $set: changes },
      { new: true, runValidators: true }
    ).select(HIDE);

    if (!updated) {
      if (uploadedUrl) await deleteImagesByUrl([uploadedUrl]);
      return res.status(400).json({ message: "Resolved complaints cannot be changed" });
    }
    if (uploadedUrl && c.evidence) await deleteImagesByUrl([c.evidence]);

    res.json({ message: "Complaint updated and sent back to the admin", complaint: updated });
  } catch (err) {
    if (uploadedUrl) await deleteImagesByUrl([uploadedUrl]);
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteMine = async (req, res) => {
  try {
    const c = await findOwn(req, res);
    if (!c) return;

    const removed = await Complaint.findOneAndDelete({ _id: c._id, status: "Pending" });
    if (!removed) {
      return res.status(400).json({ message: "Resolved complaints cannot be deleted" });
    }
    if (removed.evidence) await deleteImagesByUrl([removed.evidence]);

    res.json({ message: "Complaint deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};