import express from "express";
import authenticate from "../middleware/auth.js";
import {
  addTask,
  deleteTask,
  moveUnfinished,
  planWeek,
  setTaskCompleted,
} from "../controllers/tasks.js";

const router = express.Router();

router.post("/tasks", authenticate, addTask);
router.post("/tasks/move", authenticate, moveUnfinished);
router.post("/tasks/plan", authenticate, planWeek);
router.patch("/tasks/:taskId", authenticate, setTaskCompleted);
router.delete("/tasks/:taskId", authenticate, deleteTask);

export default router;
