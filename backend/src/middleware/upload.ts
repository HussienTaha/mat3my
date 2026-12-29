import { mkdirSync } from "node:fs";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

mkdirSync("uploads", { recursive: true });

const storage = multer.diskStorage({
  destination: "uploads",
  filename: (_req, file, cb) => {
    const ext = file.originalname.split(".").pop()?.toLowerCase() ?? "jpg";
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`);
  },
});

export const uploadItemImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new AppError(400, "Only image files are allowed"));
  },
}).single("image");
