import { NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { updateGenreSchema } from "@/validation/genre";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const client = await connectMongoDB;
  const db = client.db();

  const doc = await db.collection("genres").findOne({ _id: new ObjectId(params.id) });
  if (!doc) return NextResponse.json({ message: "Genre niet gevonden" }, { status: 404 });

  return NextResponse.json({ _id: doc._id.toString(), name: doc.name, description: doc.description ?? null });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json();
  const parsed = updateGenreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  const client = await connectMongoDB;
  const db = client.db();

  const updates: Record<string, unknown> = {};
  if (typeof parsed.data.name === "string") {
    const name = parsed.data.name.trim();
    if (!name) return NextResponse.json({ message: "Naam mag niet leeg zijn" }, { status: 400 });
    const existing = await db.collection("genres").findOne({
      _id: { $ne: new ObjectId(params.id) },
      name: { $regex: `^${name}$`, $options: "i" },
    });
    if (existing) return NextResponse.json({ message: "Genre met die naam bestaat al" }, { status: 409 });
    updates.name = name;
  }
  if (typeof parsed.data.description !== "undefined") {
    updates.description = parsed.data.description?.trim() || null;
  }

  const res = await db.collection("genres").updateOne(
    { _id: new ObjectId(params.id) },
    { $set: { ...updates, updatedAt: new Date() } }
  );

  if (res.matchedCount === 0) return NextResponse.json({ message: "Genre niet gevonden" }, { status: 404 });
  return new Response(null, { status: 204 });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const client = await connectMongoDB;
  const db = client.db();

  const res = await db.collection("genres").deleteOne({ _id: new ObjectId(params.id) });
  if (res.deletedCount === 0) return NextResponse.json({ message: "Genre niet gevonden" }, { status: 404 });

  return new Response(null, { status: 204 });
}