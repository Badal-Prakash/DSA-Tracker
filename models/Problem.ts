import { Schema, model, models } from "mongoose";

export type ProblemDocument = {
  _id?: any;
  title: string;
  link: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  companies: string[];
  sources: string[];
  sheet: string; // e.g. "Striver A2Z", "Striver SDE", "Striver Core", "Love Babbar"
  order: number;
};

const problemSchema = new Schema<ProblemDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    link: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      required: true,
    },
    topic: {
      type: String,
      required: true,
    },
    companies: {
      type: [String],
      default: [],
    },
    sources: {
      type: [String],
      default: [],
    },
    sheet: {
      type: String,
      required: true,
    },
    order: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

problemSchema.index({ sheet: 1, order: 1 });
problemSchema.index({ difficulty: 1 });
problemSchema.index({ topic: 1 });

export const Problem =
  models.Problem || model<ProblemDocument>("Problem", problemSchema);
