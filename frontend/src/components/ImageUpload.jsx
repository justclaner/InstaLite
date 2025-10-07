import React, { useState } from "react";
import axios from "axios";
import { Box, Card, CardContent, Typography, Button } from "@mui/material";
import { serverUrl } from "../../config";

const ImageUpload = () => {
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState("");
  const [imageUrl, setimageUrl] = useState("");
  const [results, setResults] = useState([]);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  // upload the file and return the file key & path
  const handleUpload = async () => {
    if (!file) return null;s
    const formData = new FormData();
    formData.append("image", file);
    console.log("Attempting to upload...");
    const response = await axios.post(`http://${serverUrl}/images/upload`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    console.log("Upload response:", response.data);
    return { fileKey: response.data.fileKey, imageUrl: response.data.imageUrl };
  };

  // using the file key, fetch the face embedding and then retrieve matching profiles
  const fetchFaceMatches = async (key) => {
    try {

      // get the embedding from the face API endpoint
      const embeddingResponse = await axios.post(
        `http://${serverUrl}:4567/face/get_embedding`, { 
          fileKey: key 
      });
      const embedding = embeddingResponse.data.embeddings;
      console.log("Received embedding:", embedding);

      // query the match endpoint with the embedding
      const matchResponse = await axios.post(`http://${serverUrl}:4567/face/match`, {
        embedding: embedding,
      });
      console.log("Match response:", matchResponse.data);
      setResults(matchResponse.data); // update state with top 5 matches

    } catch (error) {
      console.error("Error fetching face matches:", error);
    }
  };

  const handleProcess = async (e) => {
    e.preventDefault();
    try {

      // wait for file upload to complete
      const upload = await handleUpload();
      if (!upload) return;
      setFileKey(upload.fileKey);
      setimageUrl(upload.imageUrl);

      await new Promise((resolve) => setTimeout(resolve, 2000));

      // fetch embeddings and matching profiles
      await fetchFaceMatches(fileKey);
    } catch (error) {
      console.error("Error in processing flow:", error);
    }
  };

  return (
    <Box
      display="flex"
      justifyContent="center"
      alignItems="center"
      minHeight="100vh"
      bgcolor="#f5f5f5"
      padding={2}
    >
      <Card sx={{ maxWidth: 400, width: "100%", p: 2 }}>
        <CardContent>
          <Typography variant="h5" component="div" gutterBottom>
            Upload Your Image
          </Typography>
          <form onSubmit={handleProcess}>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ marginBottom: 16, width: "100%" }}
            />
            <Button type="submit" variant="contained" color="primary" fullWidth>
              Upload Image
            </Button>
          </form>
          {imageUrl && (
            <Box mt={2}>
              <img src={imageUrl} alt="Uploaded" style={{ width: "100%" }} />
            </Box>
          )}
          {results.length > 0 && (
            <Box mt={2}>
              <Typography variant="h6">Top Matching Profiles:</Typography>
              <div>
              {results.map((match, index) => (
                <Box key={index} mt={1}>
                  <Typography variant="body1">
                    {match.primaryName} (nconst: {match.nconst})
                  </Typography>
                  {match.path && (
                    <img
                      src={match.path}
                      alt={match.primaryName}
                      style={{ width: "100%", marginTop: "4px" }}
                    />
                  )}
                </Box>
              ))}
              </div>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default ImageUpload;
