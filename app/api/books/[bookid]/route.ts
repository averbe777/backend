import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/book.service";
import { updateBookSchema } from "@/validation/book";
import { requireUser, requireAdmin } from "@/lib/security";

type Ctx<P extends Record<string, string>> = { params: Promise<P> };

export async function GET(req: NextRequest, { params }: Ctx<{ bookid: string }>) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { bookid } = await params;

  try {
    const data = await service.get(bookid);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ message: "Boek niet gevonden" }, { status: e.message === "NOT_FOUND" ? 404 : 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Ctx<{ bookid: string }>) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { bookid } = await params;
  const body = await req.json();
  const parsed = updateBookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await service.update(bookid, parsed.data);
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

export async function DELETE(req: NextRequest, { params }: Ctx<{ bookid: string }>) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { bookid } = await params;

  try {
    await service.remove(bookid);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    return NextResponse.json({ message: "Boek niet gevonden" }, { status: e.message === "NOT_FOUND" ? 404 : 500 });
  }
}