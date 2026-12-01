import express from "express";
import authenticate from "../middleware/auth.js";
import {createCircle, getCircle, getUserCircles} from "../controllers/circle.js";

const router = express.Router();

router.post("/createcircle", authenticate, createCircle);
router.get("/circles/:circleId", authenticate, getCircle);
router.get("/getusercircles", authenticate, getUserCircles);

export default router;
