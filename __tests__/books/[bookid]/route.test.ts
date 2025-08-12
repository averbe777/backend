import { NextRequest } from "next/server";

jest.mock("@/lib/security", () => ({
  requireUser: jest.fn(),
  requireAdmin: jest.fn(),
}));
jest.mock("@/app/services/book.service", () => ({
  get: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

import { requireUser, requireAdmin } from "@/lib/security";
import * as service from "@/app/services/book.service";
import { GET, PUT, DELETE } from "@/app/api/books/[bookid]/route";

const ctx = <T extends Record<string, string>>(p: T) => ({ params: Promise.resolve(p) });
const asJson = async (res: Response) => ({ status: res.status, body: await res.json().catch(() => null) });

const validIsbn13     = "9780306406157";
const anotherAuthorId = "66aabbccddeeff0011223347";
const anotherGenreId  = "66aabbccddeeff0011223346";

describe("API /api/books/[bookid]", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("GET", () => {
    it("200: boek gevonden", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.get as jest.Mock).mockResolvedValue({ _id: "b1", title: "Dune" });

      const req = new NextRequest("http://test.local/api/books/b1");
      const res = await GET(req as any, ctx({ bookid: "b1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(200);
      expect(body).toEqual({ _id: "b1", title: "Dune" });
      expect(service.get).toHaveBeenCalledWith("b1");
    });

    it("404: NOT_FOUND", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.get as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new NextRequest("http://test.local/api/books/bx");
      const res = await GET(req as any, ctx({ bookid: "bx" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Boek niet gevonden" });
    });

    it("401: guard faalt", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new NextRequest("http://test.local/api/books/b1");
      const res = await GET(req as any, ctx({ bookid: "b1" }) as any);

      expect(res.status).toBe(401);
      expect(service.get).not.toHaveBeenCalled();
    });

    it("500: onbekende fout", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.get as jest.Mock).mockRejectedValue(new Error("BOOM"));

      const req = new NextRequest("http://test.local/api/books/b1");
      const res = await GET(req as any, ctx({ bookid: "b1" }) as any);
      expect(res.status).toBe(500);
    });
  });

  describe("PUT", () => {
    it("400: validatiefout (bv. lege title)", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });

      const req = new Request("http://test.local/api/books/b1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "" }),
      }) as any;

      const res = await PUT(req, ctx({ bookid: "b1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body?.message).toBe("Validatiefout");
      expect(service.update).not.toHaveBeenCalled();
    });

    it("204: update OK", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockResolvedValue(undefined);

      const req = new Request("http://test.local/api/books/b1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pages: 500 }),
      }) as any;

      const res = await PUT(req, ctx({ bookid: "b1" }) as any);
      expect(res.status).toBe(204);
      expect(service.update).toHaveBeenCalledWith("b1", { pages: 500 });
    });

    it("409: ISBN_DUPLICATE", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("ISBN_DUPLICATE"));

      const req = new Request("http://test.local/api/books/b1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ isbn: validIsbn13 }),
      }) as any;

      const res = await PUT(req, ctx({ bookid: "b1" }) as any);
      const { status, body } = await asJson(res);
      expect(status).toBe(409);
      expect(body).toEqual({ message: "ISBN bestaat al" });
    });

    it("400: AUTHOR_NOT_FOUND", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("AUTHOR_NOT_FOUND"));

      const req = new Request("http://test.local/api/books/b1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ author: anotherAuthorId }),
      }) as any;

      const res = await PUT(req, ctx({ bookid: "b1" }) as any);
      const { status, body } = await asJson(res);
      expect(status).toBe(400);
      expect(body).toEqual({ message: "Auteur niet gevonden" });
    });

    it("400: GENRES_NOT_FOUND", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("GENRES_NOT_FOUND"));

      const req = new Request("http://test.local/api/books/b1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ genres: [anotherGenreId] }),
      }) as any;

      const res = await PUT(req, ctx({ bookid: "b1" }) as any);
      const { status, body } = await asJson(res);
      expect(status).toBe(400);
      expect(body).toEqual({ message: "Een of meer genres bestaan niet" });
    });

    it("401/403: admin guard blokkeert", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 403, body: { message: "Forbidden" } });

      const req = new Request("http://test.local/api/books/b1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pages: 1 }),
      }) as any;

      const res = await PUT(req, ctx({ bookid: "b1" }) as any);
      expect([401, 403]).toContain(res.status);
      expect(service.update).not.toHaveBeenCalled();
    });

    it("500: onbekende fout", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("BOOM"));

      const req = new Request("http://test.local/api/books/b1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "x" }),
      }) as any;

      const res = await PUT(req, ctx({ bookid: "b1" }) as any);
      expect(res.status).toBe(500);
    });
  });

  describe("DELETE", () => {
    it("204: verwijderd", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockResolvedValue(undefined);

      const req = new NextRequest("http://test.local/api/books/b1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookid: "b1" }) as any);

      expect(res.status).toBe(204);
      expect(service.remove).toHaveBeenCalledWith("b1");
    });

    it("404: NOT_FOUND", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new NextRequest("http://test.local/api/books/bx", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookid: "bx" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Boek niet gevonden" });
    });

    it("401/403: admin guard blokkeert", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new NextRequest("http://test.local/api/books/b1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookid: "b1" }) as any);

      expect([401, 403]).toContain(res.status);
      expect(service.remove).not.toHaveBeenCalled();
    });

    it("500: onbekende fout", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockRejectedValue(new Error("BOEM"));

      const req = new NextRequest("http://test.local/api/books/b1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookid: "b1" }) as any);
      expect(res.status).toBe(500);
    });
  });
});