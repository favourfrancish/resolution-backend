import Messages from "../database/messageSchema.js";
import { Circles } from "../database/circleSchema.js";
import Notification from "../database/notificationSchema.js";
import { notify } from "../services/notify.js";

// Fetch Circle messages
export async function getCircleMessages(req, res) {
  try {
    const { circleId } = req.params;
    const userId = req.user.userId;

    const circle = await Circles.findById(circleId);

    if (!circle) {
      return res.status(404).json({
        message: "Circle not found",
      });
    }

    const isMember = circle.members.some((member) => member.equals(userId));

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this Circle",
      });
    }

    // Read from the messages themselves, so "joined the Circle" is included.
    const messages = await Messages.find({ circle: circleId })
      .sort({ createdAt: 1 })
      .populate("sender", "username image");

    return res.status(200).json({
      messages,
    });
  } catch (error) {
    console.error("Get Circle messages error:", error);

    return res.status(500).json({
      message: "Failed to fetch messages",
    });
  }
}

// Send a Circle message
export async function sendCircleMessage(req, res) {
  try {
    const { circleId } = req.params;
    const { content = "", image = null } = req.body;
    const userId = req.user.userId;

    if (
      image !== null &&
      !(
        typeof image === "string" &&
        image.startsWith("https://res.cloudinary.com/")
      )
    ) {
      return res.status(400).json({
        message: "That photo can't be sent",
      });
    }

    if (typeof content !== "string" || (!content.trim() && !image)) {
      return res.status(400).json({
        message: "Message cannot be empty",
      });
    }

    if (content.trim().length > 600) {
      return res.status(400).json({
        message: "Message cannot exceed 600 characters",
      });
    }

    const circle = await Circles.findById(circleId);

    if (!circle) {
      return res.status(404).json({
        message: "Circle not found",
      });
    }

    // Verify membership
    const isMember = circle.members.some((member) => member.equals(userId));

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this Circle",
      });
    }

    const message = await Messages.create({
      circle: circleId,
      sender: userId,
      content: content.trim(),
      image,
    });

    const populatedMessage = await Messages.findById(message._id).populate(
      "sender",
      "username image",
    );
    circle.messages.push(message._id);
    await circle.save();

    return res.status(201).json({
      messages: "Message sent successfully",
      newMessage: populatedMessage,
    });
  } catch (error) {
    console.error("Send Circle message error:", error);

    return res.status(500).json({
      message: "Failed to send message",
    });
  }
}

const findMyCircle = (circleId, userId) =>
  Circles.findOne({ _id: circleId, members: userId });

/** Posts a copy of a thought in the chat, so deleting the original doesn't
 * change what was shared. */
export async function shareThought(req, res) {
  try {
    const { circleId } = req.params;
    const { content } = req.body;
    const userId = req.user.userId;

    if (typeof content !== "string" || !content.trim())
      return res.status(400).json({ message: "There is nothing to share" });

    if (content.trim().length > 5000)
      return res
        .status(400)
        .json({ message: "Only 5,000 characters can be shared at once" });

    const circle = await findMyCircle(circleId, userId);

    if (!circle) return res.status(404).json({ message: "Circle not found" });

    const thought = {
      circle: circleId,
      sender: userId,
      type: "thought",
      content: content.trim(),
    };

    if (await Messages.exists(thought))
      return res
        .status(409)
        .json({ message: "You already shared this with that Circle" });

    const { _id } = await Messages.create(thought);

    await notify(circle.members, {
      from: userId,
      kind: "thought",
      about: _id,
      circle: circleId,
    });

    return res.status(201).json({ message: "Shared with your Circle" });
  } catch (error) {
    console.error("Share thought error:", error);

    return res.status(500).json({ message: "Failed to share the thought" });
  }
}

/** Whoever shared a thought can take it back, and so can a Circle admin. */
export async function removeThought(req, res) {
  try {
    const { circleId, messageId } = req.params;
    const userId = req.user.userId;
    const circle = await findMyCircle(circleId, userId);

    if (!circle) return res.status(404).json({ message: "Circle not found" });

    const isAdmin = circle.admins.some((admin) => admin.equals(userId));
    const removed = await Messages.findOneAndDelete({
      _id: messageId,
      circle: circleId,
      type: "thought",
      ...(isAdmin ? {} : { sender: userId }),
    });

    if (!removed)
      return res.status(404).json({ message: "That is no longer shared" });

    await Notification.deleteMany({ about: removed._id });

    return res.status(200).json({ message: "Removed from the Circle" });
  } catch (error) {
    console.error("Remove thought error:", error);

    return res.status(500).json({ message: "Failed to remove the thought" });
  }
}
