import express from 'express';
import multer from 'multer';
import dotenv from 'dotenv';
import s3 from '../models/s3.js';
import { ensureAuth } from "../middlewares/auth.js";

import fs from 'fs';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const config = JSON.parse(fs.readFileSync('backend/api/config.json', 'utf8'));
const database = 'user';

const bucketName = config[database].s3BucketName;
const profile = config[database].profile;

const s3Client = new s3(bucketName, database);

// POST /delete endpoint
router.post('/delete', async (req, res) => {
  if (!req.fileKey) {
    return res.status(400).json({ error: 'Must have a file key to delete.' });
  }
  try {

    s3Client.deleteFile(req.fileKey);
    return res.status(200).json({ message: 'File deleted successfully.' });

  } catch (error) {

    console.error('Error deleting from S3:', error);
    res.status(500).json({ error: 'Error deleting from S3.' });

  }
});

// POST /upload endpoint
router.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }

  // create a unique S3 object key
  const fileKey = `images/${Date.now()}_${req.file.originalname}`;
  const region = config[database].awsRegion;

  const params = {
    Bucket: bucketName,
    Key: fileKey,
    Body: req.file.buffer,
    ContentType: req.file.mimetype,
  };

  try {

    const imageUrl = `https://${bucketName}.s3.${region}.amazonaws.com/${fileKey}`;
    s3Client.uploadFile(fileKey, params);

    console.log("successful!");
    res.json({ fileKey, imageUrl });

  } catch (error) {

    console.error('Error uploading to S3:', error);
    res.status(500).json({ error: 'Error uploading to S3.' });

  }
});

export default router;