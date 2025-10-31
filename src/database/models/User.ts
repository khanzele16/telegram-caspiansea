import { model, Schema } from "mongoose";
import { IUser } from "../../types/models";

const User = new Schema<IUser>(
  {
    telegramId: {
      type: Number,
      required: true,
      unique: true,
    },
    username: {
      type: String,
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    role: {
      type: [String],
      enum: ["ACTIVIST", "VOLONTER", "ADMIN"],
      default: ["VOLONTER"],
    },
    rating: {
      type: Number,
      default: 0,
    }
  },
  { timestamps: true }
);

export default model("User", User);