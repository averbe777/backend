import { NextResponse } from "next/server";
import { loginSchema } from "@/validation/auth";
import { connectMongoDB } from "@/lib/mongodb";
import bcrypt from "bcrypt";

const CI = { locale: "en", strength: 2 } as const;

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  const { identifier, password } = parsed.data;

  const client = await connectMongoDB;
  const db = client.db();

  const isEmail = identifier.includes("@");
  const filter = isEmail
    ? { email: { $regex: `^${identifier}$`, $options: "i" } }
    : { username: { $regex: `^${identifier}$`, $options: "i" } };

  const user = await db.collection("users").findOne(filter, { collation: CI });

  if (!user) return NextResponse.json({ message: "Ongeldige login" }, { status: 401 });
  if (user.isActive === false) return NextResponse.json({ message: "Account is gedeactiveerd" }, { status: 403 });

  const ok = await bcrypt.compare(password, user.passwordHash ?? "");
  if (!ok) return NextResponse.json({ message: "Ongeldige login" }, { status: 401 });

  return NextResponse.json(
    {
      user: {
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        firstName: user.firstName ?? null,
        lastName: user.lastName ?? null,
        role: user.role ?? "USER",
      },
      note: "Gebruik signIn('credentials') voor echte login & sessie-cookies via NextAuth.",
    },
    { status: 200 }
  );
}