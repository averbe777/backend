import { Schema, model, models, Types, Document, Model } from "mongoose";

export interface IReview {
  user: Types.ObjectId;
  book: Types.ObjectId;
  rating: number;
  title?: string;
  comment?: string;
}

type Timestamps = { createdAt: Date; updatedAt: Date };
export type ReviewDocument = IReview & Document & Timestamps;
export type ReviewModel = Model<ReviewDocument>;

const ReviewSchema = new Schema<ReviewDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    title: { type: String, trim: true },
    comment: { type: String },
  },
  { timestamps: true }
);

ReviewSchema.index({ user: 1, book: 1 }, { unique: true });
ReviewSchema.index({ book: 1, createdAt: -1 });

const Review =
  (models.Review as ReviewModel) || model<ReviewDocument>("Review", ReviewSchema);
export default Review;