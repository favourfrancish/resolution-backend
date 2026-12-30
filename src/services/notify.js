import Notification from "../database/notificationSchema.js";

/** Tells people about something. They are never told about what they did
 * themselves, and what they are told about goes ahead even if this fails. */
export async function notify(people, notification) {
  const others = people.filter(
    (to) => to && String(to) !== String(notification.from),
  );

  try {
    await Notification.insertMany(others.map((to) => ({ ...notification, to })));
  } catch (err) {
    console.error("Notify error:", err);
  }
}
