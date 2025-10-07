import nodemailer from "nodemailer";
import fs from 'fs';
const configFile = fs.readFileSync('backend/api/config.json', 'utf8');
const config = JSON.parse(configFile);

const transporter = nodemailer.createTransport({
  host: config.smtp.host,
  port: config.smtp.port,
  secure: config.smtp.secure === "true",
  auth: {
    user: config.smtp.user,
    pass: config.smtp.password,
  },
});

export async function sendEmail(to, subject, text) {
  const info = await transporter.sendMail({
    from:  config.smtp.from,
    to,
    subject,
    text,
  });
  console.log("Email sent:", info.messageId);
}
