import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    circle: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
      ref: "Circles",
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    /* A message is words, a photo, or a photo with a caption. */
    image: {
      type: String,
      default: null,
    },

    content: {
      type: String,
      default: "",
      required() {
        return !this.image;
      },
      trim: true,
      maxlength: 600,
    },

    type: {
      type: String,
      enum: ["text", "system"],
      default: "text",
    },
  },
  { timestamps: true },
);

const Messages = mongoose.model("Messages", messageSchema);

export default Messages;
