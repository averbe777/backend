import { NextRequest } from "next/server";

jest.mock("@/lib/security", () => ({
  requireUser: jest.fn(),
}));
jest.mock("@/app/services/review.service", () => ({
  listForBook: jest.fn(),
  create: jest.fn(),
}));

import { requireUser } from "@/lib/security";
import * as service from "@/app/services/review.service";
import { GET, POST } from "@/app/api/books/[bookid]/reviews/route";

const ctx = <T extends Record<string, string>>(p: T) => ({ params: Promise.resolve(p) });
const asJson = async (res: Response) => ({ status: res.status, body: await res.json().catch(() => null) });

describe("API /api/books/[bookid]/reviews", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("GET", () => {
    it("200: lijst met reviews", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.listForBook as jest.Mock).mockResolvedValue([
        { _id: "r1", rating: 5, comment: "Top" },
      ]);

      const req = new NextRequest("http://test.local/api/books/b1/reviews");
      const res = await GET(req as any, ctx({ bookid: "66aabbccddeeff0011223344" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(200);
      expect(body).toEqual([{ _id: "r1", rating: 5, comment: "Top" }]);
      expect(service.listForBook).toHaveBeenCalledWith("66aabbccddeeff0011223344");
    });

    it("400: ongeldige bookId", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });

      const req = new NextRequest("http://test.local/api/books/WRONG/reviews");
      const res = await GET(req as any, ctx({ bookid: "WRONG" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body).toEqual({ message: "Ongeldig bookId" });
      expect(service.listForBook).not.toHaveBeenCalled();
    });

    it("401: guard faalt", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new NextRequest("http://test.local/api/books/b1/reviews");
      const res = await GET(req as any, ctx({ bookid: "66aabbccddeeff0011223344" }) as any);

      expect(res.status).toBe(401);
      expect(service.listForBook).not.toHaveBeenCalled();
    });
  });

  describe("POST", () => {
    it("400: validatiefout in body", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });

      const req = new Request("http://test.local/api/books/b1/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 6 }),
      }) as any;

      const res = await POST(req, ctx({ bookid: "66aabbccddeeff0011223344" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body?.message).toBe("Validatiefout");
      expect(service.create).not.toHaveBeenCalled();
    });

    it("400: ongeldige bookId", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });

      const req = new Request("http://test.local/api/books/WRONG/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 5 }),
      }) as any;

      const res = await POST(req, ctx({ bookid: "WRONG" }) as any);
      const { status, body } = await asJson(res);
      expect(status).toBe(400);
      expect(body).toEqual({ message: "Ongeldig bookId" });
      expect(service.create).not.toHaveBeenCalled();
    });

    it("201: review aangemaakt", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.create as jest.Mock).mockResolvedValue({ _id: "r2", rating: 4 });

      const req = new Request("http://test.local/api/books/b1/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 4, comment: "Nice" }),
      }) as any;

      const res = await POST(req, ctx({ bookid: "66aabbccddeeff0011223344" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(201);
      expect(body).toEqual({ _id: "r2", rating: 4 });
      expect(service.create).toHaveBeenCalledWith(
        "66aabbccddeeff0011223344",
        "u1",
        { rating: 4, comment: "Nice" }
      );
    });

    it("404: BOOK_NOT_FOUND", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.create as jest.Mock).mockRejectedValue(new Error("BOOK_NOT_FOUND"));

      const req = new Request("http://test.local/api/books/b1/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 5 }),
      }) as any;

      const res = await POST(req, ctx({ bookid: "66aabbccddeeff0011223344" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Boek niet gevonden" });
    });

    it("409: DUPLICATE", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.create as jest.Mock).mockRejectedValue(new Error("DUPLICATE"));

      const req = new Request("http://test.local/api/books/b1/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 5 }),
      }) as any;

      const res = await POST(req, ctx({ bookid: "66aabbccddeeff0011223344" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(409);
      expect(body).toEqual({ message: "Je hebt dit boek al beoordeeld" });
    });

    it("500: onbekende fout", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.create as jest.Mock).mockRejectedValue(new Error("BOOM"));

      const req = new Request("http://test.local/api/books/b1/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 5 }),
      }) as any;

      const res = await POST(req, ctx({ bookid: "66aabbccddeeff0011223344" }) as any);
      expect(res.status).toBe(500);
    });

    it("401: guard faalt", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new Request("http://test.local/api/books/b1/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 5 }),
      }) as any;

      const res = await POST(req, ctx({ bookid: "66aabbccddeeff0011223344" }) as any);
      expect(res.status).toBe(401);
      expect(service.create).not.toHaveBeenCalled();
    });
  });
});
