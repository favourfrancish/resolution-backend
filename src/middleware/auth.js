import jwt from "jsonwebtoken";
import User from "../database/userSchema.js";

const authenticate = async (req, res, next) => {
  const { token } = req.cookies;

  if (!token) return res.status(401).json({ message: "Not authenticated" });

  let session;

  try {
    session = jwt.verify(token, process.env.JWT_SECRET_KEY);
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  try {
    const user = await User.findById(session.userId)
      .select("passwordChangedAt")
      .lean();

    // A new password signs everyone out who came in with the old one. Sessions
    // record their start in whole seconds.
    if (
      !user ||
      session.iat < Math.floor((user.passwordChangedAt ?? 0) / 1000)
    )
      return res.status(401).json({ message: "Invalid or expired token" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Something went wrong" });
  }

  req.user = session;
  next();
};

export default authenticate;
