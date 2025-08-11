import { Schema, model, models, Types, Document, Model } from "mongoose";

export interface IBook {
  title: string;
  summary?: string;
  publishedYear?: number;
  isbn?: string;
  pages?: number;
  author: Types.ObjectId;
  genres: Types.ObjectId[];
  isAvailable?: boolean;
  coverImage?: string;
  images?: string[];
}

type Timestamps = { createdAt: Date; updatedAt: Date };
export type BookDocument = IBook & Document & Timestamps;
export type BookModel = Model<BookDocument>;

const BookSchema = new Schema<BookDocument>(
  {
    title: { type: String, required: true, trim: true },
    summary: { type: String },
    publishedYear: { type: Number },
    isbn: { type: String, unique: true, sparse: true },
    pages: { type: Number },

    author: { type: Schema.Types.ObjectId, ref: "Author", required: true },
    genres: [{ type: Schema.Types.ObjectId, ref: "Genre", required: true }],

    isAvailable: { type: Boolean, default: true },
    coverImage: { type: String },
    images: [{ type: String }],
  },
  { timestamps: true }
);

BookSchema.index({ title: 1, author: 1 });
BookSchema.index({ isbn: 1 }, { unique: true, sparse: true });

const Book =
  (models.Book as BookModel) || model<BookDocument>("Book", BookSchema);
export default Book;
