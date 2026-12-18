import mongoose from "mongoose";

export const CATEGORIES = [
  "Keys",
  "Wallet",
  "Phone",
  "ID Card",
  "Laptop",
  "Book",
  "Bag",
  "Other",
];

const verificationSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 200 },
    answerHash: { type: String, required: true },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Lost", "Found"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000 },
    category: { type: String, enum: CATEGORIES, required: true },
    location: { type: String, required: true, trim: true },
    dateTime: { type: Date, default: Date.now },
    color: { type: String, trim: true },
    features: { type: String, trim: true },
    status: {
      type: String,
      enum: ["Active", "Pending", "Resolved"],
      default: "Active",
    },
    verification: { type: [verificationSchema], default: [] },
    images: [String],
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    handover: {
      givenTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      returnedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      resolvedAt: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Post", postSchema);