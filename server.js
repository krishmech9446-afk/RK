const express = require("express");
const fs = require("fs/promises");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

app.use(express.json());
app.use(express.static(__dirname));

async function ensureDatabase() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DB_PATH);
  } catch {
    const initialData = {
      visitorCount: 0,
      contacts: []
    };
    await fs.writeFile(DB_PATH, JSON.stringify(initialData, null, 2), "utf-8");
  }
}

async function readDb() {
  const raw = await fs.readFile(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

async function writeDb(data) {
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

app.get("/api/visitor", async (_req, res) => {
  try {
    const db = await readDb();
    db.visitorCount += 1;
    await writeDb(db);
    res.json({ visitorCount: db.visitorCount });
  } catch (error) {
    console.error("Visitor API error:", error);
    res.status(500).json({ error: "Unable to update visitor count" });
  }
});

app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, address, message } = req.body || {};

    if (!name || !email || !address || !message) {
      return res.status(400).json({ error: "All fields are required." });
    }

    const db = await readDb();
    const entry = {
      id: Date.now(),
      submittedAt: new Date().toISOString(),
      name: String(name).trim(),
      email: String(email).trim(),
      address: String(address).trim(),
      message: String(message).trim()
    };

    db.contacts.push(entry);
    await writeDb(db);

    // Provide the complete backup payload for download on the client.
    return res.status(201).json({
      message: "Contact saved successfully.",
      backup: db.contacts
    });
  } catch (error) {
    console.error("Contact API error:", error);
    return res.status(500).json({ error: "Unable to save contact details." });
  }
});

app.get("/api/contact/backup", async (_req, res) => {
  try {
    const db = await readDb();
    res.json({ backup: db.contacts });
  } catch (error) {
    console.error("Backup API error:", error);
    res.status(500).json({ error: "Unable to fetch backup." });
  }
});

ensureDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`RK's Delights backend running on http://localhost:${PORT}`);
  });
}).catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
