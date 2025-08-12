import { NextRequest } from "next/server";

jest.mock("@/lib/security", () => ({
  requireUser: jest.fn(),
}));
jest.mock("@/app/services/review.service", () => ({
  getOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

import { requireUser } from "@/lib/security";
import * as service from "@/app/services/review.service";
import { GET, PUT, DELETE } from "@/app/api/books/[bookid]/reviews/[reviewid]/route";

const ctx = <T extends Record<string, string>>(p: T) => ({ params: Promise.resolve(p) });
const asJson = async (res: Response) => ({ status: res.status, body: await res.json().catch(() => null) });

describe("API /api/books/[bookId]/reviews/[reviewid]", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("GET", () => {
    it("200: één review", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.getOne as jest.Mock).mockResolvedValue({ _id: "r1", rating: 5 });

      const req = new NextRequest("http://test.local/api/books/b1/reviews/r1");
      const res = await GET(req as any, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(200);
      expect(body).toEqual({ _id: "r1", rating: 5 });
      expect(service.getOne).toHaveBeenCalledWith("66aabbccddeeff0011223345");
    });

    it("400: ongeldige ids", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });

      const req = new NextRequest("http://test.local/api/books/WRONG/reviews/WRONG");
      const res = await GET(req as any, ctx({ bookId: "WRONG", reviewid: "WRONG" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body).toEqual({ message: "Ongeldige id" });
      expect(service.getOne).not.toHaveBeenCalled();
    });

    it("404: NOT_FOUND", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.getOne as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new NextRequest("http://test.local/api/books/b1/reviews/rx");
      const res = await GET(req as any, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223349" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Review niet gevonden" });
    });

    it("401: guard faalt", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new NextRequest("http://test.local/api/books/b1/reviews/r1");
      const res = await GET(req as any, ctx({ bookId: "66aabb...", reviewid: "66aabb..." }) as any);

      expect(res.status).toBe(401);
      expect(service.getOne).not.toHaveBeenCalled();
    });

    it("500: onbekende fout", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.getOne as jest.Mock).mockRejectedValue(new Error("BOOM"));

      const req = new NextRequest("http://test.local/api/books/b1/reviews/r1");
      const res = await GET(req as any, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      expect(res.status).toBe(500);
    });
  });

  describe("PUT", () => {
    it("400: ongeldige ids", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });

      const req = new Request("http://test.local/api/books/WRONG/reviews/WRONG", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 4 }),
      }) as any;

      const res = await PUT(req, ctx({ bookId: "WRONG", reviewid: "WRONG" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body).toEqual({ message: "Ongeldige id" });
      expect(service.update).not.toHaveBeenCalled();
    });

    it("400: validatiefout (rating > 5)", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });

      const req = new Request("http://test.local/api/books/b1/reviews/r1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 6 }),
      }) as any;

      const res = await PUT(req, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body?.message).toBe("Validatiefout");
      expect(service.update).not.toHaveBeenCalled();
    });

    it("204: update OK (user)", async () => {
      (requireUser as jest.Mock).mockResolvedValue({
        ok: true,
        session: { user: { id: "u1", role: "USER" } },
      });
      (service.update as jest.Mock).mockResolvedValue(undefined);

      const req = new Request("http://test.local/api/books/b1/reviews/r1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ comment: "edit" }),
      }) as any;

      const res = await PUT(req, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      expect(res.status).toBe(204);
      expect(service.update).toHaveBeenCalledWith(
        "66aabbccddeeff0011223345",
        "u1",
        false,
        { comment: "edit" }
      );
    });

    it("403: FORBIDDEN uit service", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u2", role: "USER" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("FORBIDDEN"));

      const req = new Request("http://test.local/api/books/b1/reviews/r1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ comment: "edit" }),
      }) as any;

      const res = await PUT(req, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      const { status, body } = await asJson(res);
      expect(status).toBe(403);
      expect(body).toEqual({ message: "Je mag deze review niet aanpassen" });
    });

    it("404: NOT_FOUND", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new Request("http://test.local/api/books/b1/reviews/r1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ comment: "x" }),
      }) as any;

      const res = await PUT(req, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      const { status, body } = await asJson(res);
      expect(status).toBe(404);
      expect(body).toEqual({ message: "Review niet gevonden" });
    });

    it("500: onbekende fout", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("BOOM"));

      const req = new Request("http://test.local/api/books/b1/reviews/r1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 4 }),
      }) as any;

      const res = await PUT(req, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      expect(res.status).toBe(500);
    });
  });

  describe("DELETE", () => {
    it("400: ongeldige ids", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u", role: "USER" } } });

      const req = new NextRequest("http://test.local/api/books/WRONG/reviews/WRONG", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookId: "WRONG", reviewid: "WRONG" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body).toEqual({ message: "Ongeldige id" });
      expect(service.remove).not.toHaveBeenCalled();
    });

    it("204: verwijderd", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockResolvedValue(undefined);

      const req = new NextRequest("http://test.local/api/books/b1/reviews/r1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);

      expect(res.status).toBe(204);
      expect(service.remove).toHaveBeenCalledWith(
        "66aabbccddeeff0011223345",
        "adm",
        true
      );
    });

    it("403: FORBIDDEN", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u2", role: "USER" } } });
      (service.remove as jest.Mock).mockRejectedValue(new Error("FORBIDDEN"));

      const req = new NextRequest("http://test.local/api/books/b1/reviews/r1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(403);
      expect(body).toEqual({ message: "Je mag deze review niet verwijderen" });
    });

    it("404: NOT_FOUND", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new NextRequest("http://test.local/api/books/b1/reviews/r1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Review niet gevonden" });
    });

    it("500: onbekende fout", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockRejectedValue(new Error("BOEM"));

      const req = new NextRequest("http://test.local/api/books/b1/reviews/r1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ bookId: "66aabbccddeeff0011223344", reviewid: "66aabbccddeeff0011223345" }) as any);
      expect(res.status).toBe(500);
    });
  });
});