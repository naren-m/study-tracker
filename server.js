const express = require('express');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || __dirname;
const DATA_FILE = path.join(DATA_DIR, 'data.json');

const DEFAULT_DATA = {
  learning: [
    { id: 'l1', title: 'Designing Data-Intensive Applications — Martin Kleppmann', url: '', status: 'not_started', subItems: [] },
    { id: 'l2', title: 'AI Engineering — Chip Huyen', url: '', status: 'not_started', subItems: [] },
    { id: 'l3', title: 'Andrej Karpathy — Neural Networks: Zero to Hero (build an LLM from scratch)', url: 'https://karpathy.ai/zero-to-hero.html', status: 'not_started', subItems: [] },
  ],
  systemDesign: [
    { id: 's1', title: 'ByteByteGo — system-design-101', url: 'https://github.com/ByteByteGoHq/system-design-101', status: 'not_started', subItems: [] },
    { id: 's2', title: 'karanpratapsingh — system-design', url: 'https://github.com/karanpratapsingh/system-design', status: 'not_started', subItems: [] },
  ],
  coding: [],
  leadership: [
    { id: 'd1', title: 'Kubernetes RCA agent — cross-team reliability impact', url: '', status: 'not_started', subItems: [] },
    { id: 'd2', title: 'Org-wide code intelligence system (Serena LSP, 100+ repos)', url: '', status: 'not_started', subItems: [] },
    { id: 'd3', title: 'WebSocket load-balancing patent — influence without authority', url: '', status: 'not_started', subItems: [] },
  ],
};

function readData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_DATA, null, 2));
    return DEFAULT_DATA;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

const CATEGORIES = ['learning', 'systemDesign', 'coding', 'leadership'];

function isValidData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  return CATEGORIES.every(cat => Array.isArray(data[cat]));
}

// Atomic write: stage to a temp file, back up the current file, then rename.
// rename(2) is atomic on the same filesystem, so a crash mid-write can never
// leave DATA_FILE truncated — it's either the old blob or the fully-new one.
function writeData(data) {
  const json = JSON.stringify(data, null, 2);
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, json);
  if (fs.existsSync(DATA_FILE)) fs.copyFileSync(DATA_FILE, DATA_FILE + '.bak');
  fs.renameSync(tmp, DATA_FILE);
}

const app = express();
app.use(express.json({ limit: '5mb' }));

app.get('/healthz', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/data', (req, res) => {
  try {
    res.json(readData());
  } catch (e) {
    res.status(500).json({ error: 'Failed to read data' });
  }
});

app.put('/api/data', (req, res) => {
  if (!isValidData(req.body)) {
    return res.status(400).json({ error: 'Invalid data shape — refusing to overwrite' });
  }
  try {
    writeData(req.body);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to write data' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'transition-tracker.html'));
});

app.listen(PORT, () => {
  console.log(`Study tracker running at http://localhost:${PORT}`);
});
