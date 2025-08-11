import { connectMongoDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";

const COL = "genres";

const CI = { locale: "en", strength: 2 } as const;

export async function findAll() {
  const db = (await connectMongoDB).db();
  return db.collection(COL).find().sort({ name: 1 }).toArray();
}

export async function findById(id: string) {
  const db = (await connectMongoDB).db();
  return db.collection(COL).findOne({ _id: new ObjectId(id) });
}

export async function findByNameCI(name: string, excludeId?: string) {
  const db = (await connectMongoDB).db();
  const filter: any = { name: { $regex: `^${name}$`, $options: "i" } };
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) };
  return db.collection(COL).findOne(filter, { collation: CI });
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