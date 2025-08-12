import { ObjectId } from "mongodb";

const mockCollection = {
  findOne: jest.fn(),
  insertOne: jest.fn(),
};
const mockDb = { collection: jest.fn(() => mockCollection) };
const mockClient = { db: jest.fn(() => mockDb) };

jest.mock("@/lib/mongodb", () => ({
  __esModule: true,
  get connectMongoDB() {
    return Promise.resolve(mockClient);
  },
}));

const mockHash = jest.fn();
jest.mock("bcrypt", () => {
  return {
    __esModule: true,
    default: {
      hash: (...args: any[]) => mockHash(...args),
    },
    hash: (...args: any[]) => mockHash(...args),
  };
});

import { POST } from "@/app/api/auth/register/route";

const asJson = async (res: Response) => ({ status: res.status, body: await res.json().catch(() => null) });

describe("POST /api/auth/register", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.collection.mockReturnValue(mockCollection);
  });

  it("400: validatiefout", async () => {
    const req = new Request("http://test.local/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "", email: "", password: "" }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(400);
    expect(body?.message).toBe("Validatiefout");
    expect(mockCollection.findOne).not.toHaveBeenCalled();
  });

  it("409: e-mail bestaat al", async () => {
    mockCollection.findOne
      .mockResolvedValueOnce({ _id: new ObjectId(), email: "admin@example.com" })
      .mockResolvedValueOnce(null);

    const req = new Request("http://test.local/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "newuser",
        email: "admin@example.com",
        password: "User123!",
        firstName: "New",
        lastName: "User",
      }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(409);
    expect(body).toEqual({ message: "E-mail is al in gebruik" });
    expect(mockCollection.insertOne).not.toHaveBeenCalled();
  });

  it("409: gebruikersnaam bestaat al", async () => {
    mockCollection.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ _id: new ObjectId(), username: "taken" });

    const req = new Request("http://test.local/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "taken",
        email: "user2@example.com",
        password: "User123!",
      }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);
    expect(status).toBe(409);
    expect(body).toEqual({ message: "Gebruikersnaam is al in gebruik" });
    expect(mockCollection.insertOne).not.toHaveBeenCalled();
  });

  it("201: gebruiker aangemaakt (zonder first/last)", async () => {
    mockCollection.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    const insertedId = new ObjectId();
    mockCollection.insertOne.mockResolvedValueOnce({ acknowledged: true, insertedId });
    mockHash.mockResolvedValueOnce("hashed_pw");

    const req = new Request("http://test.local/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "newuser",
        email: "user3@example.com",
        password: "User123!",
      }),
    }) as any;

    const res = await POST(req);
    const { status, body } = await asJson(res);

    expect(status).toBe(201);
    expect(body).toEqual({
      _id: insertedId.toString(),
      username: "newuser",
      email: "user3@example.com",
      firstName: null,
      lastName: null,
      role: "USER",
    });

    const insertedDoc = mockCollection.insertOne.mock.calls[0][0];
    expect(insertedDoc.username).toBe("newuser");
    expect(insertedDoc.email).toBe("user3@example.com");
    expect(insertedDoc.passwordHash).toBe("hashed_pw");
    expect(insertedDoc.role).toBe("USER");
    expect(insertedDoc.isActive).toBe(true);
    expect(insertedDoc.createdAt).toBeInstanceOf(Date);
    expect(insertedDoc.updatedAt).toBeInstanceOf(Date);
  });
});