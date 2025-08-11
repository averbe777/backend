import { NextResponse } from "next/server";
import { registerSchema } from "@/validation/auth";
import { connectMongoDB } from "@/lib/mongodb";
import bcrypt from "bcrypt";

const CI = { locale: "en", strength: 2 } as const;

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  const { username, email, password, firstName, lastName } = parsed.data;

  const client = await connectMongoDB;
  const db = client.db();

  const [emailExists, usernameExists] = await Promise.all([
    db.collection("users").findOne({ email: { $regex: `^${email}$`, $options: "i" } }, { collation: CI }),
    db.collection("users").findOne({ username: { $regex: `^${username}$`, $options: "i" } }, { collation: CI }),
  ]);
  if (emailExists) return NextResponse.json({ message: "E-mail is al in gebruik" }, { status: 409 });
  if (usernameExists) return NextResponse.json({ message: "Gebruikersnaam is al in gebruik" }, { status: 409 });

  const now = new Date();
  const passwordHash = await bcrypt.hash(password, 10);

  const doc = {
    username,
    email,
    passwordHash,
    firstName: firstName ?? null,
    lastName: lastName ?? null,
    role: "USER" as const,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  const res = await db.collection("users").insertOne(doc);

  return NextResponse.json(
    {
      _id: res.insertedId.toString(),
      username: doc.username,
      email: doc.email,
      firstName: doc.firstName,
      lastName: doc.lastName,
      role: doc.role,
    },
    { status: 201 }
  );
}
