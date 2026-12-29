import Messages from "../database/messageSchema.js";
import { Circles } from "../database/circleSchema.js";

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
