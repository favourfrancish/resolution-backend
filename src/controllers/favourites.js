import User from "../database/userSchema.js";

export default async function addToFavourites(req, res) {
  try {
    const userId = req.user.userId;

    const { title, description, author, image, type, link, pdfUrl } = req.body;

    if (!title || !description || !author || !image || !type) {
      return res.status(400).json({
        message: "Complete book information is required",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const existingBook = user.favouriteBooks.some(
      (book) => book.title === title && book.author === author,
    );

    if (existingBook) {
      return res.status(409).json({
        message: "Book is already in favourites",
      });
    }

    user.favouriteBooks.push({
      title,
      description,
      author,
      image,
      type,
      link,
      pdfUrl,
    });

    await user.save();

    return res.status(201).json({
      message: "Favourite book added successfully",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
}

export async function removeFromFavourites(req, res) {
  try {
    const { bookId } = req.params;

    const user = await User.findOneAndUpdate(
      { _id: req.user.userId, "favouriteBooks._id": bookId },
      { $pull: { favouriteBooks: { _id: bookId } } },
    );

    if (!user) {
      return res.status(404).json({
        message: "Book is not in favourites",
      });
    }

    return res.status(200).json({
      message: "Favourite book removed",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
}
