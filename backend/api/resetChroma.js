import { ChromaClient } from "chromadb";
import fs from "fs";

const config = JSON.parse(
  fs.readFileSync("backend/api/config.json", "utf8")
);

async function resetCollection() {
  const client = new ChromaClient({
    path: `http://localhost:${config.chroma.port}`,
  });

  const all = await client.listCollections();
  console.log("Before deletion, collections:", all);

  await client.deleteCollection({ name: config.instalite_search });
  console.log(`Deleted collection '${config.instalite_search}'`);

  const after = await client.listCollections();
  console.log("After deletion, collections:", after);
}

resetCollection().catch((e) => {
  console.error("Error resetting Chroma collection:", e);
});
