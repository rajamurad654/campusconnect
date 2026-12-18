import multer from "multer";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) =>
    TYPES.includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error("Only JPG, PNG or WEBP images are allowed")),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});

export function uploadImages(req, res, next) {
  upload.array("images", 5)(req, res, (err) => {
    if (!err) return next();
    let message = err.message;
    if (err.code === "LIMIT_FILE_SIZE") message = "Each photo must be under 5 MB";
    if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT")
      message = "You can upload at most 5 photos";
    res.status(400).json({ message });
  });
}
export function uploadEvidence(req, res, next) {
  upload.single("evidence")(req, res, (err) => {
    if (!err) return next();
    let message = err.message;
    if (err.code === "LIMIT_FILE_SIZE") message = "Screenshot must be under 5 MB";
    if (err.code === "LIMIT_UNEXPECTED_FILE") message = "Only one screenshot can be uploaded";
    res.status(400).json({ message });
  });
}