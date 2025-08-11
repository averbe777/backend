import * as repo from "@/app/repositories/review.repo";
import { CreateReviewDTO, UpdateReviewDTO } from "@/validation/review";
import { ObjectId } from "mongodb";

function toDTO(d: any) {
  return {
    _id: d._id.toString(),
    rating: d.rating,
    title: d.title ?? null,
    comment: d.comment ?? null,
    book: d.book.toString(),
    user: { _id: d.user._id.toString(), name: d.user.name ?? d.user.username ?? d.user.email ?? "User" },
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

export async function listForBook(bookId: string) {
  const docs = await repo.findByBook(bookId);
  return docs.map(toDTO);
}

export async function getOne(reviewId: string) {
  const doc = await repo.findOne(reviewId);
  if (!doc) throw new Error("NOT_FOUND");
  return toDTO(doc);
}

export async function create(bookId: string, userId: string, data: CreateReviewDTO) {
  if (!(await repo.bookExists(bookId))) throw new Error("BOOK_NOT_FOUND");
  if (await repo.findByUserAndBook(userId, bookId)) throw new Error("DUPLICATE");

  const now = new Date();
  const doc = {
    user: new ObjectId(userId),
    book: new ObjectId(bookId),
    rating: data.rating,
    title: data.title?.trim() ?? null,
    comment: data.comment?.trim() ?? null,
    createdAt: now,
    updatedAt: now,
  };

  const res = await repo.insert(doc);
  const created = await repo.findOne(res.insertedId.toString());
  return toDTO(created);
}

export async function update(reviewId: string, requesterId: string, isAdmin: boolean, data: UpdateReviewDTO) {
  const existing = await repo.findOne(reviewId);
  if (!existing) throw new Error("NOT_FOUND");
  const isOwner = existing.user._id.toString() === requesterId;
  if (!isOwner && !isAdmin) throw new Error("FORBIDDEN");

  const set: any = { updatedAt: new Date() };
  if (typeof data.rating === "number") set.rating = data.rating;
  if (typeof data.title !== "undefined") set.title = data.title?.trim() || null;
  if (typeof data.comment !== "undefined") set.comment = data.comment?.trim() || null;

  await repo.update(reviewId, set);
}

export async function remove(reviewId: string, requesterId: string, isAdmin: boolean) {
  const existing = await repo.findOne(reviewId);
  if (!existing) throw new Error("NOT_FOUND");
  const isOwner = existing.user._id.toString() === requesterId;
  if (!isOwner && !isAdmin) throw new Error("FORBIDDEN");

  await repo.remove(reviewId);
}