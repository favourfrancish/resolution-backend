import express from "express";
import authenticate from "../middleware/auth.js";
import {
  getShared,
  setResolutions,
  share,
  unshare,
} from "../controllers/shared.js";

const router = express.Router();

router.get("/circles/:circleId/shared", authenticate, getShared);
router.post("/circles/:circleId/shared", authenticate, share);
router.put("/circles/:circleId/resolutions", authenticate, setResolutions);
router.delete("/circles/:circleId/shared/:sharedId", authenticate, unshare);

export default router;
