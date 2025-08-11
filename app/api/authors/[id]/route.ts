import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/author.service";
import { updateAuthorSchema } from "@/validation/author";
import { requireUser, requireAdmin } from "@/lib/security";

export async function GET(req: NextRequest, { params }: { params: { authorid: string } }) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  try {
    const data = await service.get(params.authorid);
    return NextResponse.json(data);
  } catch (e: any) {
    const status = e.message === "NOT_FOUND" ? 404 : 500;
    return NextResponse.json({ message: "Auteur niet gevonden" }, { status });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const body = await req.json();
  const parsed = updateAuthorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await service.update(params.id, parsed.data);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    if (e.message === "DUPLICATE") return NextResponse.json({ message: "Auteur bestaat al" }, { status: 409 });
    if (e.message === "NOT_FOUND") return NextResponse.json({ message: "Auteur niet gevonden" }, { status: 404 });
    if (e.message === "INVALID") return NextResponse.json({ message: "Naam mag niet leeg zijn" }, { status: 400 });
    return NextResponse.json({ message: "Onbekende fout" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { authorid: string } }) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  try {
    await service.remove(params.authorid);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const status = e.message === "NOT_FOUND" ? 404 : 500;
    return NextResponse.json({ message: "Auteur niet gevonden" }, { status });
  }
}