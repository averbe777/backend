import { NextRequest } from "next/server";

jest.mock("@/lib/security", () => ({
  requireUser: jest.fn(),
  requireAdmin: jest.fn(),
}));
jest.mock("@/app/services/book.service", () => ({
  list: jest.fn(),
  create: jest.fn(),
}));

import { requireUser, requireAdmin } from "@/lib/security";
import * as service from "@/app/services/book.service";
import { GET, POST } from "@/app/api/books/route";

const asJson = async (res: Response) => ({ status: res.status, body: await res.json() });

const validAuthorId = "66aabbccddeeff0011223344";
const validGenreId  = "66aabbccddeeff0011223345";
const validIsbn13   = "9780306406157";

describe("API /api/books", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("GET /api/books", () => {
    it("200: lijst met boeken (ingelogde user)", async () => {
      (requireUser as jest.Mock).mockResolvedValue({
        ok: true, session: { user: { id: "u1", role: "USER" } }
      });
      (service.list as jest.Mock).mockResolvedValue([
        { _id: "b1", title: "Dune", author: validAuthorId, genres: [validGenreId], isbn: validIsbn13 },
      ]);

      const req = new NextRequest("http://test.local/api/books");
      const res = await GET(req as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(200);
      expect(body).toEqual([
        { _id: "b1", title: "Dune", author: validAuthorId, genres: [validGenreId], isbn: validIsbn13 },
      ]);
      expect(service.list).toHaveBeenCalledTimes(1);
    });

    it("401: guard faalt", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new NextRequest("http://test.local/api/books");
      const res = await GET(req as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(401);
      expect(body).toEqual({ message: "Unauthorized" });
      expect(service.list).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/books", () => {
    it("400: validatiefout (bv. lege title)", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({
        ok: true, session: { user: { id: "adm", role: "ADMIN" } }
      });

      const req = new Request("http://test.local/api/books", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "" }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);
      expect(status).toBe(400);
      expect(body.message).toBe("Validatiefout");
      expect(service.create).not.toHaveBeenCalled();
    });

    it("201: boek aangemaakt", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({
        ok: true, session: { user: { id: "adm", role: "ADMIN" } }
      });
      (service.create as jest.Mock).mockResolvedValue({ _id: "b2", title: "New Book" });

      const req = new Request("http://test.local/api/books", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "New Book",
          author: validAuthorId,
          genres: [validGenreId],
          isbn: validIsbn13,
        }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);
      expect(status).toBe(201);
      expect(body).toEqual({ _id: "b2", title: "New Book" });
      expect(service.create).toHaveBeenCalledWith({
        title: "New Book",
        author: validAuthorId,
        genres: [validGenreId],
        isbn: validIsbn13,
      });
    });

    it("409: ISBN_DUPLICATE", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({
        ok: true, session: { user: { id: "adm", role: "ADMIN" } }
      });
      (service.create as jest.Mock).mockRejectedValue(new Error("ISBN_DUPLICATE"));

      const req = new Request("http://test.local/api/books", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "X",
          author: validAuthorId,
          genres: [validGenreId],
          isbn: validIsbn13,
        }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);
      expect(status).toBe(409);
      expect(body).toEqual({ message: "ISBN bestaat al" });
    });

    it("400: AUTHOR_NOT_FOUND (schema OK, service faalt)", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({
        ok: true, session: { user: { id: "adm", role: "ADMIN" } }
      });
      (service.create as jest.Mock).mockRejectedValue(new Error("AUTHOR_NOT_FOUND"));

      const req = new Request("http://test.local/api/books", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "X",
          author: "66aabbccddeeff0011223399",
          genres: [validGenreId],
          isbn: validIsbn13,
        }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);
      expect(status).toBe(400);
      expect(body).toEqual({ message: "Auteur niet gevonden" });
    });

    it("400: GENRES_NOT_FOUND (schema OK, service faalt)", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({
        ok: true, session: { user: { id: "adm", role: "ADMIN" } }
      });
      (service.create as jest.Mock).mockRejectedValue(new Error("GENRES_NOT_FOUND"));

      const req = new Request("http://test.local/api/books", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "X",
          author: validAuthorId,
          genres: ["66aabbccddeeff0011223398"],
          isbn: validIsbn13,
        }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);
      expect(status).toBe(400);
      expect(body).toEqual({ message: "Een of meer genres bestaan niet" });
    });

    it("500: onbekende fout", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({
        ok: true, session: { user: { id: "adm", role: "ADMIN" } }
      });
      (service.create as jest.Mock).mockRejectedValue(new Error("BOOM"));

      const req = new Request("http://test.local/api/books", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "X",
          author: validAuthorId,
          genres: [validGenreId],
          isbn: validIsbn13,
        }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);
      expect(status).toBe(500);
      expect(body).toEqual({ message: "Onbekende fout" });
    });

    it("401: admin guard faalt", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new Request("http://test.local/api/books", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "X",
          author: validAuthorId,
          genres: [validGenreId],
          isbn: validIsbn13,
        }),
      }) as any;

      const res = await POST(req);
      const { status, body } = await asJson(res);
      expect(status).toBe(401);
      expect(body).toEqual({ message: "Unauthorized" });
      expect(service.create).not.toHaveBeenCalled();
    });
  });
});