import Notification from "../database/notificationSchema.js";

const fail = (res, err) => {
  console.error(err);

  return res.status(500).json({ message: "Something went wrong" });
};

export async function getNotifications(req, res) {
  try {
    const notifications = await Notification.find({ to: req.user.userId })
      .sort({ _id: -1 })
      .limit(50)
      .select("-to")
      .populate("from", "username image")
      .populate("circle", "name")
      .lean();

    // Whoever reports a comment stays unnamed.
    return res.status(200).json({
      notifications: notifications.map((entry) =>
        entry.kind === "report" ? { ...entry, from: null } : entry,
      ),
    });
  } catch (err) {
    return fail(res, err);
  }
}

export async function markSeen(req, res) {
  try {
    await Notification.updateMany(
      { to: req.user.userId, seen: false },
      { $set: { seen: true } },
    );

    return res.status(200).json({ message: "Seen" });
  } catch (err) {
    return fail(res, err);
  }
}
