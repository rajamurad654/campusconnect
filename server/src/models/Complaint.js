import mongoose from "mongoose";

export const COMPLAINT_TYPES = [
  "Fake or Fraudulent Post",
  "Item Wrongfully Claimed",
  "Finder Not Responding",
  "Abusive Chat",
  "Spam",
  "Other",
];

const complaintSchema = new mongoose.Schema(
  {
    complaintId: { type: String, required: true, unique: true },
    type: { type: String, enum: COMPLAINT_TYPES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    evidence: String,
    complainant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    relatedPost: { type: mongoose.Schema.Types.ObjectId, ref: "Post" },
    postTitle: String,
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    status: { type: String, enum: ["Pending", "Resolved"], default: "Pending" },
    editedAt: Date,
    resolution: {
      action: String,
      comment: String,
      resolvedAt: Date,
      resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Complaint", complaintSchema);