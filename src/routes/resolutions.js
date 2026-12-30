import express from "express";
import authenticate from "../middleware/auth.js";
import addResolution, { setAchieved } from "../controllers/resolutions.js";

const router = express.Router();

router.post("/resolutions", authenticate, addResolution);
router.put("/resolutions/:year/:index/achieved", authenticate, setAchieved);

export default router;
