import User from "../database/userSchema.js";

async function updateImage(req, res) {
  try {
    const userId = req.user.userId;
    const { image } = req.body;

    if (!image) {
      return res.status(201).json({ message: "Image not found" });
    }

    const user = await User.findOneAndUpdate(
      { _id: userId },
      {
        $set: { image },
      },
      { returnDocument: "after" },
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res
      .status(200)
      .json({ message: "Profile image uploaded successfully" });
  } catch (err) {
    console.error("Update image error:", err);

    res.status(500).json({ message: "Failed to update profile" });
  }
}

export default updateImage;
