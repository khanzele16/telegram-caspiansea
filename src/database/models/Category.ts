import { model, Schema } from "mongoose";
import { ICategory } from "../../types/models";

const Category = new Schema<ICategory>(
  { 
    name: { 
      type: String, 
      required: true,
      unique: true,
    } 
  },
  { timestamps: true }
);

export default model("Category", Category);