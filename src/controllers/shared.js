import Shared from "../database/sharedSchema.js";
import { Circles } from "../database/circleSchema.js";
import Notification from "../database/notificationSchema.js";
import User from "../database/userSchema.js";
import { notify } from "../services/notify.js";

const fail = (res, err) => {
  console.error(err);

  return res.status(500).json({ message: "Something went wrong" });
};

const findMyCircle = (circleId, userId) =>
  Circles.findOne({ _id: circleId, members: userId });

/**
 * Makes `chosen` the resolutions someone's Circle can see, in place of any they
 * chose before. Returns what is wrong with the choice, or nothing once saved.
 */
export async function chooseResolutions({ circleId, userId, chosen, session }) {
  if (
    !Array.isArray(chosen) ||
    chosen.some((item) => typeof item !== "string")
  )
    return "Choose which resolutions to share";

  const { resolutions } = await User.findById(userId)
    .select("resolutions")
    .session(session ?? null);
  const own = new Set(resolutions.flatMap(({ items }) => items));
  const contents = [...new Set(chosen)];

  if (contents.some((content) => !own.has(content)))
    return "You can only share your own resolutions";

  // The year where it is latest, so nobody is asked for a year that is over.
  const year = new Date(Date.now() + 14 * 60 * 60 * 1000).getUTCFullYear();

  if (!contents.length && resolutions.some((entry) => entry.year >= year))
    return "Choose at least one resolution to share";

  // The ones that stay keep their cheers.
  const mine = { circle: circleId, sharedBy: userId, kind: "resolution" };
  await Shared.deleteMany({ ...mine, content: { $nin: contents } }, { session });
  const kept = await Shared.find(mine).distinct("content").session(session ?? null);

  await Shared.insertMany(
    contents.filter((content) => !kept.includes(content)).map((content) => ({
      circle: circleId,
      sharedBy: userId,
      kind: "resolution",
      content,
    })),
    { session },
  );
}

export async function setResolutions(req, res) {
  try {
    const { circleId } = req.params;
    const userId = req.user.userId;

    if (!(await findMyCircle(circleId, userId)))
      return res.status(404).json({ message: "Circle not found" });

    const problem = await chooseResolutions({
      circleId,
      userId,
      chosen: req.body.resolutions,
    });

    if (problem) return res.status(400).json({ message: problem });

    return res.status(200).json({ message: "Your Circle can see these now" });
  } catch (err) {
    return fail(res, err);
  }
}

/** The person's resolution with these words. The same words may be there for more
 * than one year: this year's come first, then the latest. */
function findResolution({ resolutions }, content) {
  const thisYear = new Date().getFullYear();

  return resolutions
    .filter(({ items }) => items.includes(content))
    .sort(
      (a, b) =>
        (b.year === thisYear) - (a.year === thisYear) || b.year - a.year,
    )[0];
}

/** How a shared resolution is going: which weeks had tasks and whether they were
 * done. What the tasks say stays private. */
function progressOf(person, content) {
  const resolution = person && findResolution(person, content);
  if (!resolution) return { year: null, index: 0, achievedAt: null, tasks: [] };

  const { year, items, achieved = [] } = resolution;
  const index = items.indexOf(content);

  return {
    year,
    index,
    achievedAt: achieved.find((entry) => entry.index === index)?.at ?? null,
    tasks: person.tasks
      .filter(
        (task) =>
          task.resolution?.year === year && task.resolution.index === index,
      )
      .map(({ week, completed }) => ({ week, completed })),
  };
}

/** The Monday of this week. */
function thisWeek() {
  const day = new Date();
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));

  return day.toISOString().slice(0, 10);
}

/** How often a resolution was cheered and by whom, latest first. */
const cheersOf = (cheers = [], userId) => ({
  count: cheers.length,
  names: [
    ...new Set(cheers.map(({ by }) => by?.username).filter(Boolean).reverse()),
  ],
  mine: cheers.some(
    ({ by, week }) => by?._id.equals(userId) && week === thisWeek(),
  ),
});

export async function getShared(req, res) {
  try {
    const { circleId } = req.params;

    if (!(await findMyCircle(circleId, req.user.userId)))
      return res.status(404).json({ message: "Circle not found" });

    const shared = await Shared.find({ circle: circleId, kind: "resolution" })
      .sort({ _id: 1 })
      .populate("sharedBy", "username image")
      .populate("cheers.by", "username")
      .lean();
    const people = await User.find({
      _id: { $in: shared.map(({ sharedBy }) => sharedBy?._id) },
    })
      .select(
        "resolutions.year resolutions.items resolutions.achieved tasks.week tasks.completed tasks.resolution",
      )
      .lean();
    const byId = new Map(people.map((person) => [String(person._id), person]));

    // In the order their owner wrote them, whenever each was chosen.
    return res.status(200).json({
      shared: shared
        .map((item) => ({
          ...item,
          ...progressOf(byId.get(String(item.sharedBy?._id)), item.content),
          cheers: cheersOf(item.cheers, req.user.userId),
        }))
        .sort((a, b) => a.year - b.year || a.index - b.index),
    });
  } catch (err) {
    return fail(res, err);
  }
}

/** Says well done to someone in the Circle, once a week for each resolution. */
export async function setCheer(req, res) {
  try {
    const { circleId, sharedId } = req.params;
    const { cheered } = req.body;
    const { userId } = req.user;

    if (typeof cheered !== "boolean")
      return res.status(400).json({ message: "Cheered must be true or false" });

    if (!(await findMyCircle(circleId, userId)))
      return res.status(404).json({ message: "Circle not found" });

    const cheer = { by: userId, week: thisWeek() };
    const find = { _id: sharedId, circle: circleId, sharedBy: { $ne: userId } };
    const shared = await Shared.findOne(find);

    if (!shared)
      return res.status(404).json({ message: "That is no longer shared" });

    const { modifiedCount } = await Shared.updateOne(
      cheered
        ? { ...find, cheers: { $not: { $elemMatch: cheer } } }
        : { ...find, cheers: { $elemMatch: cheer } },
      cheered ? { $push: { cheers: cheer } } : { $pull: { cheers: cheer } },
    );

    if (modifiedCount && cheered)
      await notify([shared.sharedBy], {
        from: userId,
        kind: "cheer",
        about: shared._id,
        circle: circleId,
        text: shared.content,
      });

    if (modifiedCount && !cheered)
      await Notification.deleteMany({
        from: userId,
        kind: "cheer",
        about: shared._id,
        createdAt: { $gte: new Date(cheer.week) },
      });

    return res.status(200).json({ message: cheered ? "Cheered" : "Taken back" });
  } catch (err) {
    return fail(res, err);
  }
}
