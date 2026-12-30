import express from "express";
import authenticate from "../middleware/auth.js";
import { commentLimit } from "../middleware/limits.js";
import {
  addComment,
  deleteComment,
  getComments,
  keepComment,
  reportComment,
} from "../controllers/comments.js";

const router = express.Router();

router.get("/books/:book/comments", authenticate, getComments);
router.post("/books/:book/comments", authenticate, commentLimit, addComment);
router.delete("/comments/:commentId", authenticate, deleteComment);
router.post("/comments/:commentId/report", authenticate, reportComment);
router.post("/comments/:commentId/keep", authenticate, keepComment);

export default router;
