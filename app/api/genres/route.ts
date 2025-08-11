import { NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { createGenreSchema } from "@/validation/genre";

export async function GET() {
  const client = await connectMongoDB;
  const db = client.db();

  const docs = await db.collection("genres").find().sort({ name: 1 }).toArray();
  return NextResponse.json(
    docs.map(d => ({ _id: d._id.toString(), name: d.name, description: d.description ?? null }))
  );
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = createGenreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  const { name, description } = parsed.data;
  const client = await connectMongoDB;
  const db = client.db();

  const existing = await db.collection("genres").findOne({
    name: { $regex: `^${name.trim()}$`, $options: "i" },
  });
  if (existing) {
    return NextResponse.json({ message: "Genre bestaat al" }, { status: 409 });
  }

  const now = new Date();
  const result = await db.collection("genres").insertOne({
    name: name.trim(),
    description: description?.trim() ?? null,
    createdAt: now,
    updatedAt: now,
  });

  return NextResponse.json(
    { _id: result.insertedId.toString(), name: name.trim(), description: description ?? null },
    { status: 201 }
  );
}