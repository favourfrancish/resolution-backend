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

    /* A message is words, a photo, a photo with a caption, or a thought. */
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
      /* Thoughts can be this long. Messages are kept shorter when sent. */
      maxlength: 5000,
    },

    type: {
      type: String,
      enum: ["text", "system", "thought"],
      default: "text",
    },
  },
  { timestamps: true },
);

const Messages = mongoose.model("Messages", messageSchema);

export default Messages;
