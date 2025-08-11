import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/review.service";
import { createReviewSchema, bookIdParam } from "@/validation/review";
import { requireUser } from "@/lib/security";

type Ctx<P extends Record<string, string>> = { params: Promise<P> };

export async function GET(req: NextRequest, { params }: Ctx<{ bookid: string }>) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { bookid } = await params;
  const valid = bookIdParam.safeParse(bookid);
  if (!valid.success) return NextResponse.json({ message: "Ongeldig bookId" }, { status: 400 });

  const data = await service.listForBook(bookid);
  return NextResponse.json(data);
}

export async function POST(req: NextRequest, { params }: Ctx<{ bookid: string }>) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { bookid } = await params;
  const v = bookIdParam.safeParse(bookid);
  if (!v.success) return NextResponse.json({ message: "Ongeldig bookId" }, { status: 400 });

  const body = await req.json();
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const created = await service.create(bookid, gate.session.user.id, parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    const map: Record<string, { status: number; message: string }> = {
      BOOK_NOT_FOUND: { status: 404, message: "Boek niet gevonden" },
      DUPLICATE: { status: 409, message: "Je hebt dit boek al beoordeeld" },
    };
    const hit = map[e.message];
    if (hit) return NextResponse.json({ message: hit.message }, { status: hit.status });
    return NextResponse.json({ message: "Onbekende fout" }, { status: 500 });
  }
}