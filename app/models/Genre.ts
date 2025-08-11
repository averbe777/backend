import { Schema, model, models, Document, Model } from "mongoose";

export interface IGenre {
  name: string;
  description?: string;
}

type Timestamps = { createdAt: Date; updatedAt: Date };
export type GenreDocument = IGenre & Document & Timestamps;
export type GenreModel = Model<GenreDocument>;

const GenreSchema = new Schema<GenreDocument>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String },
  },
  { timestamps: true }
);

GenreSchema.index({ name: 1 }, { unique: true });

const Genre =
  (models.Genre as GenreModel) || model<GenreDocument>("Genre", GenreSchema);
export default Genre;
