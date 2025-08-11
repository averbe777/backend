import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/book.service";
import { createBookSchema } from "@/validation/book";
import { requireUser, requireAdmin } from "@/lib/security";

export async function GET(req: NextRequest) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const data = await service.list();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const body = await req.json();
  const parsed = createBookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const created = await service.create(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    const map: Record<string, { status: number; message: string }> = {
      ISBN_DUPLICATE: { status: 409, message: "ISBN bestaat al" },
      AUTHOR_NOT_FOUND: { status: 400, message: "Auteur niet gevonden" },
      GENRES_NOT_FOUND: { status: 400, message: "Een of meer genres bestaan niet" },
    };
    const hit = map[e.message];
    if (hit) return NextResponse.json({ message: hit.message }, { status: hit.status });
    return NextResponse.json({ message: "Onbekende fout" }, { status: 500 });
  }
}