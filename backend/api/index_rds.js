import fs from "fs";
import { get_db_connection } from "./models/rdbms.js";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { OpenAIEmbeddings } from "@langchain/openai";
import { Document } from "langchain/document";
import { CharacterTextSplitter } from "langchain/text_splitter";

const config = JSON.parse(fs.readFileSync("backend/api/config.json", "utf8"));

const tablesToIndex = [
  { name: "users", pk: "user_id", texts: ["username", "first_name", "last_name", "affiliation"], ts: "last_seen" },
  { name: "posts", pk: "post_id", texts: ["caption"], ts: "timestamp" },
  { name: "comments", pk: "comment_id", texts: ["comment_text"], ts: "timestamp" },
  { name: "federated_posts", pk: "federated_post_uuid", texts: ["post_text"], ts: "received_at" },
  { name: "chat_messages", pk: "message_id", texts: ["message_text"], ts: "timestamp" },
];

const splitter = new CharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 100,
});

/**
 * Fetch the last‐indexed timestamp for a table.
 */
async function getLastIndexed(db, tableName) {
  const [rows] = await db.send_sql(
    `SELECT last_indexed FROM vector_index_state WHERE table_name = ?`,
    [tableName]
  );
  return rows.length ? rows[0].last_indexed : new Date(0);
}

/**
 * Upsert the new last‐indexed timestamp.
 */
async function setLastIndexed(db, tableName, ts) {
  await db.send_sql(
    `INSERT INTO vector_index_state (table_name, last_indexed)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE last_indexed = VALUES(last_indexed)`,
    [tableName, ts]
  );
}

/**
 * Query for rows newer than `since` in the given table.
 */
async function extractNewRows(db, tbl, since) {
  const sql = `
    SELECT ${tbl.pk}, ${tbl.texts.join(",")}, ${tbl.ts}
    FROM ${tbl.name}
    WHERE ${tbl.ts} > ?
  `;
  const [rows] = await db.send_sql(sql, [since]);
  return rows;
}

/**
 * Turn one DB row into one or more LangChain Documents (with chunking).
 */
async function transformRow(row, tbl) {
  const fullText = tbl.texts
  .map(col => row[col])
  .filter(Boolean)
  .join(". ");
  const sentences = await splitter.splitText(fullText);
  return sentences.map((chunk, i) => ({
    pageContent: chunk,
    metadata: {
      id:      `${tbl.name}_${row[tbl.pk]}_chunk${i}`,
      table:   tbl.name,
      pk:      String(row[tbl.pk]),
      timestamp:      row[tbl.ts].toISOString(),
      // any other fields you care about:
      author:  row.author_name,
      url:     `/posts/${row[tbl.pk]}`,
    }
  }));
}

async function main() {
  // Setup connections
  const db = get_db_connection();
  await db.connect();


  const embeddings = new OpenAIEmbeddings({
    modelName: "text-embedding-3-small",
    openAIApiKey: config.openAIApiKey,
  });

  const vs = await Chroma.fromExistingCollection(embeddings, {
    collectionName: config.instalite_search,
    url: `http://localhost:${config.chroma.port}`
  });

  for (const tbl of tablesToIndex) {
    // Find what to index
    const since = await getLastIndexed(db, tbl.name);
    const rows = await extractNewRows(db, tbl, since);
    if (!rows.length) {
      console.log(`No new rows in ${tbl.name} since ${since}`);
      continue;
    }

    // Transform & upsert
    const docsNested = await Promise.all(rows.map(r => transformRow(r, tbl)));
    const docs = docsNested.flat();

    // sanity‐check
    console.log(`Preparing to index ${docs.length} chunks from ${tbl.name}`);

    // Load into Chroma
    await vs.addDocuments(docs);
    console.log(`Indexed ${docs.length} chunks from ${tbl.name}`);

    // Update state to the max timestamp seen
    const maxTs = rows
      .map((r) => new Date(r[tbl.ts]))
      .reduce((a, b) => (a > b ? a : b), since);
    await setLastIndexed(db, tbl.name, maxTs.toISOString());

    console.log(`Indexed ${docs.length} chunks from ${tbl.name} up to ${maxTs.toISOString()}`);
  }

  // Clean up
  db.close();
}

main().catch(err => {
  console.error("Ingestion error:", err);
});
