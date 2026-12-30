import mongoose from "mongoose";

/** What someone said about a book, or their reply to it. Everyone who is signed
 * in can read these. */
const commentSchema = new mongoose.Schema(
  {
    /* The last part of the book's address. The books are listed in the app. */
    book: {
      type: String,
      required: true,
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    /* The comment this replies to. Replies don't have replies of their own. */
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
      index: true,
    },

    content: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },

    /* Deleted, but kept as a placeholder because people replied to it. */
    removed: {
      type: Boolean,
      default: false,
    },

    /* Who thinks it shouldn't be here. */
    reports: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true },
);

commentSchema.index({ book: 1, parent: 1, _id: -1 });

const Comment = mongoose.model("Comment", commentSchema);

export default Comment;
