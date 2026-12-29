import mongoose from "mongoose";

/** A thought or resolution someone chose to show a Circle. It keeps its own
 * copy of the words, so deleting the original doesn't change what was shared. */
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
      enum: ["thought", "resolution"],
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
  },
  { timestamps: true },
);

const Shared = mongoose.model("Shared", sharedSchema);

export default Shared;
