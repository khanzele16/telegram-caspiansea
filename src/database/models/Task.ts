import { model, Schema } from "mongoose";
import { ITask } from "../../types/models";

const Task = new Schema<ITask>(
  {
    title: {
      type: String,
      required: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      maxlength: 1000,
    },
    location: {
      latitude: { type: Number, required: true, min: -90, max: 90 },
      longtitude: { type: Number, required: true, min: -180, max: 180 },
    },
    categories: [
      { type: Schema.Types.ObjectId, ref: "Category", required: true },
    ],
    media: [
      {
        file_id: { type: String }, // Telegram file_id (опционально)
        url: { type: String }, // URL на backend сервере
        type: { type: String, enum: ["photo", "video"], required: true },
      },
    ],
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    isCompleted: { type: Boolean, default: false },
    isAccepted: { type: Boolean, default: false },
    history: [
      {
        action: {
          type: String,
          enum: ["created", "accepted", "completed"],
          required: true,
        },
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    from: {
      type: String,
      enum: ["Телеграм бот", "Мобильное приложение"],
      default: "Телеграм бот",
    },
  },
  { timestamps: true }
);

export default model("Task", Task);
