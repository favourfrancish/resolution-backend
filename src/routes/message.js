import express from "express";
import {
  getCircleMessages,
  removeThought,
  sendCircleMessage,
  shareThought,
} from "../controllers/message.js";
import authenticate from "../middleware/auth.js";

const router = express.Router();

router.get("/circles/:circleId/messages", authenticate, getCircleMessages);

router.post("/circles/:circleId/messages", authenticate, sendCircleMessage);

router.post("/circles/:circleId/thoughts", authenticate, shareThought);

router.delete(
  "/circles/:circleId/thoughts/:messageId",
  authenticate,
  removeThought,
);

export default router;
