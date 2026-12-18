import mongoose from "mongoose";

const claimSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    answers: [{ question: String, answer: String }], // Jo user ne jawab diye
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

export default mongoose.model("Claim", claimSchema);