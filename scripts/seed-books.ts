import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.DATABASE_URL!;
const client = new MongoClient(uri, { appName: "School Project" });

async function idByName(col: string, name: string) {
  const db = client.db();
  const doc = await db.collection(col).findOne({ name: { $regex: `^${name}$`, $options: "i" } });
  if (!doc) throw new Error(`Not found in ${col}: ${name}`);
  return doc._id as ObjectId;
}

async function run() {
  await client.connect();
  const db = client.db();

  await db.collection("books").createIndex({ isbn: 1 }, { unique: true, sparse: true });
  await db.collection("books").createIndex({ title: 1, author: 1 });

  const tolkienId = await idByName("authors", "J. R. R. Tolkien");
  const asimovId = await idByName("authors", "Isaac Asimov");

  const fantasyId = await idByName("genres", "Fantasy");
  const scifiId = await idByName("genres", "Sci-Fi");

  await db.collection("books").deleteMany({});

  const now = new Date();
  await db.collection("books").insertMany([
    {
      title: "The Hobbit",
      summary: "Bilbo's journey with dwarves to reclaim Erebor.",
      publishedYear: 1937,
      isbn: "9780261103344",
      pages: 310,
      author: tolkienId,
      genres: [fantasyId],
      isAvailable: true,
      images: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      title: "Foundation",
      summary: "Psychohistory and the fall of the Galactic Empire.",
      publishedYear: 1951,
      isbn: "9780553293357",
      pages: 296,
      author: asimovId,
      genres: [scifiId],
      isAvailable: true,
      images: [],
      createdAt: now,
      updatedAt: now,
    },
  ]);

  console.log("Seeded books");
  await client.close();
}

run().catch(err => {
  console.error("Seed books failed:", err);
  process.exit(1);
});