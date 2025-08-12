import { NextRequest } from "next/server";

jest.mock("@/lib/security", () => ({
  requireUser: jest.fn(),
  requireAdmin: jest.fn(),
}));
jest.mock("@/app/services/author.service", () => ({
  get: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

import { requireUser, requireAdmin } from "@/lib/security";
import * as service from "@/app/services/author.service";
import { GET, PUT, DELETE } from "@/app/api/authors/[authorid]/route";

const ctx = <T extends Record<string, string>>(p: T) => ({ params: Promise.resolve(p) });
const asJson = async (res: Response) => ({ status: res.status, body: await res.json().catch(() => null) });

describe("API /api/authors/[authorId]", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("GET", () => {
    it("200: retourneert auteur", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.get as jest.Mock).mockResolvedValue({ _id: "a1", name: "Author One" });

      const req = new NextRequest("http://test.local/api/authors/a1");
      const res = await GET(req as any, ctx({ authorId: "a1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(200);
      expect(body).toEqual({ _id: "a1", name: "Author One" });
      expect(service.get).toHaveBeenCalledWith("a1");
    });

    it("404: NOT_FOUND", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.get as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new NextRequest("http://test.local/api/authors/ax");
      const res = await GET(req as any, ctx({ authorId: "ax" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Auteur niet gevonden" });
    });

    it("401: guard faalt", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new NextRequest("http://test.local/api/authors/a1");
      const res = await GET(req as any, ctx({ authorId: "a1" }) as any);

      expect(res.status).toBe(401);
      expect((service.get as jest.Mock)).not.toHaveBeenCalled();
    });

    it("500: onbekende fout", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.get as jest.Mock).mockRejectedValue(new Error("BOOM"));

      const req = new NextRequest("http://test.local/api/authors/a1");
      const res = await GET(req as any, ctx({ authorId: "a1" }) as any);

      expect(res.status).toBe(500);
    });
  });

  describe("PUT", () => {
    it("400: validatiefout", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });

      const req = new Request("http://test.local/api/authors/a1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "" }),
      }) as any;

      const res = await PUT(req, ctx({ authorId: "a1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body?.message).toBe("Validatiefout");
      expect(service.update).not.toHaveBeenCalled();
    });

    it("204: update OK", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockResolvedValue(undefined);

      const req = new Request("http://test.local/api/authors/a1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bio: "Updated" }),
      }) as any;

      const res = await PUT(req, ctx({ authorId: "a1" }) as any);

      expect(res.status).toBe(204);
      expect(service.update).toHaveBeenCalledWith("a1", { bio: "Updated" });
    });

    it("409: DUPLICATE", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("DUPLICATE"));

      const req = new Request("http://test.local/api/authors/a1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Existing" }),
      }) as any;

      const res = await PUT(req, ctx({ authorId: "a1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(409);
      expect(body).toEqual({ message: "Auteur bestaat al" });
    });

    it("404: NOT_FOUND", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new Request("http://test.local/api/authors/a1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bio: "X" }),
      }) as any;

      const res = await PUT(req, ctx({ authorId: "a1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Auteur niet gevonden" });
    });

    it("400: INVALID → lege naam in service", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("INVALID"));

      const req = new Request("http://test.local/api/authors/a1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "   " }),
      }) as any;

      const res = await PUT(req, ctx({ authorId: "a1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body).toEqual({ message: "Naam mag niet leeg zijn" });
    });

    it("401/403: guard blokkeert admin", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 403, body: { message: "Forbidden" } });

      const req = new Request("http://test.local/api/authors/a1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bio: "X" }),
      }) as any;

      const res = await PUT(req, ctx({ authorId: "a1" }) as any);
      const { status, body } = await asJson(res);

      expect([401, 403]).toContain(status);
      expect(body).toEqual({ message: expect.stringMatching(/Unauthorized|Forbidden/) });
      expect(service.update).not.toHaveBeenCalled();
    });

    it("500: onbekende fout", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("WAT"));

      const req = new Request("http://test.local/api/authors/a1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bio: "X" }),
      }) as any;

      const res = await PUT(req, ctx({ authorId: "a1" }) as any);
      expect(res.status).toBe(500);
    });
  });

  describe("DELETE", () => {
    it("204: verwijderd", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockResolvedValue(undefined);

      const req = new NextRequest("http://test.local/api/authors/a1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ authorId: "a1" }) as any);

      expect(res.status).toBe(204);
      expect(service.remove).toHaveBeenCalledWith("a1");
    });

    it("404: NOT_FOUND", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new NextRequest("http://test.local/api/authors/ax", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ authorId: "ax" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Auteur niet gevonden" });
    });

    it("401/403: guard blokkeert admin", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

      const req = new NextRequest("http://test.local/api/authors/a1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ authorId: "a1" }) as any);

      expect([401, 403]).toContain(res.status);
      expect(service.remove).not.toHaveBeenCalled();
    });

    it("500: onbekende fout", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "adm", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockRejectedValue(new Error("BOEM"));

      const req = new NextRequest("http://test.local/api/authors/a1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ authorId: "a1" }) as any);

      expect(res.status).toBe(500);
    });
  });
});
