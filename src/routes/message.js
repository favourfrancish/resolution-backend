import express from "express";
import {
  getCircleMessages,
  sendCircleMessage,
} from "../controllers/message.js";
import authenticate from "../middleware/auth.js";

const router = express.Router();

router.get("/circles/:circleId/messages", authenticate, getCircleMessages);

router.post("/circles/:circleId/messages", authenticate, sendCircleMessage);

export default router;
