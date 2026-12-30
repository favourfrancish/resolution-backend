import User from "../database/userSchema.js";

const DAY = 24 * 60 * 60 * 1000;

/** This year, or next year once December starts. The extra day on each side
 * covers people whose clock is ahead of or behind the server's. */
export function canWriteFor(year, now = Date.now()) {
  return [now - DAY, now, now + 32 * DAY].some(
    (time) => new Date(time).getFullYear() === year,
  );
}

export default async function addResolution(req, res) {
  try {
    const userId = req.user.userId;
    const { items, letter, year = new Date().getFullYear() } = req.body;

    if (!canWriteFor(year)) {
      return res.status(400).json({
        message: "You can write Resolutions for this year, or for next year from December",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "At least one Resolution is required",
      });
    }

    if (items.length > 7) {
      return res.status(400).json({
        message: "You can have a maximum of 7 Resolutions",
      });
    }

    if (items.some((item) => typeof item !== "string" || !item.trim())) {
      return res.status(400).json({
        message: "Each Resolution must be a non-empty string",
      });
    }

    if (!letter || !letter.trim()) {
      return res.status(400).json({
        message: "You need a letter to seal your Resolutions",
      });
    }

    const existingUser = await User.findOne({
      _id: userId,
      "resolutions.year": year,
    });

    if (existingUser) {
      return res.status(409).json({
        message: `You already have Resolutions for ${year}`,
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        $push: {
          resolutions: {
            year,
            items: items.map((item) => item.trim()),
            letter: letter.trim(),
          },
        },
      },
      { returnDocument: "after" }
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(201).json({
      message: "Resolutions added successfully",
    });
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
}

/** Marks one resolution as achieved, or takes that back. */
export async function setAchieved(req, res) {
  try {
    const year = Number(req.params.year);
    const index = Number(req.params.index);
    const { achieved } = req.body;

    if (typeof achieved !== "boolean")
      return res
        .status(400)
        .json({ message: "Achieved must be true or false" });

    if (!Number.isInteger(year) || !Number.isInteger(index) || index < 0)
      return res.status(404).json({ message: "Resolution not found" });

    const find = { _id: req.user.userId };
    const resolution = { year, [`items.${index}`]: { $exists: true } };

    if (!(await User.exists({ ...find, resolutions: { $elemMatch: resolution } })))
      return res.status(404).json({ message: "Resolution not found" });

    // Marking it twice keeps the first date.
    await User.updateOne(
      {
        ...find,
        resolutions: {
          $elemMatch: achieved
            ? { ...resolution, "achieved.index": { $ne: index } }
            : resolution,
        },
      },
      achieved
        ? { $push: { "resolutions.$.achieved": { index, at: new Date() } } }
        : { $pull: { "resolutions.$.achieved": { index } } },
    );

    return res
      .status(200)
      .json({ message: achieved ? "Achieved" : "No longer achieved" });
  } catch (err) {
    console.error(err);

    return res.status(500).json({ message: "Something went wrong" });
  }
}
