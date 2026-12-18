import mongoose from "mongoose";

const misIdSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    misId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    isUsed: {
      type: Boolean,
      default: false,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("MisId", misIdSchema);