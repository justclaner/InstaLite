import ChromaDB from './models/vector.js';
import S3KeyValueStore from './models/s3.js';
import FaceEmbed from './models/face_embed.js';
import fs from 'fs';

const configFile = fs.readFileSync('backend/api/config.json', 'utf8');
const config = JSON.parse(configFile);

const chroma = ChromaDB();
const s3 = new S3KeyValueStore(config["default"].s3BucketName, "default");
const s3_user = new S3KeyValueStore(config["user"].s3BucketName, "user");

const face = new FaceEmbed();

/**
 * This is an important helper function: it takes the path to a file on S3,
 * downloads it, and returns its embedding as a vector (array).
 * 
 * @param {*} id 
 * @param {*} fileName 
 * @returns 
 */
async function getEmbedding(fileName) {

  const file_obj = await s3.fetchFileBinary(fileName);
  const embeddings = await face.getEmbeddingsFromBuffer(file_obj);
  return embeddings[0];

}

async function add_rows_to_vector_store(MAX) {
  const data = fs.readFileSync('merged_imdb_data.csv', 'utf8');
  const rows = data.split('\n');
  let id = -1;
  let count = 0;
  for (const row of rows) {
    id++;

    if (id === 0) continue;

    const fields = row.split(',');

    if (fields.length < 6) continue;

    const nconst = fields[1];
    const primaryName = fields[2];
    const birthYear = fields[3];
    const deathYear = fields[4];
    const path = fields[5];
    const newPath = (path.startsWith('imdb_crop/')) ? path.replace('imdb_crop/', '') : path;

    if (!nconst || !primaryName || !path) {
      console.warn(`Skipping row ${id} due to missing data`);
      continue;
    }

    try {
      const embedding = await getEmbedding(newPath);
      if (!embedding) {
        console.warn(`No embedding found for ${primaryName} (nconst: ${nconst}, path: ${newPath}). Skipping ChromaDB insert.`);
      }
      else {
        try {
          await chroma.put_item_into_table(config.face_embeddings, String(id), embedding, {
            id: id,
            nconst: nconst,
            primaryName: primaryName,
            birthYear: birthYear,
            deathYear: deathYear,
            path: newPath
          });
          count++;
        } catch (chromaError) {
          console.error(`Error inserting into ChromaDB for ${primaryName} (id: ${id}, nconst: ${nconst}, path: ${newPath}):`, chromaError);
        }
      }
    } catch (embedError) {
      console.error(`Error getting embedding for ${primaryName} (id: ${id}, nconst: ${nconst}, path: ${newPath}):`, embedError)
    }

    if (count >= MAX)
      break;
  }
  return count;
}


/////////////////////////////////////////////////////////////////////////////////////
//// Main program starts here
//

// Create the tables if they don't exist, in ChromaDB and DynamoDB

var coll = await chroma.create_table(config.face_embeddings);

await face.loadModel();
await add_rows_to_vector_store(config.max);

await s3_user.uploadDirectory('chroma_db', config["user"].s3BucketName, 'chroma_db');

