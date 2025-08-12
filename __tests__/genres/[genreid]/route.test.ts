import { NextRequest } from "next/server";

jest.mock("@/lib/security", () => ({
  requireUser: jest.fn(),
  requireAdmin: jest.fn(),
}));
jest.mock("@/app/services/genre.service", () => ({
  get: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

import { requireUser, requireAdmin } from "@/lib/security";
import * as service from "@/app/services/genre.service";
import { GET, PUT, DELETE } from "@/app/api/genres/[genreid]/route";

const ctx = <T extends Record<string, string>>(p: T) => ({ params: Promise.resolve(p) });

const asJson = async (res: Response) => ({ status: res.status, body: await res.json().catch(() => null) });

describe("API /api/genres/[genreid]", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("GET", () => {
    it("200: geeft genre terug voor ingelogde user", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.get as jest.Mock).mockResolvedValue({ _id: "g1", name: "Fantasy", description: "Magic" });

      const req = new NextRequest("http://test.local/api/genres/g1");
      const res = await GET(req as any, ctx({ genreid: "g1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(200);
      expect(body).toEqual({ _id: "g1", name: "Fantasy", description: "Magic" });
      expect(service.get).toHaveBeenCalledWith("g1");
    });

    it("404: NOT_FOUND map", async () => {
      (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
      (service.get as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new NextRequest("http://test.local/api/genres/gx");
      const res = await GET(req as any, ctx({ genreid: "gx" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Genre niet gevonden" });
    });
  });

  describe("PUT", () => {
    it("400: validatiefout (lege naam)", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });

      const req = new Request("http://test.local/api/genres/g1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "" }),
      }) as any;

      const res = await PUT(req, ctx({ genreid: "g1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(400);
      expect(body.message).toBe("Validatiefout");
      expect(service.update).not.toHaveBeenCalled();
    });

    it("204: update OK", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
      (service.update as jest.Mock).mockResolvedValue(undefined);

      const req = new Request("http://test.local/api/genres/g1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description: "Updated" }),
      }) as any;

      const res = await PUT(req, ctx({ genreid: "g1" }) as any);
      expect(res.status).toBe(204);
      expect(service.update).toHaveBeenCalledWith("g1", { description: "Updated" });
    });

    it("409: DUPLICATE", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("DUPLICATE"));

      const req = new Request("http://test.local/api/genres/g1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Fantasy" }),
      }) as any;

      const res = await PUT(req, ctx({ genreid: "g1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(409);
      expect(body).toEqual({ message: "Genre met die naam bestaat al" });
    });

    it("404: NOT_FOUND", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
      (service.update as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new Request("http://test.local/api/genres/g1", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description: "X" }),
      }) as any;

      const res = await PUT(req, ctx({ genreid: "g1" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Genre niet gevonden" });
    });
  });

  describe("DELETE", () => {
    it("204: verwijderd", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockResolvedValue(undefined);

      const req = new NextRequest("http://test.local/api/genres/g1", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ genreid: "g1" }) as any);

      expect(res.status).toBe(204);
      expect(service.remove).toHaveBeenCalledWith("g1");
    });

    it("404: NOT_FOUND", async () => {
      (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
      (service.remove as jest.Mock).mockRejectedValue(new Error("NOT_FOUND"));

      const req = new NextRequest("http://test.local/api/genres/gx", { method: "DELETE" } as any);
      const res = await DELETE(req as any, ctx({ genreid: "gx" }) as any);
      const { status, body } = await asJson(res);

      expect(status).toBe(404);
      expect(body).toEqual({ message: "Genre niet gevonden" });
    });
  });
});

describe("extra branches for /api/genres/[genreid]", () => {
  const ctx = <T extends Record<string, string>>(p: T) => ({ params: Promise.resolve(p) });

  beforeEach(() => jest.clearAllMocks());

  it("GET → 401 wanneer requireUser faalt", async () => {
    (requireUser as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

    const req = new NextRequest("http://test.local/api/genres/g1");
    const res = await GET(req as any, ctx({ genreid: "g1" }) as any);
    expect(res.status).toBe(401);
    expect((service.get as jest.Mock)).not.toHaveBeenCalled();
  });

  it("GET → 500 bij onbekende fout", async () => {
    (requireUser as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "u1", role: "USER" } } });
    (service.get as jest.Mock).mockRejectedValue(new Error("BOOM"));

    const req = new NextRequest("http://test.local/api/genres/g1");
    const res = await GET(req as any, ctx({ genreid: "g1" }) as any);
    expect(res.status).toBe(500);
  });

  it("PUT → 401 wanneer requireAdmin unauthorized", async () => {
    (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

    const req = new Request("http://test.local/api/genres/g1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ description: "x" }),
    }) as any;

    const res = await PUT(req, ctx({ genreid: "g1" }) as any);
    expect(res.status).toBe(401);
    expect((service.update as jest.Mock)).not.toHaveBeenCalled();
  });

  it("PUT → 403 wanneer requireAdmin forbidden", async () => {
    (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 403, body: { message: "Forbidden" } });

    const req = new Request("http://test.local/api/genres/g1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ description: "x" }),
    }) as any;

    const res = await PUT(req, ctx({ genreid: "g1" }) as any);
    expect(res.status).toBe(403);
    expect((service.update as jest.Mock)).not.toHaveBeenCalled();
  });

  it("PUT → 500 bij onbekende fout", async () => {
    (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
    (service.update as jest.Mock).mockRejectedValue(new Error("WAT"));

    const req = new Request("http://test.local/api/genres/g1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ description: "x" }),
    }) as any;

    const res = await PUT(req, ctx({ genreid: "g1" }) as any);
    expect(res.status).toBe(500);
  });

  it("DELETE → 401 wanneer requireAdmin unauthorized", async () => {
    (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 401, body: { message: "Unauthorized" } });

    const req = new NextRequest("http://test.local/api/genres/g1", { method: "DELETE" } as any);
    const res = await DELETE(req as any, ctx({ genreid: "g1" }) as any);

    expect(res.status).toBe(401);
    expect((service.remove as jest.Mock)).not.toHaveBeenCalled();
  });

  it("DELETE → 403 wanneer requireAdmin forbidden", async () => {
    (requireAdmin as jest.Mock).mockResolvedValue({ ok: false, status: 403, body: { message: "Forbidden" } });

    const req = new NextRequest("http://test.local/api/genres/g1", { method: "DELETE" } as any);
    const res = await DELETE(req as any, ctx({ genreid: "g1" }) as any);

    expect(res.status).toBe(403);
    expect((service.remove as jest.Mock)).not.toHaveBeenCalled();
  });

  it("DELETE → 500 bij onbekende fout", async () => {
    (requireAdmin as jest.Mock).mockResolvedValue({ ok: true, session: { user: { id: "a1", role: "ADMIN" } } });
    (service.remove as jest.Mock).mockRejectedValue(new Error("BOEM"));

    const req = new NextRequest("http://test.local/api/genres/g1", { method: "DELETE" } as any);
    const res = await DELETE(req as any, ctx({ genreid: "g1" }) as any);
    expect(res.status).toBe(500);
  });
});