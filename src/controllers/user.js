import { Circles } from "../database/circleSchema.js";
import User from "../database/userSchema.js";
import { CircleRequest } from "../database/circleSchema.js";
import { isOwner } from "../services/owner.js";

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password").populate({
      path: "receivedCircleRequests",
      match: { status: "pending" },
      populate: [
        {
          path: "circle",
          select: "name description image",
        },
        {
          path: "sender",
          select: "username image",
        },
      ],
    });

    return res.status(200).json({
      user: user && { ...user.toObject(), isOwner: isOwner(user) },
    });
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

/** People a Circle's admin could invite whose username contains `search`, and
 * those already invited. Without a search it names nobody new. */
async function getUsers(req, res) {
  try {
    const { circleId } = req.params;
    const { search } = req.query;
    const wanted = typeof search === "string" ? search.trim().slice(0, 100) : "";

    const circle = await Circles.findOne({
      _id: circleId,
      admins: req.user.userId,
    }).select("members");

    if (!circle) {
      return res.status(404).json({
        message: "Circle not found",
      });
    }

    // Exclude existing members
    const users = wanted
      ? await User.find({
          _id: {
            $nin: [...circle.members, req.user.userId],
          },
          username: {
            $regex: wanted.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            $options: "i",
          },
        })
          .select("_id username image")
          .sort({ username: 1 })
          .limit(10)
          .lean()
      : [];

    // Find pending invitations for this Circle
    const requests = await CircleRequest.find({
      circle: circleId,
      status: "pending",
    })
      .populate("recipient", "_id username image")
      .lean();

    const pendingInvites = requests
      .map((request) => request.recipient)
      .filter(Boolean);

    return res.status(200).json({
      users,
      pendingInvites,
    });
  } catch (error) {
    console.error("GET USERS ERROR:", error);

    return res.status(500).json({
      message: "Failed to fetch users",
    });
  }
}

export { getProfile, getUsers };
