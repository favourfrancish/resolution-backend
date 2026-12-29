import mongoose, { Schema } from "mongoose";

const CircleSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    image: {
      type: String,
      default: null,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    admins: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    members: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    inviteSent: [
      {
        type: Schema.Types.ObjectId,
        ref: "CircleRequest",
      },
    ],

    messages: [
      {
        type: Schema.Types.ObjectId,
        ref: "Messages",
      },
    ],
  },
  {
    timestamps: true,
  },
);
const Circles = mongoose.model("Circles", CircleSchema);

const CircleRequestSchema = new Schema(
  {
    circle: {
      type: Schema.Types.ObjectId,
      ref: "Circles",
      required: true,
    },

    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

const CircleRequest = mongoose.model("CircleRequest", CircleRequestSchema);

export { Circles, CircleRequest };
