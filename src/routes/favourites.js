import express from "express";
import authenticate from "../middleware/auth.js";
import addToFavourites, {
  removeFromFavourites,
} from "../controllers/favourites.js";

const router = express.Router();

router.post("/addtofavourites", authenticate, addToFavourites);
router.delete("/favourites/:bookId", authenticate, removeFromFavourites);

export default router;
