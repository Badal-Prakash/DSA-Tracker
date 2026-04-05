import { Schema, Types, model, models } from "mongoose";

export type ProgressDocument = {
  problemId: Types.ObjectId;
  solved: boolean;
  bookmarked: boolean;
  notes: string;
  updatedAt: Date;
};

const progressSchema = new Schema<ProgressDocument>(
  {
    problemId: {
      type: Schema.Types.ObjectId,
      ref: "Problem",
      required: true,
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

progressSchema.index({ problemId: 1 }, { unique: true });

export const Progress =
  models.Progress || model<ProgressDocument>("Progress", progressSchema);
