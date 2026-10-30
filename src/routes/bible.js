import express from "express";
import {
  getBibleBooks,
  getBookChapters,
  getChapterVerses
} from "../controllers/bible.js";

const router = express.Router();

router.get("/bible/:version", getBibleBooks);

router.get("/bible/:version/:bookId/chapters", getBookChapters);

router.get("/bible/:version/:bookId/chapters/:chapterId", getChapterVerses);

export default router
