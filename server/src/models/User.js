import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    misId: { type: String, required: true, unique: true },
    department: String,
    role: { type: String, enum: ["student", "admin"], default: "student" },
    isActive: { type: Boolean, default: true },
    blockReason: String,
    profileImage: String,
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: Date,
        passwordChangedAt: Date,
            warnings: [{ message: String, createdAt: { type: Date, default: Date.now } }],
    resetOtpHash: { type: String, select: false },
    resetOtpExpires: Date,
        resetOtpHash: { type: String, select: false },
    resetOtpExpires: Date,
    resetOtpAttempts: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);