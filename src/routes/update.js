import express from "express";
import authenticate from "../middleware/auth.js";
import updateImage from "../controllers/update.js";

const router = express.Router();

router.patch("/update-image", authenticate, updateImage);

export default router;
