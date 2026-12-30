import mongoose, { Schema } from "mongoose";

const UserSchema = new Schema(
  {
    username: {
      type: String,
      minLength: 5,
      required: true,
      trim: true,
      unique: true,
    },

    email: {
      type: String,
      trim: true,
      required: true,
      unique: true,
      lowercase: true,
    },

    password: {
      type: String,
      trim: true,
      required: true,
      minLength: 8,
    },

    /* The link for choosing a new password, while one is waiting to be used. */
    passwordReset: {
      type: new Schema({ hash: String, expires: Date }, { _id: false }),
      select: false,
    },

    /* Sessions from before this no longer count. */
    passwordChangedAt: {
      type: Date,
      select: false,
    },

    gender: {
      type: String,
      enum: ["male", "female"],
      required: true,
    },

    image: {
      type: String,
      default: "/people.png",
    },

    resolutions: [
      {
        year: {
          type: Number,
          required: true,
        },

        items: {
          type: [String],
          required: true,
        },

        letter: {
          type: String,
          required: true,
          trim: true,
        },

        deadline: {
          type: Date,
        },

        /* The ones reached so far, by their place in `items`. */
        achieved: [
          new Schema(
            {
              index: { type: Number, required: true },
              at: { type: Date, required: true },
            },
            { _id: false },
          ),
        ],
      },
    ],

    /* One entry per task. `week` is the Monday it belongs to, written as
     * YYYY-MM-DD in the person's own time zone. */
    tasks: [
      {
        title: {
          type: String,
          required: true,
          trim: true,
          maxLength: 200,
        },

        week: {
          type: String,
          required: true,
        },

        /* The resolution it works towards, when it has one. */
        resolution: {
          type: new Schema({ year: Number, index: Number }, { _id: false }),
          default: null,
        },

        completed: {
          type: Boolean,
          default: false,
        },
      },
    ],

    /* Weeks whose tasks have been written from the resolutions. */
    plannedWeeks: [String],

    thoughts: [
      {
        content: {
          type: String,
          required: true,
          trim: true,
        },

        dateCreated: {
          type: Date,
          default: Date.now,
        },

        updatedAt: {
          type: Date,
        },

        pinned: {
          type: Boolean,
          default: false,
        },
      },
    ],

    favouriteBooks: [
      {
        title: {
          type: String,
          trim: true,
        },
        author: {
          type: String,
          trim: true,
        },
        description: {
          type: String,
          trim: true,
        },
        image: {
          type: String,
        },
        type: {
          type: String,
          enum: ["free", "catalogue"],
        },
        link: {
          type: String,
        },
        pdfUrl: {
          type: String,
        },
      },
    ],

    /* Ids of the books someone wants. */
    cart: [String],

    circles: [
      {
        type: Schema.Types.ObjectId,
        ref: "Circles",
      },
    ],

    receivedCircleRequests: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CircleRequest",
      },
    ],
  },
  {
    timestamps: true,
  },
);

const User = mongoose.model("User", UserSchema);

export default User;
