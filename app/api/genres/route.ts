import { NextResponse } from "next/server";
import * as service from "@/app/services/genre.service";
import { createGenreSchema } from "@/validation/genre";

export async function GET() {
  const data = await service.list();
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = createGenreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const created = await service.create(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    if (e.message === "DUPLICATE") return NextResponse.json({ message: "Genre bestaat al" }, { status: 409 });
    return NextResponse.json({ message: "Onbekende fout" }, { status: 500 });
  }
}
