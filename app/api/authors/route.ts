import { NextResponse, NextRequest } from "next/server";
import { createAuthorSchema } from "@/validation/author";
import * as service from "@/app/services/author.service";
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
  const parsed = createAuthorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Validatiefout", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const created = await service.create(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    if (e.message === "DUPLICATE") {
      return NextResponse.json({ message: "Auteur bestaat al" }, { status: 409 });
    }
    return NextResponse.json({ message: "Onbekende fout" }, { status: 500 });
  }
}