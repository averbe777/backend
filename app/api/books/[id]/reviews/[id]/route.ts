import { NextResponse, NextRequest } from "next/server";
import * as service from "@/app/services/review.service";
import { updateReviewSchema, bookIdParam, reviewIdParam } from "@/validation/review";
import { requireUser } from "@/lib/security";

export async function GET(req: NextRequest, { params }: { params: { bookId: string; reviewid: string } }) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const v1 = bookIdParam.safeParse(params.bookId);
  const v2 = reviewIdParam.safeParse(params.reviewid);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  try {
    const data = await service.getOne(params.reviewid);
    return NextResponse.json(data);
  } catch (e: any) {
    const status = e.message === "NOT_FOUND" ? 404 : 500;
    return NextResponse.json({ message: "Review niet gevonden" }, { status });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { bookId: string; reviewid: string } }) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const v1 = bookIdParam.safeParse(params.bookId);
  const v2 = reviewIdParam.safeParse(params.reviewid);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  const body = await req.json();
  const parsed = updateReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await service.update(params.reviewid, gate.session.user.id, gate.session.user.role === "ADMIN", parsed.data);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const map: Record<string, number> = { NOT_FOUND: 404, FORBIDDEN: 403 };
    const status = map[e.message] ?? 500;
    const msg = e.message === "FORBIDDEN" ? "Je mag deze review niet aanpassen" : "Review niet gevonden";
    return NextResponse.json({ message: msg }, { status });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { bookId: string; reviewid: string } }) {
  const gate = await requireUser(req);
  if (!gate.ok) return NextResponse.json(gate.body, { status: gate.status });

  const v1 = bookIdParam.safeParse(params.bookId);
  const v2 = reviewIdParam.safeParse(params.reviewid);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  try {
    await service.remove(params.reviewid, gate.session.user.id, gate.session.user.role === "ADMIN");
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const map: Record<string, number> = { NOT_FOUND: 404, FORBIDDEN: 403 };
    const status = map[e.message] ?? 500;
    const msg = e.message === "FORBIDDEN" ? "Je mag deze review niet verwijderen" : "Review niet gevonden";
    return NextResponse.json({ message: msg }, { status });
  }
}