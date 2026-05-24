const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const messagesPath = path.resolve(__dirname, 'messages.json');
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

function loadMessages() {
  try {
    const data = fs.readFileSync(messagesPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

function saveMessages(messages) {
  fs.writeFileSync(messagesPath, JSON.stringify(messages, null, 2), 'utf8');
}

function createTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

async function sendNotification(message) {
  const transporter = createTransporter();
  if (!transporter) {
    console.log('SMTP configuration not found. Email notification skipped.');
    return;
  }

  const mailOptions = {
    from: process.env.SMTP_USER,
    to: NOTIFICATION_EMAIL,
    subject: 'Pesan baru dari Misro Manis',
    text: `Nama: ${message.nama}\nPesan: ${message.pesan}`
  };

  await transporter.sendMail(mailOptions);
}

app.get('/api/messages', (req, res) => {
  const messages = loadMessages();
  res.json(messages);
});

app.post('/api/messages', async (req, res) => {
  const { nama, pesan } = req.body || {};
  if (!nama || !pesan) {
    return res.status(400).json({ error: 'Nama dan pesan diperlukan.' });
  }

  const messages = loadMessages();
  const newMessage = { nama, pesan, waktu: new Date().toISOString() };
  messages.unshift(newMessage);
  saveMessages(messages);

  try {
    await sendNotification(newMessage);
  } catch (error) {
    console.error('Email notification failed:', error);
  }

  res.json(messages);
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  console.log(`New messages will be emailed to ${NOTIFICATION_EMAIL} when SMTP is configured.`);
});
