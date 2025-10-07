import express from 'express';
import FaceEmbed from '../models/face_embed.js';
import ChromaDB from '../models/vector.js';
import S3KeyValueStore from '../models/s3.js';
import fs from 'fs';
import { ensureAuth } from "../middlewares/auth.js";

const config = JSON.parse(fs.readFileSync('backend/api/config.json', 'utf8'));

const router = express.Router();
const s3 = new S3KeyValueStore(config["user"].s3BucketName, "user");
const face = new FaceEmbed();
await face.loadModel();
const chroma = ChromaDB();

/**
 * This is an important helper function: it takes the path to a file on S3,
 * downloads it, and returns its embedding as a vector (array).
 * 
 * @param {*} id 
 * @param {*} fileName 
 * @returns 
 */
async function getEmbedding(key) {

  // const bucketPrefix = "https://aws-logs-727720201135-us-east-1.s3.us-east-1.amazonaws.com/";
  // const key = fileName.replace(bucketPrefix, "");

  const file_obj = await s3.fetchFileBinary(key);
  const embeddings = await face.getEmbeddingsFromBuffer(file_obj);
  return embeddings[0];

}

// get embeddings of a face from an image
router.post('/get_embedding', async (req, res) => {

  const { fileKey } = req.body;

  if (!fileKey) {
    return res.status(400).json({ error: 'File key is required.' });
  }

  try {

    // const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
    // const imageBuffer = Buffer.from(response.data, 'binary');

    const embeddings = await getEmbedding(fileKey);
    res.status(200).json({ embeddings });

  } catch (error) {
    console.error("Error computing embeddings:", error);
    res.status(500).json({ error: 'Failed computing embeddings.' });
  }

});


// get top 5 matching profiles given an embedding
router.post('/match', async (req, res) => {

  const { embedding } = req.body;

  if (!embedding) {
    return res.status(400).json({ error: 'Embedding is required.' });
  }
  if (!Array.isArray(embedding)) {
    return res.status(400).json({ error: 'Embedding must be an array.' });
  }

  try {

    const queryResults = await chroma.get_items_from_table(
      config.face_embeddings,
      embedding,
      30
    );

    const defaultBucket = config.default.s3BucketName;
    const defaultRegion = config.default.awsRegion;

    let uniqueResults = [];
    let seenNconst = new Set();
    
    if (queryResults && queryResults.documents && queryResults.documents[0]) {
      for (const docString of queryResults.documents[0]) {
        const doc = JSON.parse(docString);

        if (!seenNconst.has(doc.nconst)) {
          uniqueResults.push({
            path: `https://${defaultBucket}.s3.${defaultRegion}.amazonaws.com/${doc.path}`,
            nconst: doc.nconst,
            primaryName: doc.primaryName
          });
          seenNconst.add(doc.nconst);
        }

        if (uniqueResults.length >= 5) break;
      }
    }


    console.log("ChromaDB similarity search results:", uniqueResults);
    return res.status(200).json(uniqueResults);
  } catch (error) {
    console.error("Error querying ChromaDB in similarity search:", error);
    return res.status(500).json({ error: 'Error querying databases.' });
  }
});

export default router;