import type { NextRequest } from "next/server";
import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";

export type Role = "USER" | "ADMIN";

const UNAUTHORIZED = { message: "Unauthorized" } as const;
const FORBIDDEN   = { message: "Forbidden" } as const;

type AuthFail = { ok: false; status: 401 | 403; body: typeof UNAUTHORIZED | typeof FORBIDDEN };
type UserPass = { ok: true; session: Session };

export function hasValidApiKey(req: NextRequest): boolean {
  const header =
    req.headers.get("x-api-key") ??
    req.headers.get("authorization")?.replace(/^ApiKey\s+/i, "");
  if (!header) return false;

  const list = (process.env.API_KEYS ?? "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);

  return list.length > 0 && list.includes(header);
}

export async function requireUser(req: NextRequest): Promise<AuthFail | UserPass> {
  if (!hasValidApiKey(req)) {
    return { ok: false, status: 401, body: UNAUTHORIZED };
  }
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { ok: false, status: 401, body: UNAUTHORIZED };
  }
  return { ok: true, session };
}

export async function requireAdmin(req: NextRequest): Promise<AuthFail | UserPass> {
  const base = await requireUser(req);
  if (!base.ok) return base;

  if (base.session.user.role !== "ADMIN") {
    return { ok: false, status: 403, body: FORBIDDEN };
  }
  return base;
}