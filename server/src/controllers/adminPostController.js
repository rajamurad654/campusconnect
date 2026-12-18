import Post from "../models/Post.js";
import User from "../models/User.js";

export const getAllPostsAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const { status, type, search } = req.query;

    const filter = {};

    // Frontend chote letters bhejta hai (active, resolved) — Model mein Capital hain
    if (status && status !== "all") {
      const map = { active: "Active", resolved: "Resolved", pending: "Pending" };
      filter.status = map[status.toLowerCase()] || status;
    }
    if (type && type !== "all") {
      const map = { lost: "Lost", found: "Found" };
      filter.type = map[type.toLowerCase()] || type;
    }
    if (search) filter.title = { $regex: search, $options: "i" };

    const total = await Post.countDocuments(filter);

    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const populatedPosts = await Promise.all(
      posts.map(async (p) => {
        let postObj = p.toObject();
        const userId = p.author || p.owner || p.user;

        if (userId) {
          const user = await User.findById(userId).select("firstName lastName email misId");
          if (user) {
            postObj.owner = user;
            postObj.author = user;
          }
        }

        // Handover details populate karein
        if (p.handover) {
          const ho = {};
          if (p.handover.givenTo) {
            const givenUser = await User.findById(p.handover.givenTo).select("firstName lastName misId");
            if (givenUser) ho.givenTo = givenUser;
          }
          if (p.handover.returnedBy) {
            const returnUser = await User.findById(p.handover.returnedBy).select("firstName lastName misId");
            if (returnUser) ho.returnedBy = returnUser;
          }
          ho.resolvedAt = p.handover.resolvedAt;
          postObj.handover = ho;
        }

        return postObj;
      })
    );

    return res.json({ posts: populatedPosts, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error("Admin Posts Error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

export const updatePostAdmin = async (req, res) => {
  try {
    const { title, description, category, location, status } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });

    if (title !== undefined) post.title = title;
    if (description !== undefined) post.description = description;
    if (category !== undefined) post.category = category;
    if (location !== undefined) post.location = location;
    if (status !== undefined) post.status = status;

    await post.save();
    return res.json({ message: "Post updated.", post });
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
};

export const deletePostAdmin = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });

    await post.deleteOne();
    return res.json({ message: "Post deleted by admin." });
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
};