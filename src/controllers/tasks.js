import User from "../database/userSchema.js";
import { writeWeek } from "../services/weeklyTasks.js";

const DAY = 24 * 60 * 60 * 1000;

const isWeek = (week) =>
  typeof week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(week);

const isTitle = (title) =>
  typeof title === "string" && title.trim() && title.trim().length <= 200;

/** A task may belong to one resolution: { year, index }, or null for none. */
const isResolution = (resolution) =>
  resolution === null ||
  (Number.isInteger(resolution?.year) &&
    Number.isInteger(resolution?.index) &&
    resolution.index >= 0 &&
    resolution.index < 7);

/** Runs the handler and replies with the person's tasks as they now stand. */
const replyWithTasks = (status, notFound, change) => async (req, res) => {
  try {
    const { invalid, filter, update, options } = change(req);

    if (invalid) return res.status(400).json({ message: invalid });

    const user = await User.findOneAndUpdate(
      { _id: req.user.userId, ...filter },
      update,
      { ...options, returnDocument: "after" },
    ).select("tasks");

    if (!user) return res.status(404).json({ message: notFound });

    return res.status(status).json({ tasks: user.tasks });
  } catch (err) {
    console.error(err);

    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const addTask = replyWithTasks(201, "User not found", (req) => {
  const { title, week, resolution = null } = req.body;

  if (!isTitle(title))
    return { invalid: "A task needs a title of up to 200 characters" };
  if (!isWeek(week)) return { invalid: "A task needs a week" };
  if (!isResolution(resolution)) return { invalid: "Resolution not found" };

  return { update: { $push: { tasks: { title, week, resolution } } } };
});

export const setTaskCompleted = replyWithTasks(200, "Task not found", (req) => {
  const { completed } = req.body;

  if (typeof completed !== "boolean")
    return { invalid: "Completed must be true or false" };

  return {
    filter: { "tasks._id": req.params.taskId },
    update: { $set: { "tasks.$.completed": completed } },
  };
});

export const deleteTask = replyWithTasks(200, "Task not found", (req) => ({
  filter: { "tasks._id": req.params.taskId },
  update: { $pull: { tasks: { _id: req.params.taskId } } },
}));

/** The resolutions a week's tasks are for. A week that spans New Year belongs
 * to the year that is ending, for anyone who has resolutions for it. */
function resolutionsForWeek(resolutions, week) {
  const monday = new Date(`${week}T00:00:00Z`);
  const sunday = new Date(monday.getTime() + 6 * DAY);
  const find = (date) =>
    resolutions.find(({ year }) => year === date.getUTCFullYear());

  return find(monday) ?? find(sunday);
}

/** Whether `week` is the Monday of the week it is now, somewhere on Earth. */
function isThisWeek(week) {
  const start = Date.parse(`${week}T00:00:00Z`);
  const now = Date.now();

  return (
    new Date(start).getUTCDay() === 1 &&
    now >= start - DAY &&
    now < start + 8 * DAY
  );
}

/** Writes this week's tasks from the person's resolutions, once a week. Asking
 * again gives back what is there, so deleted tasks stay deleted. */
export async function planWeek(req, res) {
  try {
    const { week } = req.body;

    if (!isWeek(week) || !isThisWeek(week))
      return res
        .status(400)
        .json({ message: "Tasks are written for the current week" });

    const user = await User.findById(req.user.userId).select(
      "tasks resolutions plannedWeeks",
    );

    if (!user) return res.status(404).json({ message: "User not found" });

    const {
      year,
      items = [],
      achieved = [],
    } = resolutionsForWeek(user.resolutions, week) ?? {};

    // The places of the resolutions that still need tasks
    const open = [...items.keys()].filter(
      (index) => !achieved.some((entry) => entry.index === index),
    );

    if (!open.length || user.plannedWeeks.includes(week))
      return res.status(200).json({ tasks: user.tasks });

    const written = await writeWeek({
      items: open.map((index) => items[index]),
      week,
      earlier: user.tasks
        .filter(
          ({ resolution }) =>
            resolution?.year === year && open.includes(resolution.index),
        )
        .map(({ title, completed, resolution }) => ({
          index: open.indexOf(resolution.index),
          title,
          completed,
        })),
    });

    // Two open tabs may both get this far, but only one of them saves.
    const saved = await User.findOneAndUpdate(
      { _id: user._id, plannedWeeks: { $ne: week } },
      {
        $push: {
          plannedWeeks: week,
          tasks: {
            $each: written.map(({ index, title }) => ({
              title,
              week,
              resolution: { year, index: open[index] },
            })),
          },
        },
      },
      { returnDocument: "after" },
    ).select("tasks");

    const { tasks } =
      saved ?? (await User.findById(user._id).select("tasks"));

    return res.status(200).json({ tasks });
  } catch (err) {
    console.error(err);

    return res.status(500).json({ message: "Something went wrong" });
  }
}

/** Brings a week's unfinished tasks into another week. */
export const moveUnfinished = replyWithTasks(200, "User not found", (req) => {
  const { from, to } = req.body;

  if (!isWeek(from) || !isWeek(to)) return { invalid: "Choose two weeks" };

  return {
    update: { $set: { "tasks.$[task].week": to } },
    options: { arrayFilters: [{ "task.week": from, "task.completed": false }] },
  };
});
