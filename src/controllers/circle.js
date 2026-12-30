import mongoose from "mongoose";
import { Circles, CircleRequest } from "../database/circleSchema.js";
import Messages from "../database/messageSchema.js";
import Notification from "../database/notificationSchema.js";
import Shared from "../database/sharedSchema.js";
import User from "../database/userSchema.js";
import { chooseResolutions } from "./shared.js";

const createCircle = async (req, res) => {
  try {
    const { name, description, image } = req.body;

    if (!name || !description) {
      return res.status(400).json({
        message: "Circle name and description are required",
      });
    }

    const circle = await Circles.create({
      name,
      description,
      image: image || null,
      createdBy: req.user.userId,
      admins: [req.user.userId],
      members: [req.user.userId],
    });

    await User.findByIdAndUpdate(req.user.userId, {
      $addToSet: { circles: circle._id },
    });

    return res.status(201).json({
      message: "Circle created successfully",
      circle,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to create circle",
    });
  }
};

const deleteCircle = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { circleId } = req.params;
    const userId = req.user.userId;

    await session.withTransaction(async () => {
      const circle = await Circles.findById(circleId).session(session);

      if (!circle) {
        throw new Error("Circle not found");
      }

      // Only admins can delete the Circle
      const isAdmin = circle.admins.some((admin) => admin.equals(userId));

      if (!isAdmin) {
        throw new Error("You are not authorized to delete this Circle");
      }

      // Delete all messages belonging to this Circle
      await Messages.deleteMany({ circle: circleId }).session(session);

      // Delete everything shared with this Circle
      await Shared.deleteMany({ circle: circleId }).session(session);

      // Delete what people were told about it
      await Notification.deleteMany({ circle: circleId }).session(session);

      // Delete all invitations belonging to this Circle
      await CircleRequest.deleteMany({
        circle: circleId,
      }).session(session);

      // Delete the Circle
      await Circles.deleteOne({ _id: circleId }).session(session);
    });

    return res.status(200).json({
      message: "Circle and its messages deleted successfully",
    });
  } catch (error) {
    console.error("Delete Circle error:", error);

    return res.status(500).json({
      message: error.message || "Failed to delete Circle",
    });
  } finally {
    await session.endSession();
  }
};

const getUserCircles = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [circles, accepted] = await Promise.all([
      Circles.find({ members: userId }).lean(),
      CircleRequest.find({ recipient: userId, status: "accepted" })
        .sort({ updatedAt: 1 })
        .lean(),
    ]);

    // Whoever started a Circle has been in it since it was made
    const joined = new Map(
      accepted.map((request) => [String(request.circle), request.updatedAt]),
    );

    return res.status(200).json({
      circles: circles.map((circle) => ({
        ...circle,
        joinedAt: joined.get(String(circle._id)) ?? circle.createdAt,
      })),
    });
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      message: "Failed to fetch circles",
    });
  }
};

const getCircle = async (req, res) => {
  try {
    const { circleId } = req.params;

    const circle = await Circles.findOne({
      _id: circleId,
      members: req.user.userId,
    })
      .populate("members", "username image")
      .populate("admins", "username image")
      .populate("createdBy", "username image");

    if (!circle) {
      return res.status(404).json({
        message: "Circle not found",
      });
    }

    return res.status(200).json({
      message: "Circle retrieved successfully",
      circle,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to retrieve Circle",
    });
  }
};

const inviteToCircle = async (req, res) => {
  try {
    const { circleId } = req.params;
    const { recipientId } = req.body;
    const senderId = req.user.userId;

    if (!recipientId) {
      return res.status(400).json({
        message: "Recipient is required",
      });
    }

    const circle = await Circles.findById(circleId);

    if (!circle) {
      return res.status(404).json({
        message: "Circle not found",
      });
    }

    // Only Circle admins can invite members
    const isAdmin = circle.admins.some(
      (admin) => admin.toString() === senderId,
    );

    if (!isAdmin) {
      return res.status(403).json({
        message: "Only Circle admins can invite members",
      });
    }

    if (senderId === recipientId) {
      return res.status(400).json({
        message: "You cannot invite yourself",
      });
    }

    const recipient = await User.findById(recipientId);

    if (!recipient) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const alreadyMember = circle.members.some(
      (member) => member.toString() === recipientId,
    );

    if (alreadyMember) {
      return res.status(400).json({
        message: "This user is already a Circle member",
      });
    }

    const existingRequest = await CircleRequest.findOne({
      circle: circleId,
      recipient: recipientId,
      status: "pending",
    });

    if (existingRequest) {
      return res.status(409).json({
        message: "An invitation is already pending",
      });
    }
    const request = await CircleRequest.create({
      circle: circleId,
      sender: senderId,
      recipient: recipientId,
    });

    await User.findByIdAndUpdate(recipientId, {
      $addToSet: {
        receivedCircleRequests: request._id,
      },
    });

    await Circles.findByIdAndUpdate(circleId, {
      $addToSet: {
        inviteSent: request._id,
      },
    });

    return res.status(201).json({
      message: "Invitation sent successfully",
      request,
    });
  } catch (err) {
    console.error("Send Circle request error:", err);

    return res.status(500).json({
      message: "Failed to send invitation",
    });
  }
};

const acceptInvitation = async (req, res) => {
  const session = await mongoose.startSession();
  let problem;

  try {
    const { requestId } = req.params;
    const { resolutions = [] } = req.body ?? {};
    const userId = req.user.userId;

    let updatedCircle;

    await session.withTransaction(async () => {
      const request = await CircleRequest.findById(requestId).session(session);

      if (!request) {
        throw new Error("Invitation not found");
      }

      if (request.recipient.toString() !== userId) {
        throw new Error("You are not authorized to accept this invitation");
      }

      if (request.status !== "pending") {
        throw new Error("This invitation is no longer pending");
      }

      const circle = await Circles.findById(request.circle).session(session);

      if (!circle) {
        throw new Error("This Circle no longer exists");
      }

      const alreadyMember = circle.members.some(
        (member) => member.toString() === userId,
      );

      if (alreadyMember) {
        throw new Error("You are already a member of this Circle");
      }

      if (circle.members.length >= 15) {
        throw new Error("This Circle is full");
      }

      // The Circle sees the resolutions the new member chose
      problem = await chooseResolutions({
        circleId: circle._id,
        userId,
        chosen: resolutions,
        session,
      });

      if (problem) {
        throw new Error(problem);
      }

      // Add user to Circle
      await Circles.findByIdAndUpdate(
        circle._id,
        {
          $addToSet: { members: userId },
        },
        { session },
      );

      // Add Circle to user's profile
      const user = await User.findByIdAndUpdate(
        userId,
        {
          $addToSet: { circles: circle._id },
        },
        { session, new: true },
      ).select("username");

      if (!user) {
        throw new Error("User not found");
      }

      // Update invitation status
      request.status = "accepted";
      await request.save({ session });

      // Create a persistent system message
      await Messages.create(
        [
          {
            circle: circle._id,
            sender: userId,
            content: `${user.username} joined the Circle.`,
            type: "system",
          },
        ],
        { session },
      );

      updatedCircle = circle._id;
    });

    return res.status(200).json({
      message: "You have successfully joined the Circle",
      circleId: updatedCircle,
    });
  } catch (error) {
    console.error("Accept invitation error:", error);

    const message = error.message || "Failed to accept invitation";

    const statusCode =
      message === problem
        ? 400
        : message === "Invitation not found" ||
            message === "This Circle no longer exists" ||
            message === "User not found"
          ? 404
          : message === "You are not authorized to accept this invitation"
            ? 403
            : message === "This Circle is full" ||
                message === "You are already a member of this Circle" ||
                message === "This invitation is no longer pending"
              ? 409
              : 500;

    return res.status(statusCode).json({ message });
  } finally {
    await session.endSession();
  }
};

const declineInvitation = async (req, res) => {
  try {
    const request = await CircleRequest.findOneAndUpdate(
      {
        _id: req.params.requestId,
        recipient: req.user.userId,
        status: "pending",
      },
      { $set: { status: "declined" } },
    );

    if (!request) {
      return res.status(404).json({
        message: "This invitation is no longer pending",
      });
    }

    return res.status(200).json({
      message: "Invitation declined",
    });
  } catch (error) {
    console.error("Decline invitation error:", error);

    return res.status(500).json({
      message: "Failed to decline invitation",
    });
  }
};

const leaveCircle = async (req, res) => {
  try {
    const { circleId } = req.params;
    const userId = req.user.userId;

    const circle = await Circles.findOne({ _id: circleId, members: userId });

    if (!circle) {
      return res.status(404).json({
        message: "Circle not found",
      });
    }

    // Without its last admin, nobody could invite people or delete it.
    if (circle.admins.length === 1 && circle.admins[0].equals(userId)) {
      return res.status(409).json({
        message: "You are the only admin, so you can delete this Circle but not leave it",
      });
    }

    await Circles.updateOne(
      { _id: circleId },
      { $pull: { members: userId, admins: userId } },
    );

    // What someone shared was for the Circle they were in
    await Shared.deleteMany({ circle: circleId, sharedBy: userId });
    await Messages.deleteMany({
      circle: circleId,
      sender: userId,
      type: "thought",
    });
    await Notification.deleteMany({
      circle: circleId,
      $or: [{ to: userId }, { from: userId, kind: "thought" }],
    });

    const user = await User.findByIdAndUpdate(userId, {
      $pull: { circles: circleId },
    });

    await Messages.create({
      circle: circleId,
      sender: userId,
      content: `${user.username} left the Circle.`,
      type: "system",
    });

    return res.status(200).json({
      message: "You left the Circle",
    });
  } catch (error) {
    console.error("Leave Circle error:", error);

    return res.status(500).json({
      message: "Failed to leave the Circle",
    });
  }
};

export {
  createCircle,
  deleteCircle,
  getUserCircles,
  getCircle,
  inviteToCircle,
  acceptInvitation,
  declineInvitation,
  leaveCircle,
};
