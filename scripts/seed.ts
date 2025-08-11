import "dotenv/config";
import { MongoClient } from "mongodb";

const uri = process.env.DATABASE_URL;
if (!uri) {
  throw new Error('Missing env: DATABASE_URL');
}

const client = new MongoClient(uri, { appName: "School Project" });

async function run() {
  await client.connect();
  const db = client.db();

  await db.collection("genres").createIndex(
    { name: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } }
  );

  await db.collection("genres").deleteMany({});
  await db.collection("genres").insertMany([
    { name: "Fantasy", description: "Magic & epics", createdAt: new Date(), updatedAt: new Date() },
    { name: "Sci-Fi", description: "Futuristic", createdAt: new Date(), updatedAt: new Date() },
  ]);

  console.log("Seeded genres");
  await client.close();
}

run().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
