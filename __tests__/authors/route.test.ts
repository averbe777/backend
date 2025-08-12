import { NextRequest } from "next/server";

jest.mock("@/lib/security", () => ({
  requireUser: jest.fn(),
  requireAdmin: jest.fn(),
}));
jest.mock("@/app/services/author.service", () => ({
  list: jest.fn(),
  create: jest.fn(),
}));

import { requireUser, requireAdmin } from "@/lib/security";
import * as service from "@/app/services/author.service";
import { GET, POST } from "@/app/api/authors/route";

const asJson = async (res: Response) => ({ status: res.status, body: await res.json() });

describe("API /api/authors", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("GET /api/authors", () => {
    it("200: geeft lijst terug voor ingelogde user", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.list as jest.Mock).mockResolvedValue([
        { _id: "a1", name: "J. K. Rowling", bio: "…" },
      ]);

      const req = new NextRequest("http://test.local/api/authors");
      const res = await GET(req as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(200);
      expect(body).toEqual([{ _id: "a1", name: "J. K. Rowling", bio: "…" }]);
      expect(service.list).toHaveBeenCalledTimes(1);
    });

    it("401: wanneer guard faalt", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new NextRequest("http://test.local/api/authors");
      const res = await GET(req as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(401);
      expect(body).toEqual({ message: "Unauthorized" });
      expect(service.list).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/authors", () => {
    it("400: validatiefout", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });

      const req = new Request("http://test.local/api/authors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "" }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body.message).toBe("Validatiefout");
      expect(service.create).not.toHaveBeenCalled();
    });

    it("201: auteur aangemaakt", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
      (service.create as jest.Mock).mockResolvedValue({ _id: "a2", name: "Agatha Christie" });

      const req = new Request("http://test.local/api/authors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Agatha Christie" }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);

      expect(status).toBe(201);
      expect(body).toEqual({ _id: "a2", name: "Agatha Christie" });
      expect(service.create).toHaveBeenCalledWith({ name: "Agatha Christie" });
    });

    it("409: DUPLICATE → conflict", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
      (service.create as jest.Mock).mockRejectedValue(new Error("DUPLICATE"));

      const req = new Request("http://test.local/api/authors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Agatha Christie" }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);

      expect(status).toBe(409);
      expect(body).toEqual({ message: "Auteur bestaat al" });
    });

    it("500: onbekende fout", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
      (service.create as jest.Mock).mockRejectedValue(new Error("BOOM"));

      const req = new Request("http://test.local/api/authors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "X" }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);

      expect(status).toBe(500);
      expect(body).toEqual({ message: "Onbekende fout" });
    });

    it("401: guard blokkeert admin", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new Request("http://test.local/api/authors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "X" }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);

      expect(status).toBe(401);
      expect(body).toEqual({ message: "Unauthorized" });
      expect(service.create).not.toHaveBeenCalled();
    });
  });
});
