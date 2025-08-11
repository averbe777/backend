import { NextResponse } from "next/server";
import * as service from "@/app/services/review.service";
import { createReviewSchema, bookIdParam } from "@/validation/review";
// import { getServerSession } from "next-auth"; import { authOptions } from "@/auth";

export async function GET(_req: Request, { params }: { params: { bookId: string } }) {
  const parsedId = bookIdParam.safeParse(params.bookId);
  if (!parsedId.success) return NextResponse.json({ message: "Ongeldig bookId" }, { status: 400 });

  const data = await service.listForBook(params.bookId);
  return NextResponse.json(data);
}

export async function POST(req: Request, { params }: { params: { bookId: string } }) {
  const parsedId = bookIdParam.safeParse(params.bookId);
  if (!parsedId.success) return NextResponse.json({ message: "Ongeldig bookId" }, { status: 400 });

  const body = await req.json();
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  // const session = await getServerSession(authOptions);
  // if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  // const userId = session.user.id;
  const userId = body.userId as string; // ← tijdelijk voor testen; vervang door session.user.id

  try {
    const created = await service.create(params.bookId, userId, parsed.data);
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