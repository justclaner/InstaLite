import { S3Client, ListObjectsV2Command, GetObjectCommand, 
  PutObjectCommand, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs';
import path from 'path';

const config = JSON.parse(fs.readFileSync('backend/api/config.json', 'utf8'));

// Helper function to convert stream to string
const streamToString = (stream) => new Promise((resolve, reject) => {
  const chunks = [];
  stream.on('data', (chunk) => chunks.push(chunk));
  stream.on('error', reject);
  stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
});

// Helper function to convert stream to string
const streamToBuffer = (stream) => new Promise((resolve, reject) => {
  const chunks = [];
  stream.on('data', (chunk) => chunks.push(chunk));
  stream.on('error', reject);
  stream.on('end', () => resolve(Buffer.concat(chunks)));
});


class S3KeyValueStore {
  bucketName;
  client;

  constructor(bucket, database = 'default') {
    const region = config[database].awsRegion;
    const accessKeyId = config[database].awsAccessKeyId;
    const secretAccessKey = config[database].awsSecretAccessKey;
    const sessionToken = config[database].awsSessionToken;
    const profile = config[database].profile;

    this.bucketName = bucket;
    this.client = new S3Client({
      region: region,
      credentials: {
        accessKeyId: accessKeyId,
        secretAccessKey: secretAccessKey,
        sessionToken: sessionToken,
        profile: profile
      },
    });
  }

  async listObjects() {
    const params = {
      Bucket: this.bucketName
    };

    try {
      const data = await this.client.send(new ListObjectsV2Command(params));
      console.log('Objects in bucket:', data);
      return data;
    } catch (err) {
      console.error('Error listing objects:', err);
      throw err;
    }
  }

  async fetchFile(key) {
    const params = {
      Bucket: this.bucketName,
      Key: key
    };

    try {
      const data = await this.client.send(new GetObjectCommand(params));
      const body = await streamToString(data.Body);
      console.log('File size:', body.length);
      return body;
    } catch (err) {
      console.error('Error fetching file:', err);
      throw err;
    }
  }

  async fetchFileBinary(key) {
    const params = {
      Bucket: this.bucketName,
      Key: key
    };

    console.log("Fetching file with key:", key);

    try {
      const data = await this.client.send(new GetObjectCommand(params));
      const body = await streamToBuffer(data.Body);
      console.log('File size:', body.length);
      return body;
    } catch (err) {
      console.error('Error fetching file:', err);
      throw err;
    }
  }

  async uploadFile(key, params) {
    try {

      await this.client.send(new PutObjectCommand(params));
      console.log(`Successfully uploaded ${key} to ${this.bucketName}`);

    } catch (err) {

      console.error(`Error uploading ${key}:`, err);

    }
  }

  async deleteFile(key) {
    const params = {
      Bucket: this.bucketName,
      Key: key,
    };

    try {
      await this.client.send(new DeleteObjectCommand(params));
      console.log(`Successfully deleted file ${key} from ${this.bucketName}`);
    } catch (err) {
      console.error(`Error deleting file ${key}:`, err);
      throw err;
    }
  }
  
  async uploadDirectory(directoryPath, bucketName, keyPrefix = '') {
    const files = fs.readdirSync(directoryPath);

    for (const file of files) {
      const filePath = path.join(directoryPath, file);
      const stat = fs.statSync(filePath);

      if (stat.isFile()) {
        const fileContent = fs.readFileSync(filePath);
        const key = path.join(keyPrefix, path.relative(process.cwd(), filePath));

        const params = {
          Bucket: bucketName,
          Key: key,
          Body: fileContent
        };

        await this.uploadFile(key, params);
      } else if (stat.isDirectory()) {
        await this.uploadDirectory(filePath, bucketName, path.join(keyPrefix, file));
      }
    }
  }

  async downloadFile(bucketName, key, downloadPath) {
    const params = {
      Bucket: bucketName,
      Key: key
    };

    try {
      const data = await this.client.send(new GetObjectCommand(params));
      const fileStream = fs.createWriteStream(downloadPath);
      data.Body.pipe(fileStream);
      console.log(`Successfully downloaded ${key} to ${downloadPath}`);
    } catch (err) {
      console.error(`Error downloading ${key}:`, err);
    }
  }

  async downloadDirectory(bucketName, prefix, downloadDir) {
    const params = {
      Bucket: bucketName,
      Prefix: prefix
    };
    try {
      const data = await this.client.send(new ListObjectsV2Command(params));
      const files = data.Contents;

      for (const file of files) {
        const key = file.Key;
        const relativePath = path.relative(prefix, key);
        const downloadPath = path.join(downloadDir, relativePath);

        // Ensure the directory exists
        fs.mkdirSync(path.dirname(downloadPath), { recursive: true });

        await this.downloadFile(bucketName, key, downloadPath);
      }
    } catch (err) {
      console.error('Error listing objects:', err);
    }
  }

  async headObject(key, region) {
    const params = {
      Bucket: this.bucketName,
      Key: key,
    };

    try {

      await this.client.send(new HeadObjectCommand(params));
      console.log(`File ${key} exists in bucket ${this.bucketName}.`);
      const imageUrl = `https://${this.bucketName}.s3.${region}.amazonaws.com/${key}`;
      return imageUrl;

    } catch (error) {

      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        throw new Error(`File with key "${key}" not found in bucket "${this.bucketName}".`);
      }

      throw error;
    }
  }

  async headObject(key, region) {
    const params = {
      Bucket: this.bucketName,
      Key: key,
    };

    try {

      await this.client.send(new HeadObjectCommand(params));
      console.log(`File ${key} exists in bucket ${this.bucketName}.`);
      const imageUrl = `https://${this.bucketName}.s3.${region}.amazonaws.com/${key}`;
      return imageUrl;

    } catch (error) {

      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        throw new Error(`File with key "${key}" not found in bucket "${this.bucketName}".`);
      }

      throw error;
    }
  }
}


export default S3KeyValueStore;
