import express from "express";
import authenticate from "../middleware/auth.js";
import { getNotifications, markSeen } from "../controllers/notifications.js";

const router = express.Router();

router.get("/notifications", authenticate, getNotifications);
router.post("/notifications/seen", authenticate, markSeen);

export default router;
