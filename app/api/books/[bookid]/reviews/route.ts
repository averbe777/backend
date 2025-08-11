import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/review.service";
import { createReviewSchema, bookIdParam } from "@/validation/review";
import { requireUser } from "@/lib/security";

export async function GET(req: NextRequest, { params }: { params: { bookId: string } }) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const valid = bookIdParam.safeParse(params.bookId);
  if (!valid.success) return NextResponse.json({ message: "Ongeldig bookId" }, { status: 400 });

  const data = await service.listForBook(params.bookId);
  return NextResponse.json(data);
}

export async function POST(req: NextRequest, { params }: { params: { bookId: string } }) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const v = bookIdParam.safeParse(params.bookId);
  if (!v.success) return NextResponse.json({ message: "Ongeldig bookId" }, { status: 400 });

  const body = await req.json();
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const created = await service.create(params.bookId, gate.session.user.id, parsed.data);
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