import { connectMongoDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";

const COL = "reviews";
const BOOKS = "books";
const USERS = "users";

const basePipeline = [
  {
    $lookup: {
      from: USERS,
      localField: "user",
      foreignField: "_id",
      as: "user",
    },
  },
  { $unwind: "$user" },
];

export async function findByBook(bookId: string) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).aggregate([
    { $match: { book: new ObjectId(bookId) } },
    ...basePipeline,
    { $sort: { createdAt: -1 } },
  ]).toArray();
}

export async function findOne(reviewId: string) {
  const db = (await connectMongoDB).db();
  const docs = await db.collection(COL).aggregate([
    { $match: { _id: new ObjectId(reviewId) } },
    ...basePipeline,
    { $limit: 1 },
  ]).toArray();
  return docs[0] ?? null;
}

export async function findByUserAndBook(userId: string, bookId: string) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).findOne({
    user: new ObjectId(userId),
    book: new ObjectId(bookId),
  });
}

export async function insert(doc: any) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).insertOne(doc);
}

export async function update(reviewId: string, set: any) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).updateOne({ _id: new ObjectId(reviewId) }, { $set: set });
}

export async function remove(reviewId: string) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).deleteOne({ _id: new ObjectId(reviewId) });
}

export async function bookExists(bookId: string) {
  const db = (await connectMongoDB).db();
  return !!(await db.collection(BOOKS).findOne({ _id: new ObjectId(bookId) }, { projection: { _id: 1 } }));
}