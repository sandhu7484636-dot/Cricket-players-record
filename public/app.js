
const API = '/api/players';

const form = document.getElementById('playerForm');
const body = document.getElementById('playersBody');

async function loadPlayers() {
  try {
    const res = await fetch(API);
    const players = await res.json();

    body.innerHTML = players.map(p => `
      <tr>
        <td>${p._id}</td>
        <td>${p.playerName}</td>
        <td>${p.jerseyNo}</td>
        <td>${p.team}</td>
        <td>${p.role}</td>
        <td>${p.matches}</td>
        <td>${p.runs}</td>
        <td>
          <button onclick="deletePlayer('${p._id}')">Delete</button>
        </td>
      </tr>
    `).join('');

    document.getElementById('totalPlayers').textContent = players.length;
    document.getElementById('totalRuns').textContent =
      players.reduce((sum, p) => sum + p.runs, 0);
    document.getElementById('totalTeams').textContent =
      new Set(players.map(p => p.team)).size;

  } catch (error) {
    body.innerHTML = '<tr><td colspan="8">Loading error</td></tr>';
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const data = Object.fromEntries(new FormData(form));

  ['jerseyNo', 'matches', 'runs'].forEach(
    key => data[key] = Number(data[key])
  );

  await fetch(API, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data)
  });

  form.reset();
  loadPlayers();
});

async function deletePlayer(id) {
  if (!confirm('Delete this player?')) return;

  await fetch(`${API}/${id}`, {method: 'DELETE'});
  loadPlayers();
}

loadPlayers();

