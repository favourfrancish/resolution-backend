import mongoose from "mongoose";

/** A resolution someone chose to show a Circle. Thoughts are shared in the chat,
 * as messages. */
const sharedSchema = new mongoose.Schema(
  {
    circle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Circles",
      required: true,
      index: true,
    },

    sharedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    kind: {
      type: String,
      enum: ["resolution"],
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    /* Who said well done, once a week each. `week` is its Monday. */
    cheers: [
      new mongoose.Schema(
        {
          by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          week: { type: String, required: true },
        },
        { _id: false },
      ),
    ],
  },
  { timestamps: true },
);

const Shared = mongoose.model("Shared", sharedSchema);

export default Shared;
