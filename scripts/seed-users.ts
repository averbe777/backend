import "dotenv/config";
import { MongoClient } from "mongodb";
import bcrypt from "bcrypt";

const uri = process.env.DATABASE_URL!;
const client = new MongoClient(uri, { appName: "School Project" });

function req(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

async function upsertUser(
  email: string,
  username: string,
  password: string,
  role: "ADMIN" | "USER",
  firstName?: string,
  lastName?: string
) {
  const db = client.db();
  const now = new Date();
  const passwordHash = await bcrypt.hash(password, 10);

  const res = await db.collection("users").updateOne(
    { email: { $regex: `^${email}$`, $options: "i" } },
    {
      $setOnInsert: {
        createdAt: now,
      },
      $set: {
        username,
        email,
        firstName: firstName ?? null,
        lastName: lastName ?? null,
        role,
        passwordHash,
        isActive: true,
        updatedAt: now,
      },
    },
    { upsert: true, collation: { locale: "en", strength: 2 } }
  );

  const id =
    res.upsertedId?.toString() ??
    (await db.collection("users").findOne({ email }, { projection: { _id: 1 } }))!._id.toString();

  return id;
}

async function run() {
  await client.connect();

  await client
    .db()
    .collection("users")
    .createIndex({ email: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
  await client
    .db()
    .collection("users")
    .createIndex({ username: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

  const adminId = await upsertUser(
    req("ADMIN_EMAIL"),
    req("ADMIN_USERNAME"),
    req("ADMIN_PASSWORD"),
    "ADMIN",
    "Admin",
    "User"
  );

  const userId = await upsertUser(
    req("USER_EMAIL"),
    req("USER_USERNAME"),
    req("USER_PASSWORD"),
    "USER",
    "Regular",
    "User"
  );

  console.log("Seeded users:", { adminId, userId });
  await client.close();
}

run().catch(err => {
  console.error("Seed users failed:", err);
  process.exit(1);
});