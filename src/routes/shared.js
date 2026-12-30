import express from "express";
import authenticate from "../middleware/auth.js";
import { getShared, setCheer, setResolutions } from "../controllers/shared.js";

const router = express.Router();

router.get("/circles/:circleId/shared", authenticate, getShared);
router.put("/circles/:circleId/resolutions", authenticate, setResolutions);
router.put("/circles/:circleId/shared/:sharedId/cheer", authenticate, setCheer);

export default router;
