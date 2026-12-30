import { signup, signin, signout } from "../controllers/auth.js";
import express from "express";
import authenticate from "../middleware/auth.js";
import { forgotLimits, signInLimits } from "../middleware/limits.js";
import { forgotPassword, resetPassword } from "../controllers/password.js";


const router = express.Router()

router.post("/signup", signup)
router.post("/signin", signInLimits, signin)
router.post("/signout", authenticate, signout)
router.post("/forgot-password", forgotLimits, forgotPassword)
router.post("/reset-password", resetPassword)

export default router
