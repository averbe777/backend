import { NextResponse } from "next/server";
import * as service from "@/app/services/review.service";
import { updateReviewSchema, bookIdParam, reviewIdParam } from "@/validation/review";
// import { getServerSession } from "next-auth"; import { authOptions } from "@/auth";

export async function GET(_req: Request, { params }: { params: { bookId: string; id: string } }) {
  const v1 = bookIdParam.safeParse(params.bookId);
  const v2 = reviewIdParam.safeParse(params.id);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  try {
    const data = await service.getOne(params.id);
    return NextResponse.json(data);
  } catch (e: any) {
    const status = e.message === "NOT_FOUND" ? 404 : 500;
    return NextResponse.json({ message: "Review niet gevonden" }, { status });
  }
}

export async function PUT(req: Request, { params }: { params: { bookId: string; id: string } }) {
  const v1 = bookIdParam.safeParse(params.bookId);
  const v2 = reviewIdParam.safeParse(params.id);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  const body = await req.json();
  const parsed = updateReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  // const session = await getServerSession(authOptions);
  // if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  // const userId = session.user.id; const isAdmin = session.user.role === "ADMIN";
  const userId = body.userId as string; // tijdelijk
  const isAdmin = !!body.isAdmin;       // tijdelijk

  try {
    await service.update(params.id, userId, isAdmin, parsed.data);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const map: Record<string, number> = { NOT_FOUND: 404, FORBIDDEN: 403 };
    const status = map[e.message] ?? 500;
    const msg = e.message === "FORBIDDEN" ? "Je mag deze review niet aanpassen" : "Review niet gevonden";
    return NextResponse.json({ message: msg }, { status });
  }
}

export async function DELETE(req: Request, { params }: { params: { bookId: string; id: string } }) {
  const v1 = bookIdParam.safeParse(params.bookId);
  const v2 = reviewIdParam.safeParse(params.id);
  if (!v1.success || !v2.success) return NextResponse.json({ message: "Ongeldige id" }, { status: 400 });

  // const session = await getServerSession(authOptions);
  // if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  // const userId = session.user.id; const isAdmin = session.user.role === "ADMIN";
  const body = await req.json().catch(() => ({} as any));
  const userId = body.userId as string; // tijdelijk
  const isAdmin = !!body.isAdmin;       // tijdelijk

  try {
    await service.remove(params.id, userId, isAdmin);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    const map: Record<string, number> = { NOT_FOUND: 404, FORBIDDEN: 403 };
    const status = map[e.message] ?? 500;
    const msg = e.message === "FORBIDDEN" ? "Je mag deze review niet verwijderen" : "Review niet gevonden";
    return NextResponse.json({ message: msg }, { status });
  }
}
