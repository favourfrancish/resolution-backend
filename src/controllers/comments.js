import mongoose from "mongoose";
import Comment from "../database/commentSchema.js";
import Notification from "../database/notificationSchema.js";
import { notify } from "../services/notify.js";
import { findOwner, isOwnerId } from "../services/owner.js";

const PAGE = 20;
const isId = (id) =>
  typeof id === "string" && mongoose.Types.ObjectId.isValid(id);

const fail = (res, err) => {
  console.error(err);

  return res.status(500).json({ message: "Something went wrong" });
};

const gone = (res) =>
  res.status(404).json({ message: "This comment is no longer here" });

/** A comment as one reader sees it. Only the owner sees how often it was
 * reported, and nobody sees by whom. */
const viewFor = (userId, owner) => (comment) => {
  const { _id, parent, content, removed, author, createdAt, reports } = comment;

  return {
    _id,
    parent,
    content,
    removed,
    author: removed ? null : author,
    createdAt,
    reported: reports.some((id) => id.equals(userId)),
    ...(owner && { reports: reports.length }),
  };
};

/** The newest comments on a book, each with all of its replies. */
export async function getComments(req, res) {
  try {
    const { book } = req.params;
    const { before } = req.query;
    const { userId } = req.user;

    if (before !== undefined && !isId(before))
      return res.status(400).json({ message: "Comments not found" });

    const [owner, count, found] = await Promise.all([
      isOwnerId(userId),
      Comment.countDocuments({ book, removed: false }),
      Comment.find({
        book,
        parent: null,
        ...(before && { _id: { $lt: before } }),
      })
        .sort({ _id: -1 })
        .limit(PAGE + 1)
        .populate("author", "username image")
        .lean(),
    ]);
    const comments = found.slice(0, PAGE);
    const replies = await Comment.find({
      parent: { $in: comments.map(({ _id }) => _id) },
    })
      .sort({ _id: 1 })
      .populate("author", "username image")
      .lean();
    const view = viewFor(userId, owner);

    return res.status(200).json({
      count,
      more: found.length > PAGE,
      comments: comments.map((comment) => ({
        ...view(comment),
        replies: replies
          .filter(({ parent }) => parent.equals(comment._id))
          .map(view),
      })),
    });
  } catch (err) {
    return fail(res, err);
  }
}

export async function addComment(req, res) {
  try {
    const { book } = req.params;
    const { content, parent = null } = req.body;
    const { userId } = req.user;

    if (!/^[a-z0-9-]{1,100}$/.test(book))
      return res.status(400).json({ message: "Book not found" });

    if (typeof content !== "string" || !content.trim())
      return res.status(400).json({ message: "Write something first" });

    if (content.trim().length > 2000)
      return res
        .status(400)
        .json({ message: "A comment can have up to 2,000 characters" });

    const repliedTo =
      parent !== null &&
      isId(parent) &&
      (await Comment.findOne({
        _id: parent,
        book,
        parent: null,
        removed: false,
      }));

    if (parent !== null && !repliedTo) return gone(res);

    const comment = await Comment.create({
      book,
      author: userId,
      parent,
      content: content.trim(),
    });

    if (repliedTo)
      await notify([repliedTo.author], {
        from: userId,
        kind: "reply",
        about: comment._id,
        book,
      });

    return res.status(201).json({ id: comment._id });
  } catch (err) {
    return fail(res, err);
  }
}

/** People can delete what they wrote, and the owner can delete anything. */
export async function deleteComment(req, res) {
  try {
    const { commentId } = req.params;
    const { userId } = req.user;
    const comment =
      isId(commentId) &&
      (await Comment.findOne({ _id: commentId, removed: false }));

    if (!comment) return gone(res);

    if (!comment.author.equals(userId) && !(await isOwnerId(userId)))
      return res
        .status(403)
        .json({ message: "You can only delete your own comments" });

    // What other people replied stays readable.
    if (await Comment.exists({ parent: comment._id })) {
      comment.set({ removed: true, content: "", reports: [] });
      await comment.save();
    } else {
      await comment.deleteOne();

      if (
        comment.parent &&
        !(await Comment.exists({ parent: comment.parent }))
      )
        await Comment.deleteOne({ _id: comment.parent, removed: true });
    }

    await Notification.deleteMany({ about: comment._id });

    return res.status(200).json({ message: "Comment deleted" });
  } catch (err) {
    return fail(res, err);
  }
}

export async function reportComment(req, res) {
  try {
    const { commentId } = req.params;
    const { userId } = req.user;
    const comment =
      isId(commentId) &&
      (await Comment.findOneAndUpdate(
        { _id: commentId, removed: false, author: { $ne: userId } },
        { $addToSet: { reports: userId } },
      ));

    if (!comment) return gone(res);

    // Being told once is enough to have it looked at.
    const about = { kind: "report", about: comment._id };
    const owner = await findOwner();

    if (!owner)
      console.warn("A comment was reported, but OWNER_EMAIL has no account.");
    else if (!(await Notification.exists({ ...about, to: owner._id })))
      await notify([owner._id], { ...about, from: userId, book: comment.book });

    return res.status(200).json({ message: "Reported" });
  } catch (err) {
    return fail(res, err);
  }
}

/** The owner looked at a reported comment and it can stay. */
export async function keepComment(req, res) {
  try {
    const { commentId } = req.params;

    if (!(await isOwnerId(req.user.userId)))
      return res.status(403).json({ message: "Only the owner can do this" });

    if (
      !isId(commentId) ||
      !(await Comment.findByIdAndUpdate(commentId, { $set: { reports: [] } }))
    )
      return gone(res);

    await Notification.deleteMany({ about: commentId, kind: "report" });

    return res.status(200).json({ message: "Kept" });
  } catch (err) {
    return fail(res, err);
  }
}
