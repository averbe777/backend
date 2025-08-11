import { connectMongoDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";

const COL = "books";
const AUTHORS = "authors";
const GENRES = "genres";

const basePipeline = [
  {
    $lookup: {
      from: AUTHORS,
      localField: "author",
      foreignField: "_id",
      as: "author",
    },
  },
  { $unwind: "$author" },
  {
    $lookup: {
      from: GENRES,
      localField: "genres",
      foreignField: "_id",
      as: "genres",
    },
  },
];

export async function findAll() {
  const db = (await connectMongoDB).db();
  return db
    .collection(COL)
    .aggregate([
      ...basePipeline,
      { $sort: { title: 1 } },
    ])
    .toArray();
}

export async function findById(id: string) {
  const db = (await connectMongoDB).db();
  const docs = await db
    .collection(COL)
    .aggregate([
      { $match: { _id: new ObjectId(id) } },
      ...basePipeline,
      { $limit: 1 },
    ])
    .toArray();
  return docs[0] ?? null;
}

export async function findByISBN(isbn: string, excludeId?: string) {
  const db = (await connectMongoDB).db();
  const filter: any = { isbn };
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) };
  return db.collection(COL).findOne(filter);
}

export async function insert(doc: any) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).insertOne(doc);
}

export async function update(id: string, set: any) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).updateOne({ _id: new ObjectId(id) }, { $set: set });
}

export async function remove(id: string) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).deleteOne({ _id: new ObjectId(id) });
}

export async function authorExists(authorId: string) {
  const db = (await connectMongoDB).db();
  const count = await db.collection(AUTHORS).countDocuments({ _id: new ObjectId(authorId) }, { limit: 1 });
  return count > 0;
}

export async function genresExist(genreIds: string[]) {
  const db = (await connectMongoDB).db();
  const ids = genreIds.map(id => new ObjectId(id));
  const count = await db.collection(GENRES).countDocuments({ _id: { $in: ids } });
  return count === ids.length;
}