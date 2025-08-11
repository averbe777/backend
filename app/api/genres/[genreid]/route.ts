import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/genre.service";
import { updateGenreSchema } from "@/validation/genre";
import { requireUser, requireAdmin } from "@/lib/security";

type Ctx<P extends Record<string, string>> = { params: Promise<P> };

export async function GET(req: NextRequest, { params }: Ctx<{ genreid: string }>) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { genreid } = await params;

  try {
    const data = await service.get(genreid);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ message: "Genre niet gevonden" }, { status: e.message === "NOT_FOUND" ? 404 : 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Ctx<{ genreid: string }>) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { genreid } = await params;

  const body = await req.json();
  const parsed = updateGenreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await service.update(genreid, parsed.data);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    if (e.message === "DUPLICATE") return NextResponse.json({ message: "Genre met die naam bestaat al" }, { status: 409 });
    if (e.message === "NOT_FOUND") return NextResponse.json({ message: "Genre niet gevonden" }, { status: 404 });
    if (e.message === "INVALID")  return NextResponse.json({ message: "Naam mag niet leeg zijn" }, { status: 400 });
    return NextResponse.json({ message: "Onbekende fout" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx<{ genreid: string }>) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { genreid } = await params;

  try {
    await service.remove(genreid);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    return NextResponse.json({ message: "Genre niet gevonden" }, { status: e.message === "NOT_FOUND" ? 404 : 500 });
  }
}