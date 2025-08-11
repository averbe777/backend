import "dotenv/config";
import { MongoClient } from "mongodb";

const uri = process.env.DATABASE_URL;
if (!uri) throw new Error("Missing env: DATABASE_URL");

const client = new MongoClient(uri, { appName: "School Project" });

async function run() {
  await client.connect();
  const db = client.db();

  await db.collection("authors").createIndex(
    { name: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } }
  );

  await db.collection("authors").deleteMany({});

  const now = new Date();
  await db.collection("authors").insertMany([
    {
      name: "J. R. R. Tolkien",
      bio: "Author of The Lord of the Rings and The Hobbit.",
      dateOfBirth: new Date("1892-01-03"),
      website: "https://www.tolkien.co.uk",
      createdAt: now,
      updatedAt: now,
    },
    {
      name: "Isaac Asimov",
      bio: "Science fiction author and professor of biochemistry.",
      dateOfBirth: new Date("1920-01-02"),
      website: "https://asimov.fandom.com",
      createdAt: now,
      updatedAt: now,
    },
    {
      name: "Ursula K. Le Guin",
      bio: "Known for Hainish Cycle and Earthsea.",
      dateOfBirth: new Date("1929-10-21"),
      website: "https://www.ursulakleguin.com",
      createdAt: now,
      updatedAt: now,
    },
  ]);

  console.log("Seeded authors");
  await client.close();
}

run().catch(err => {
  console.error("Seed authors failed:", err);
  process.exit(1);
});
