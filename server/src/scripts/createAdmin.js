import "dotenv/config";
import dns from "node:dns";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const [email, password, firstName = "Admin", lastName = "CampusConnect"] =
  process.argv.slice(2);

if (!email || !password) {
  console.log("Usage: node src/scripts/createAdmin.js <email> <password> [firstName] [lastName]");
  process.exit(1);
}
if (password.length < 8) {
  console.log("Password must be at least 8 characters");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);

const cleanEmail = email.trim().toLowerCase();
if (await User.exists({ email: cleanEmail })) {
  console.log("An account with this email already exists.");
  await mongoose.disconnect();
  process.exit(1);
}

await User.create({
  firstName,
  lastName,
  email: cleanEmail,
  passwordHash: await bcrypt.hash(password, 12),
  misId: `ADMIN-${Date.now()}`,
  role: "admin",
});

console.log("Admin created:", cleanEmail);
await mongoose.disconnect();