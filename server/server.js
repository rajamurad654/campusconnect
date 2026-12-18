import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http"; // <-- Naya import
import { Server } from "socket.io"; // <-- Naya import
import connectDB from "./src/config/db.js";
import authRoutes from "./src/routes/authRoutes.js";
import postRoutes from "./src/routes/postRoutes.js";
import profileRoutes from "./src/routes/profileRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";
import complaintRoutes from "./src/routes/complaintRoutes.js";
import messageRoutes from "./src/routes/messageRoutes.js"; // <-- Naya import
import notificationRoutes from "./src/routes/notificationRoutes.js";

const app = express();

const allowedOrigins = String(process.env.CLIENT_URL ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/messages", messageRoutes); // <-- Naya route
app.use("/api/notifications", notificationRoutes); // <-- Naya route

// ==========================================
// SOCKET.IO SETUP
// ==========================================
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins.length > 0 ? allowedOrigins : "*",
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  console.log("🟢 A user connected:", socket.id);

  // User apna ID register kare (jab wo chat page khole)
  socket.on("register", (userId) => {
    socket.join(userId);
  });

  // Jab koi message bheje
  socket.on("send_message", (data) => {
    // Receiver ko message bhejein
    io.to(data.receiver).emit("receive_message", data);
  });

  socket.on("disconnect", () => {
    console.log("🔴 User disconnected");
  });
});

const PORT = process.env.PORT || 5000;
connectDB().then(() =>
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`))
);