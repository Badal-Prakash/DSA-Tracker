import { Schema, Types, model, models } from "mongoose";

export type ProblemDocument = {
  _id: Types.ObjectId;
  title: string;
  link: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  companies: string[];
  sources: string[];
  sheet: string; // slug from DB e.g. "a2z-sheet"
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
