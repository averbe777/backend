import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.DATABASE_URL!;
const client = new MongoClient(uri, { appName: "School Project" });

async function idByName(col: string, name: string) {
  const db = client.db();
  const doc = await db.collection(col).findOne({ title: name })
    || await db.collection(col).findOne({ name: { $regex: `^${name}$`, $options: "i" } });
  if (!doc) throw new Error(`Not found in ${col}: ${name}`);
  return doc._id as ObjectId;
}

async function getSeedUserId() {
  const db = client.db();
  const email = process.env.SEED_USER_EMAIL;
  let user = null;
  if (email) user = await db.collection("users").findOne({ email });
  if (!user) user = await db.collection("users").findOne({});
  if (!user) throw new Error("No users found. Create a user first or set SEED_USER_EMAIL.");
  return user._id as ObjectId;
}

async function run() {
  await client.connect();
  const db = client.db();

  await db.collection("reviews").createIndex({ user: 1, book: 1 }, { unique: true });
  await db.collection("reviews").createIndex({ book: 1, createdAt: -1 });

  const userId = await getSeedUserId();
  const hobbitId = await idByName("books", "The Hobbit");
  const foundationId = await idByName("books", "Foundation");

  await db.collection("reviews").deleteMany({ user: userId });

  const now = new Date();
  await db.collection("reviews").insertMany([
    {
      user: userId,
      book: hobbitId,
      rating: 5,
      title: "Prachtig avontuur",
      comment: "Klassieker met geweldige worldbuilding.",
      createdAt: now,
      updatedAt: now,
    },
    {
      user: userId,
      book: foundationId,
      rating: 4,
      title: "Slimme sci-fi",
      comment: "Ideeënrijk, soms wat droog maar top.",
      createdAt: now,
      updatedAt: now,
    },
  ]);

  console.log("Seeded reviews");
  await client.close();
}

run().catch(err => {
  console.error("Seed reviews failed:", err);
  process.exit(1);
});