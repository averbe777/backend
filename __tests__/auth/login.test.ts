import { ObjectId } from "mongodb";

const mockCollection = { findOne: jest.fn() };
const mockDb = { collection: jest.fn(() => mockCollection) };
const mockClient = { db: jest.fn(() => mockDb) };

jest.mock("@/lib/mongodb", () => ({
  __esModule: true,
  get connectMongoDB() {
    return Promise.resolve(mockClient);
  },
}));

const mockCompare = jest.fn();
jest.mock("bcrypt", () => {
  return {
    __esModule: true,
    default: {
      compare: (...args: any[]) => mockCompare(...args),
    },
    compare: (...args: any[]) => mockCompare(...args),
  };
});

import { POST } from "@/app/api/auth/login/route";

const asJson = async (res: Response) => ({ status: res.status, body: await res.json().catch(() => null) });

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.collection.mockReturnValue(mockCollection);
  });

  it("400: validatiefout", async () => {
    const req = new Request("http://test.local/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "", password: "" }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(400);
    expect(body?.message).toBe("Validatiefout");
    expect(mockCollection.findOne).not.toHaveBeenCalled();
  });

  it("401: user niet gevonden (email)", async () => {
    mockCollection.findOne.mockResolvedValueOnce(null);

    const req = new Request("http://test.local/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "user@example.com", password: "User123!" }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(401);
    expect(body).toEqual({ message: "Ongeldige login" });
  });

  it("403: account gedeactiveerd", async () => {
    mockCollection.findOne.mockResolvedValueOnce({
      _id: new ObjectId(),
      username: "user",
      email: "user@example.com",
      passwordHash: "hash",
      isActive: false,
      role: "USER",
    });

    const req = new Request("http://test.local/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "user@example.com", password: "User123!" }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(403);
    expect(body).toEqual({ message: "Account is gedeactiveerd" });
  });

  it("401: wrong password", async () => {
    mockCollection.findOne.mockResolvedValueOnce({
      _id: new ObjectId(),
      username: "user",
      email: "user@example.com",
      passwordHash: "hash",
      isActive: true,
      role: "USER",
    });
    mockCompare.mockResolvedValueOnce(false);

    const req = new Request("http://test.local/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "user@example.com", password: "Wrong123!" }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(401);
    expect(body).toEqual({ message: "Ongeldige login" });
  });

  it("200: ok met email", async () => {
    const id = new ObjectId();
    mockCollection.findOne.mockResolvedValueOnce({
      _id: id,
      username: "user",
      email: "user@example.com",
      passwordHash: "hash",
      firstName: "User",
      lastName: "Test",
      isActive: true,
      role: "USER",
    });
    mockCompare.mockResolvedValueOnce(true);

    const req = new Request("http://test.local/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "user@example.com", password: "User123!" }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(200);
    expect(body).toEqual({
      user: {
        _id: id.toString(),
        username: "user",
        email: "user@example.com",
        firstName: "User",
        lastName: "Test",
        role: "USER",
      },
      note: "Gebruik signIn('credentials') voor echte login & sessie-cookies via NextAuth.",
    });
  });

  it("200: ok met username (de andere tak van identifier.includes('@'))", async () => {
    const id = new ObjectId();
    mockCollection.findOne.mockResolvedValueOnce({
      _id: id,
      username: "useronly",
      email: "useronly@example.com",
      passwordHash: "hash",
      firstName: null,
      lastName: null,
      isActive: true,
      role: "USER",
    });
    mockCompare.mockResolvedValueOnce(true);

    const req = new Request("http://test.local/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "useronly", password: "User123!" }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(200);
    expect(body.user.username).toBe("useronly");
    expect(mockCollection.findOne).toHaveBeenCalled();
  });
});