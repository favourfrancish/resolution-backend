import express from "express";
import authenticate from "../middleware/auth.js";
import { getProfile, getUsers } from "../controllers/user.js";

const router = express.Router();

router.get("/me", authenticate, getProfile);
router.get("/users/:circleId", authenticate, getUsers);

export default router;
