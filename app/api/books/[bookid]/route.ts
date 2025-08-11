import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/book.service";
import { updateBookSchema } from "@/validation/book";
import { requireUser, requireAdmin } from "@/lib/security";

export async function GET(req: NextRequest, { params }: { params: { bookid: string } }) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  try {
    const data = await service.get(params.bookid);
    return NextResponse.json(data);
  } catch (e: any) {
    const status = e.message === "NOT_FOUND" ? 404 : 500;
    return NextResponse.json({ message: "Boek niet gevonden" }, { status });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { bookid: string } }) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const body = await req.json();
  const parsed = updateBookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }
  try {
    await service.update(params.bookid, parsed.data);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const map: Record<string, { status: number; message: string }> = {
      NOT_FOUND: { status: 404, message: "Boek niet gevonden" },
      ISBN_DUPLICATE: { status: 409, message: "ISBN bestaat al" },
      AUTHOR_NOT_FOUND: { status: 400, message: "Auteur niet gevonden" },
      GENRES_NOT_FOUND: { status: 400, message: "Een of meer genres bestaan niet" },
    };
    const hit = map[e.message];
    if (hit) return NextResponse.json({ message: hit.message }, { status: hit.status });
    return NextResponse.json({ message: "Onbekende fout" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  try {
    await service.remove(params.id);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const status = e.message === "NOT_FOUND" ? 404 : 500;
    return NextResponse.json({ message: "Boek niet gevonden" }, { status });
  }
}