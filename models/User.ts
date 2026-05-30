import { Schema, model, models } from "mongoose";

export type UserDocument = {
  name: string;
  email: string;
  passwordHash: string;
  dailyGoal: number;
  role: "user" | "admin";
  createdAt: Date;
  updatedAt: Date;
};

const userSchema = new Schema<UserDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    dailyGoal: {
      type: Number,
      default: 3,
      min: 1,
      max: 50,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
  }
);

export const User = models.User || model<UserDocument>("User", userSchema);
