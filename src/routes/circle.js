import express from "express";
import authenticate from "../middleware/auth.js";
import {
  acceptInvitation,
  createCircle,
  declineInvitation,
  deleteCircle,
  getCircle,
  getUserCircles,
  inviteToCircle,
  leaveCircle,
} from "../controllers/circle.js";

const router = express.Router();

router.post("/createcircle", authenticate, createCircle);
router.post("/deletecircle/:circleId", authenticate, deleteCircle);
router.get("/circles/:circleId", authenticate, getCircle);
router.get("/getusercircles", authenticate, getUserCircles);
router.post("/circles/:circleId/invite", authenticate, inviteToCircle);
router.patch("/circles/accept/:requestId", authenticate, acceptInvitation);
router.patch("/circles/decline/:requestId", authenticate, declineInvitation);
router.post("/circles/:circleId/leave", authenticate, leaveCircle);

export default router;
