const API = '/api/players';
const body = document.getElementById('playersBody');
const form = document.getElementById('playerForm');
const formMessage = document.getElementById('formMessage');
const searchField = document.getElementById('searchField');
const searchQuery = document.getElementById('searchQuery');
let currentRecords = [];

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function render(records) {
  currentRecords = records;
  if (!records.length) { body.innerHTML = '<tr><td colspan="8">No player records found.</td></tr>'; }
  else body.innerHTML = records.map(p => `<tr>
    <td class="id" title="${escapeHtml(p._id)}">${escapeHtml(p._id)}</td>
    <td><strong>${escapeHtml(p.playerName)}</strong></td><td>${escapeHtml(p.jerseyNo)}</td>
    <td>${escapeHtml(p.team)}</td><td><span class="role">${escapeHtml(p.role)}</span></td>
    <td>${escapeHtml(p.matches)}</td><td><strong>${escapeHtml(p.runs.toLocaleString())}</strong></td>
    <td class="actions"><button class="edit" data-id="${escapeHtml(p._id)}">Edit</button> <button class="delete" data-id="${escapeHtml(p._id)}">Delete</button></td></tr>`).join('');
  document.getElementById('totalPlayers').textContent = records.length;
  document.getElementById('totalRuns').textContent = records.reduce((s,p)=>s+Number(p.runs||0),0).toLocaleString();
  document.getElementById('totalTeams').textContent = new Set(records.map(p=>p.team)).size;
}
async function loadPlayers() {
  try { const records = await request(API); render(records); }
  catch (err) { body.innerHTML = `<tr><td colspan="8">${escapeHtml(err.message)} Check that the server and database are running.</td></tr>`; }
}
form.addEventListener('submit', async e => {
  e.preventDefault(); formMessage.textContent = 'Saving…';
  const data = Object.fromEntries(new FormData(form));
  ['jerseyNo','matches','runs'].forEach(k => data[k] = Number(data[k]));
  try { const p = await request(API, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}); form.reset(); formMessage.textContent = `Added ${p.playerName} successfully.`; await loadPlayers(); }
  catch (err) { formMessage.textContent = err.message; }
});
async function search() {
  const field = searchField.value, q = searchQuery.value.trim();
  if (!q) { await loadPlayers(); document.getElementById('searchMessage').textContent = 'Showing all player records.'; return; }
  try {
    let records;
    if (field === '_id') { records = [await request(`${API}/${encodeURIComponent(q)}`)]; }
    else { records = await request(`${API}?field=${encodeURIComponent(field)}&q=${encodeURIComponent(q)}`); }
    render(records); document.getElementById('searchMessage').textContent = `${records.length} matching record(s) found.`;
  } catch (err) { render([]); document.getElementById('searchMessage').textContent = err.message; }
}
document.getElementById('searchBtn').addEventListener('click', search);
searchQuery.addEventListener('keydown', e => { if(e.key === 'Enter') search(); });
document.getElementById('clearBtn').addEventListener('click', () => { searchQuery.value=''; loadPlayers(); document.getElementById('searchMessage').textContent='Showing all player records.'; });
document.getElementById('refreshBtn').addEventListener('click', loadPlayers);
body.addEventListener('click', async e => {
  const editBtn = e.target.closest('.edit');
  if (editBtn) {
    const player = currentRecords.find(p => p._id === editBtn.dataset.id);
    if (!player) return;
    const playerName = prompt('Player name:', player.playerName); if (playerName === null) return;
    const jerseyNo = prompt('Jersey number:', player.jerseyNo); if (jerseyNo === null) return;
    const team = prompt('Team:', player.team); if (team === null) return;
    const role = prompt('Role (Batsman, Bowler, All-Rounder, Wicketkeeper):', player.role); if (role === null) return;
    const matches = prompt('Matches:', player.matches); if (matches === null) return;
    const runs = prompt('Runs:', player.runs); if (runs === null) return;
    const data = { playerName: playerName.trim(), jerseyNo: Number(jerseyNo), team: team.trim(), role: role.trim(), matches: Number(matches), runs: Number(runs) };
    if (!data.playerName || !data.team || !data.role || [data.jerseyNo,data.matches,data.runs].some(n => !Number.isInteger(n) || n < 0)) { alert('Please enter valid details. Numeric values must be non-negative whole numbers.'); return; }
    try { await request(`${API}/${editBtn.dataset.id}`, {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)}); await loadPlayers(); alert('Player record updated successfully.'); }
    catch(err) { alert(err.message); }
    return;
  }
  const btn = e.target.closest('.delete'); if (!btn) return;
  if (!confirm('Delete this player record?')) return;
  try { await request(`${API}/${btn.dataset.id}`, {method:'DELETE'}); await loadPlayers(); }
  catch(err) { alert(err.message); }
});
loadPlayers();
