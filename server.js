require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const playerSchema = new mongoose.Schema({
  playerName: { type: String, required: true, trim: true },
  jerseyNo: { type: Number, required: true, min: 0 },
  team: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  matches: { type: Number, required: true, min: 0 },
  runs: { type: Number, required: true, min: 0 }
}, { timestamps: true });
const Player = mongoose.model('Player', playerSchema);

const samplePlayers = [
  { playerName: 'Babar Azam', jerseyNo: 56, team: 'Pakistan', role: 'Batsman', matches: 120, runs: 6000 },
  { playerName: 'Mohammad Rizwan', jerseyNo: 16, team: 'Pakistan', role: 'Wicketkeeper', matches: 95, runs: 3200 },
  { playerName: 'Shaheen Afridi', jerseyNo: 10, team: 'Pakistan', role: 'Bowler', matches: 80, runs: 250 },
  { playerName: 'Shadab Khan', jerseyNo: 7, team: 'Pakistan', role: 'All-Rounder', matches: 90, runs: 700 },
  { playerName: 'Virat Kohli', jerseyNo: 18, team: 'India', role: 'Batsman', matches: 130, runs: 6500 },
  { playerName: 'Rohit Sharma', jerseyNo: 45, team: 'India', role: 'Batsman', matches: 120, runs: 5200 },
  { playerName: 'Jasprit Bumrah', jerseyNo: 93, team: 'India', role: 'Bowler', matches: 75, runs: 100 },
  { playerName: 'Shakib Al Hasan', jerseyNo: 75, team: 'Bangladesh', role: 'All-Rounder', matches: 100, runs: 4000 },
  { playerName: 'Jos Buttler', jerseyNo:  JosNumber(), team: 'England', role: 'Wicketkeeper', matches: 110, runs: 3400 },
  { playerName: 'Kane Williamson', jerseyNo: 22, team: 'New Zealand', role: 'Batsman', matches: 105, runs: 4500 }
];
function JosNumber() { return 63; }

app.get('/api/health', (req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.get('/api/players', async (req, res) => {
  try {
    const { field, q } = req.query;
    let filter = {};
    const allowed = ['playerName', 'jerseyNo', 'team', 'role'];
    if (field && q !== undefined && q !== '' && allowed.includes(field)) {
      filter[field] = field === 'jerseyNo' ? Number(q) : { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }
    const players = await Player.find(filter).sort({ playerName: 1 });
    res.json(players);
  } catch (err) { res.status(500).json({ message: 'Unable to fetch player records.' }); }
});
app.get('/api/players/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid database ID.' });
  const player = await Player.findById(req.params.id);
  if (!player) return res.status(404).json({ message: 'Player not found.' });
  res.json(player);
});
app.post('/api/players', async (req, res) => {
  try {
    const player = await Player.create(req.body);
    res.status(201).json(player);
  } catch (err) { res.status(400).json({ message: err.message || 'Invalid player details.' }); }
});
app.post('/api/seed', async (req, res) => {
  try {
    await Player.deleteMany({});
    const records = await Player.insertMany(samplePlayers);
    res.json({ message: 'Sample player records inserted.', count: records.length });
  } catch (err) { res.status(500).json({ message: 'Unable to seed records.' }); }
});
app.put('/api/players/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid database ID.' });
  try {
    const player = await Player.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!player) return res.status(404).json({ message: 'Player not found.' });
    res.json(player);
  } catch (err) { res.status(400).json({ message: err.message }); }
});
app.delete('/api/players/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid database ID.' });
  const player = await Player.findByIdAndDelete(req.params.id);
  if (!player) return res.status(404).json({ message: 'Player not found.' });
  res.json({ message: 'Player record deleted.' });
});

async function start() {
  if (!MONGO_URI) { console.error('Missing MONGO_URI. Add your MongoDB Atlas connection string to environment variables.'); process.exit(1); }
  try {
    await mongoose.connect(MONGO_URI);
    if (await Player.countDocuments() === 0) await Player.insertMany(samplePlayers);
    app.listen(PORT, () => console.log(`Cricket Player Records running on port ${PORT}`));
  } catch (err) { console.error('Database connection failed:', err.message); process.exit(1); }
}
start();
