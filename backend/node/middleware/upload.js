const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename(req, file, callback) {
    const safeBase = path.basename(file.originalname, path.extname(file.originalname))
      .replace(/[^a-z0-9_-]/gi, "-")
      .toLowerCase();
    callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeBase}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const allowed = {
  image: new Set([".jpg", ".jpeg", ".png", ".webp"]),
  video: new Set([".mp4", ".mov", ".webm"]),
};

function fileFilter(req, file, callback) {
  const extension = path.extname(file.originalname).toLowerCase();
  const valid = file.fieldname === "images"
    ? allowed.image.has(extension)
    : file.fieldname === "videos"
      ? allowed.video.has(extension)
      : false;
  callback(valid ? null : new Error(`Unsupported ${file.fieldname} file type.`), valid);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024, files: 8 },
});

module.exports = upload.fields([
  { name: "images", maxCount: 5 },
  { name: "videos", maxCount: 3 },
]);
