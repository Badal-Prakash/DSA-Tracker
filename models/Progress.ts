import { Schema, Types, model, models } from "mongoose";
import { ProgressStatus } from "@/types";

export type ProgressDocument = {
  userId: Types.ObjectId;
  problemId: Types.ObjectId;
  status: ProgressStatus;
  solved: boolean;
  bookmarked: boolean;
  notes: string;
  updatedAt: Date;
};

const progressSchema = new Schema<ProgressDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    problemId: {
      type: Schema.Types.ObjectId,
      ref: "Problem",
      required: true,
    },
    status: {
      type: String,
      enum: ["not_started", "attempted", "solved"],
      default: "not_started",
    },
    solved: {
      type: Boolean,
      default: false,
    },
    bookmarked: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

progressSchema.index({ userId: 1, problemId: 1 }, { unique: true });
progressSchema.index({ userId: 1, status: 1 });

export const Progress =
  models.Progress || model<ProgressDocument>("Progress", progressSchema);
