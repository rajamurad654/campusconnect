import { Router } from "express";
import { createPost, getPosts } from "../controllers/postController.js";
import { protect } from "../middleware/auth.js";
import { uploadImages } from "../middleware/upload.js";
import Claim from "../models/Claim.js";
import Post from "../models/Post.js";

const router = Router();

router.get("/", protect, getPosts);
router.post("/", protect, uploadImages, createPost);

// 1. My Claims (Finder ke liye)
router.get("/my-claims", protect, async (req, res) => {
  try {
    const allClaims = await Claim.find()
      .populate("claimant", "firstName lastName misId")
      .populate({
        path: "post",
        select: "title category author owner user createdBy _id status handover"
      })
      .sort({ createdAt: -1 });

    const myClaims = allClaims.filter((claim) => {
      if (!claim.post) return false;
      const p = claim.post;
      const postOwnerId = p.author || p.owner || p.user || p.createdBy;
      return postOwnerId && postOwnerId.toString() === req.user._id.toString();
    });

    res.json(myClaims);
  } catch (err) {
    console.error("My Claims Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 2. Claim Submit
router.post("/:id/claim", protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const postOwnerId = post.author || post.owner || post.user || post.createdBy;
    if (postOwnerId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot claim your own post" });
    }

    const existingClaim = await Claim.findOne({ post: post._id, claimant: req.user._id });
    if (existingClaim) return res.status(400).json({ message: "You have already claimed this item" });

    const newClaim = await Claim.create({
      post: post._id,
      claimant: req.user._id,
      answers: req.body.answers || [],
      status: "pending"
    });

    res.status(201).json({ message: "Claim submitted successfully! Waiting for finder's approval.", claim: newClaim });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// 3. Post ke saare claims dekhne ka route
router.get("/:id/claims", protect, async (req, res) => {
  try {
    const claims = await Claim.find({ post: req.params.id }).populate("claimant", "firstName lastName misId");
    res.json(claims);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// 4. Claim Approve karne ka route (SIRF approve karega, post active rahegi)
router.put("/claims/:claimId/approve", protect, async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.claimId);
    if (!claim) return res.status(404).json({ message: "Claim not found" });
    
    claim.status = "approved";
    await claim.save();
    
    // NOTE: Post ko resolved NAHI karenge. Post active rahegi jab tak chat mein resolve na ho.
    
    res.json({ message: "Claim approved! You can now chat with the claimant." });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// 5. Claim Reject karne ka route
router.put("/claims/:claimId/reject", protect, async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.claimId);
    if (!claim) return res.status(404).json({ message: "Claim not found" });
    
    claim.status = "rejected";
    await claim.save();
    
    res.json({ message: "Claim rejected." });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// 6. NAYA: Post Resolve karne ka route (Handover details ke sath)
router.put("/:postId/resolve", protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    // Handover details body se aayengi
    const { handoverTo, returnedBy } = req.body;

    post.status = "Resolved";
    // Handover info Post mein save karein
    post.handover = {
      givenTo: handoverTo,       // Claimant ID
      returnedBy: returnedBy,    // Finder ID
      resolvedAt: new Date()
    };

    await post.save();

    // Jis claim ko approve kiya tha usko bhi confirm kar dein
    await Claim.updateMany(
      { post: post._id, status: "approved" },
      { $set: { status: "completed" } }
    );

    res.json({ message: "Post marked as resolved with handover details.", post });
  } catch (err) {
    console.error("Resolve Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});
   // 7. NAYA: Lost post par "I found this" — chat start karein
router.post("/:id/found", protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    if (post.type !== "Lost") {
      return res.status(400).json({ message: "This is not a lost post" });
    }

    const postOwnerId = post.author || post.owner || post.user || post.createdBy;
    if (postOwnerId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot respond to your own lost post" });
    }

    // Agar pehle se koi chat/claim hai toh check karein
    const existingClaim = await Claim.findOne({ post: post._id, claimant: req.user._id });
    if (existingClaim) {
      return res.status(400).json({ message: "You have already responded to this post" });
    }

    // Claim create karein (status approved — kyunki chat direct open hogi)
    const newClaim = await Claim.create({
      post: post._id,
      claimant: req.user._id,
      answers: [],
      status: "approved" // Direct approved taake chat open ho jaye
    });

    res.status(201).json({ 
      message: "Chat opened! You can now talk to the owner.", 
      claim: newClaim 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;