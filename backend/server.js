
import express from "express";
import mongoose from "mongoose";
import multer from "multer";
import cors from "cors";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const uploadDir = "/app/uploads";

fs.mkdirSync(uploadDir, { recursive: true });

// Connect to MongoDB
const mongoURL =
    process.env.MONGO_URL ||
    "mongodb://mongodb:27017/imagepublisher";

// Image database schema
const imageSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    filename: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Image = mongoose.model("Image", imageSchema);

// Configure image storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        cb(null, randomUUID() + extension);
    }
});

// Allow only image formats and limit upload size
const upload = multer({
    storage: storage,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG and WEBP images are allowed"));
        }
    }
});

// Serve uploaded images
app.use("/uploads", express.static(uploadDir));

// Backend health check
app.get("/api/health", (req, res) => {
    res.json({
        message: "Backend is running",
        database:
            mongoose.connection.readyState === 1
                ? "Connected"
                : "Disconnected"
    });
});

// Get all published images
app.get("/api/images", async (req, res) => {
    try {
        const images = await Image.find().sort({ createdAt: -1 });

        res.json(
            images.map((image) => ({
                id: image._id,
                title: image.title,
                url: `/uploads/${image.filename}`
            }))
        );

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve images"
        });
    }
});

// Upload an image
app.post("/api/upload", (req, res, next) => {
    upload.single("image")(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                message: error.message
            });
        }

        next();
    });
}, async (req, res) => {
    let uploadedFile;

    try {
        const title = req.body.title?.trim();

        if (!title || !req.file) {
            return res.status(400).json({
                message: "Title and image are required"
            });
        }

        uploadedFile = req.file.path;

        const newImage = new Image({
            title: title,
            filename: req.file.filename
        });

        await newImage.save();

        res.status(201).json({
            message: "Image uploaded successfully",
            image: {
                id: newImage._id,
                title: newImage.title,
                url: `/uploads/${newImage.filename}`
            }
        });

    } catch (error) {
        if (uploadedFile) {
            fs.unlink(uploadedFile, () => {});
        }

        res.status(500).json({
            message: "Image upload failed"
        });
    }
});

// Connect to MongoDB before starting the server
mongoose.connect(mongoURL)
    .then(() => {
        console.log("MongoDB connected successfully");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Backend running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error);
        process.exit(1);
    });
