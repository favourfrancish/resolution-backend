import { Circles } from "../database/circleSchema.js";
import User from "../database/userSchema.js";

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

const getUserCircles = async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log("AUTH USER ID:", userId);

    const circles = await Circles.find({
      members: userId,
    });

    console.log("FOUND CIRCLES:", circles);

    return res.status(200).json({
      circles,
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

export { createCircle, getUserCircles, getCircle };
