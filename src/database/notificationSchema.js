import mongoose from "mongoose";

/** Something another person did that is worth telling someone about. Circle
 * invites are kept separately, because they need an answer. */
const notificationSchema = new mongoose.Schema(
  {
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    kind: {
      type: String,
      enum: ["reply", "report", "thought", "cheer"],
      required: true,
    },

    /* The comment, message or shared resolution it is about. */
    about: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    circle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Circles",
    },

    book: String,

    /* The resolution that was cheered. */
    text: String,

    seen: {
      type: Boolean,
      default: false,
    },

    /* They go by themselves after 90 days. */
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 90 * 24 * 60 * 60,
    },
  },
);

notificationSchema.index({ to: 1, _id: -1 });

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
