import User from "../database/userSchema.js";

const ownerEmail = () => process.env.OWNER_EMAIL?.trim().toLowerCase();

/** Whoever runs the app. They can remove any comment on a book. */
export const isOwner = (user) => !!user && user.email === ownerEmail();

export const findOwner = async () =>
  ownerEmail() ? User.findOne({ email: ownerEmail() }).select("email") : null;

export const isOwnerId = async (userId) =>
  isOwner(await User.findById(userId).select("email"));
