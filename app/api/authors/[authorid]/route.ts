// app/api/authors/[authorId]/route.ts
import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/author.service";
import { updateAuthorSchema } from "@/validation/author";
import { requireUser, requireAdmin } from "@/lib/security";

// helper type voor context
type Ctx<P extends Record<string, string>> = { params: Promise<P> };

export async function GET(req: NextRequest, { params }: Ctx<{ authorId: string }>) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { authorId } = await params;

  try {
    const data = await service.get(authorId);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ message: "Auteur niet gevonden" }, { status: e.message === "NOT_FOUND" ? 404 : 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Ctx<{ authorId: string }>) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { authorId } = await params;
  const body = await req.json();
  const parsed = updateAuthorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await service.update(authorId, parsed.data);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    if (e.message === "DUPLICATE") return NextResponse.json({ message: "Auteur bestaat al" }, { status: 409 });
    if (e.message === "NOT_FOUND") return NextResponse.json({ message: "Auteur niet gevonden" }, { status: 404 });
    if (e.message === "INVALID")  return NextResponse.json({ message: "Naam mag niet leeg zijn" }, { status: 400 });
    return NextResponse.json({ message: "Onbekende fout" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx<{ authorId: string }>) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { authorId } = await params;

  try {
    await service.remove(authorId);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    return NextResponse.json({ message: "Auteur niet gevonden" }, { status: e.message === "NOT_FOUND" ? 404 : 500 });
  }
}