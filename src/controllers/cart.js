import User from "../database/userSchema.js";

/** The cart holds book ids. The books themselves are listed in the app. */
const changeCart = (change) => async (req, res) => {
  try {
    const { bookId } = req.params;

    if (bookId.length > 200)
      return res.status(400).json({ message: "Book not found" });

    const user = await User.findByIdAndUpdate(req.user.userId, change(bookId));

    if (!user) return res.status(404).json({ message: "User not found" });

    return res.status(200).json({ message: "Cart updated" });
  } catch (err) {
    console.error(err);

    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const addToCart = changeCart((id) => ({ $addToSet: { cart: id } }));
export const removeFromCart = changeCart((id) => ({ $pull: { cart: id } }));
