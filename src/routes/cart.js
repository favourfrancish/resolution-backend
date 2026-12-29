import express from "express";
import authenticate from "../middleware/auth.js";
import { addToCart, removeFromCart } from "../controllers/cart.js";

const router = express.Router();

router.put("/cart/:bookId", authenticate, addToCart);
router.delete("/cart/:bookId", authenticate, removeFromCart);

export default router;
