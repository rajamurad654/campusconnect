import mongoose from "mongoose";

const adminLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    adminEmail: String,
    action: {
      type: String,
      enum: ["block", "unblock", "delete_student", "warn", "delete_post", "resolve_complaint"],
      required: true,
    },
    targetName: String,
    targetMisId: String,
    reason: String,
  },
  { timestamps: true }
);

export default mongoose.model("AdminLog", adminLogSchema);