import Task from "../models/Task";
import Category from "../models/Category";
import { ITask } from "../../types/models";
import mongoose from "mongoose";

export const createTask = async (taskData: Partial<ITask>) => {
  const task = new Task(taskData);
  return await task.save();
};

export const getTaskById = async (id: string) => {
  return await Task.findById(id)
    .populate("author", "telegramId username")
    .populate("categories", "name");
};

export const getTasksByAuthor = async (authorId: string) => {
  if (!mongoose.Types.ObjectId.isValid(authorId)) {
    throw new Error("Некорректный формат authorId. Ожидается ObjectId.");
  }

  return await Task.find({ author: new mongoose.Types.ObjectId(authorId) })
    .populate("categories", "name")
    .sort({ createdAt: -1 });
};

export const getAllTasks = async (limit = 10) => {
  return await Task.find()
    .populate("author", "telegramId username")
    .populate("categories", "name")
    .sort({ createdAt: -1 })
    .limit(limit);
};

export const acceptTask = async (taskId: string, userId: string) => {
  return await Task.findByIdAndUpdate(
    taskId,
    {
      isAccepted: true,
      $push: {
        history: {
          action: 'accepted',
          user: userId,
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );
};

export const completeTask = async (taskId: string, userId: string) => {
  return await Task.findByIdAndUpdate(
    taskId,
    {
      isCompleted: true,
      $push: {
        history: {
          action: 'completed',
          user: userId,
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );
};

export const createCategory = async (name: string) => {
  const existing = await Category.findOne({ name });
  if (existing) {
    return null;
  }
  const category = new Category({ name });
  return await category.save();
};

export const getAllCategories = async () => {
  return await Category.find().sort({ name: 1 });
};

export const getCategoryById = async (id: string) => {
  return await Category.findById(id);
};

export const deleteCategoryByName = async (name: string) => {
  return await Category.findOneAndDelete({ name });
};

export const getCategoryByName = async (name: string) => {
  return await Category.findOne({ name });
};

export const getCompletedTasksByAuthor = async (authorId: string) => {
  return await Task.find({ author: new mongoose.Types.ObjectId(authorId), isCompleted: true })
    .populate("categories", "name")
    .sort({ createdAt: -1 });
};

export const getCreatedTasksCountByAuthor = async (authorId: string) => {
  return await Task.countDocuments({ author: new mongoose.Types.ObjectId(authorId) });
};

export const getCompletedTasksCountByAuthor = async (authorId: string) => {
  return await Task.countDocuments({ 
    author: new mongoose.Types.ObjectId(authorId), 
    isCompleted: true 
  });
};

export const updateTaskMedia = async (
  taskId: string,
  media: Array<{ url?: string; file_id?: string; type: "photo" | "video" }>
) => {
  return await Task.findByIdAndUpdate(
    taskId,
    { media },
    { new: true }
  );
};