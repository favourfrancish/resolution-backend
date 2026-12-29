import Shared from "../database/sharedSchema.js";
import { Circles } from "../database/circleSchema.js";
import User from "../database/userSchema.js";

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

  await Shared.deleteMany(
    { circle: circleId, sharedBy: userId, kind: "resolution" },
    { session },
  );
  await Shared.insertMany(
    contents.map((content) => ({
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

export async function getShared(req, res) {
  try {
    const { circleId } = req.params;

    if (!(await findMyCircle(circleId, req.user.userId)))
      return res.status(404).json({ message: "Circle not found" });

    const shared = await Shared.find({ circle: circleId })
      .sort({ createdAt: -1 })
      .populate("sharedBy", "username image");

    return res.status(200).json({ shared });
  } catch (err) {
    return fail(res, err);
  }
}

/** Shares a thought. Resolutions are chosen on joining, or changed above. */
export async function share(req, res) {
  try {
    const { circleId } = req.params;
    const { content } = req.body;
    const userId = req.user.userId;

    if (typeof content !== "string" || !content.trim())
      return res.status(400).json({ message: "There is nothing to share" });

    if (content.trim().length > 5000)
      return res
        .status(400)
        .json({ message: "Only 5,000 characters can be shared at once" });

    if (!(await findMyCircle(circleId, userId)))
      return res.status(404).json({ message: "Circle not found" });

    const item = {
      circle: circleId,
      sharedBy: userId,
      kind: "thought",
      content: content.trim(),
    };

    if (await Shared.exists(item))
      return res
        .status(409)
        .json({ message: "You already shared this with that Circle" });

    await Shared.create(item);

    return res.status(201).json({ message: "Shared with your Circle" });
  } catch (err) {
    return fail(res, err);
  }
}

/** Whoever shared something can take it back, and so can a Circle admin. */
export async function unshare(req, res) {
  try {
    const { circleId, sharedId } = req.params;
    const userId = req.user.userId;
    const circle = await findMyCircle(circleId, userId);

    if (!circle) return res.status(404).json({ message: "Circle not found" });

    const isAdmin = circle.admins.some((admin) => admin.equals(userId));
    const removed = await Shared.findOneAndDelete({
      _id: sharedId,
      circle: circleId,
      ...(isAdmin ? {} : { sharedBy: userId }),
    });

    if (!removed)
      return res.status(404).json({ message: "That is no longer shared" });

    return res.status(200).json({ message: "Removed from the Circle" });
  } catch (err) {
    return fail(res, err);
  }
}
