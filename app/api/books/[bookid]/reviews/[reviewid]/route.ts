import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/review.service";
import { updateReviewSchema, bookIdParam, reviewIdParam } from "@/validation/review";
import { requireUser } from "@/lib/security";

type Ctx<P extends Record<string, string>> = { params: Promise<P> };

export async function GET(req: NextRequest, { params }: Ctx<{ bookId: string; reviewid: string }>) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { bookId, reviewid } = await params;
  const v1 = bookIdParam.safeParse(bookId);
  const v2 = reviewIdParam.safeParse(reviewid);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  try {
    const data = await service.getOne(reviewid);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ message: "Review niet gevonden" }, { status: e.message === "NOT_FOUND" ? 404 : 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Ctx<{ bookId: string; reviewid: string }>) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { bookId, reviewid } = await params;
  const v1 = bookIdParam.safeParse(bookId);
  const v2 = reviewIdParam.safeParse(reviewid);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  const body = await req.json();
  const parsed = updateReviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });

  try {
    await service.update(reviewid, gate.session.user.id, gate.session.user.role === "ADMIN", parsed.data);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const map: Record<string, number> = { NOT_FOUND: 404, FORBIDDEN: 403 };
    const status = map[e.message] ?? 500;
    const msg = e.message === "FORBIDDEN" ? "Je mag deze review niet aanpassen" : "Review niet gevonden";
    return NextResponse.json({ message: msg }, { status });
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx<{ bookId: string; reviewid: string }>) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const { bookId, reviewid } = await params;
  const v1 = bookIdParam.safeParse(bookId);
  const v2 = reviewIdParam.safeParse(reviewid);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  try {
    await service.remove(reviewid, gate.session.user.id, gate.session.user.role === "ADMIN");
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const map: Record<string, number> = { NOT_FOUND: 404, FORBIDDEN: 403 };
    const status = map[e.message] ?? 500;
    const msg = e.message === "FORBIDDEN" ? "Je mag deze review niet verwijderen" : "Review niet gevonden";
    return NextResponse.json({ message: msg }, { status });
  }
}