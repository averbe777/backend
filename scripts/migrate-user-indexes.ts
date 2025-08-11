import "dotenv/config";
import { MongoClient } from "mongodb";

const uri = process.env.DATABASE_URL!;
const client = new MongoClient(uri, { appName: "School Project" });

async function run() {
  await client.connect();
  const db = client.db();

  await db.collection("users").createIndex(
    { email: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } }
  );
  await db.collection("users").createIndex(
    { username: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } }
  );

  console.log("Users indexes ready");
  await client.close();
}
run().catch(err => { console.error("Migrate users indexes failed:", err); process.exit(1); });