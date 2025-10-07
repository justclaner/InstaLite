// backend/api/routes/auth.js
import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { get_db_connection } from "../models/rdbms.js";
import { sendEmail } from "../middlewares/mailer.js";

import fs from 'fs';
const configFile = fs.readFileSync('backend/api/config.json', 'utf8');
const config = JSON.parse(configFile);

const router = express.Router();

// Request reset link
router.post("/forgot", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email required" });

  const db = get_db_connection();
  await db.connect();
  try {
    const [rows] = await db.send_sql(
      "SELECT user_id FROM Users WHERE email = ?",
      [email]
    );
    // Always respond “OK” to avoid user enumeration
    if (rows.length) {
      const userId = rows[0].user_id;
      const token = jwt.sign({ uid: userId }, config.JWT_SECRET, {
        expiresIn: "1h",
      });
      const link = `${config.frontend_url}/reset-password?token=${token}`;
      const body = 
        `Click to reset your password:\n\n${link}\n\n` +
        `If you didn't ask, just ignore this email.`;
      await sendEmail(email, "InstaLite Password Reset", body);
    }
    res.json({ message: "If that email exists, you'll receive a reset link." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  } finally {
    db.close();
  }
});

// Perform the reset
router.post("/reset", async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword)
    return res.status(400).json({ error: "Token & new password required" });

  try {
    const { uid } = jwt.verify(token, process.env.JWT_SECRET);
    const hash = await bcrypt.hash(newPassword, 10);

    const db = get_db_connection();
    await db.connect();
    await db.send_sql(
      "UPDATE Users SET password_hash = ? WHERE user_id = ?",
      [hash, uid]
    );
    db.close();

    res.json({ message: "Password reset successful." });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: "Invalid or expired token" });
  }
});

// Check login status
router.get("/status", (req, res) => {
  if (req.session.user_id) {
    res.json({ success: true, userId: req.session.user_id });
  } else {
    res.status(401).json({ success: false });
  }
});

export default router;
