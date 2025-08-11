import { Schema, model, models, Document, Model } from "mongoose";

export interface IAuthor {
  name: string;
  bio?: string;
  dateOfBirth?: Date;
  website?: string;
}

type Timestamps = { createdAt: Date; updatedAt: Date };
export type AuthorDocument = IAuthor & Document & Timestamps;
export type AuthorModel = Model<AuthorDocument>;

const AuthorSchema = new Schema<AuthorDocument>(
  {
    name: { type: String, required: true, trim: true },
    bio: { type: String },
    dateOfBirth: { type: Date },
    website: { type: String },
  },
  { timestamps: true }
);

AuthorSchema.index({ name: 1 });

const Author =
  (models.Author as AuthorModel) || model<AuthorDocument>("Author", AuthorSchema);
export default Author;
