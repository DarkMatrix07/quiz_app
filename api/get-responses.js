import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Di@190207';

export default async function handler(req, res) {
  // GET — show password page
  if (req.method === 'GET') {
    return res.status(200).send(buildPage('login'));
  }

  // POST — check password then show dashboard
  if (req.method === 'POST') {
    const { password } = req.body;

    if (!password || password !== ADMIN_PASSWORD) {
      return res.status(401).send(buildPage('login', 'Incorrect password. Try again.'));
    }

    try {
      const { data, error } = await supabase
        .from('responses')
        .select('id, file_name, reg_number, quiz_name, submitted_at, created_at')
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).send(buildPage('login', 'Database error. Try again.'));
      }

      return res.status(200).send(buildPage('dashboard', '', data || []));
    } catch (err) {
      console.error('Server error:', err);
      return res.status(500).send(buildPage('login', 'Server error. Try again.'));
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

function buildPage(view, message = '', data = []) {
  if (view === 'login') {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Submissions Dashboard</title>
  ${getStyles()}
</head>
<body>
  <div class="card" style="max-width: 400px;">
    <h2>Submissions Dashboard</h2>
    <p class="sub">Enter admin password to view who has submitted</p>
    ${message ? '<div class="error">' + message + '</div>' : ''}
    <form method="POST">
      <div class="form-group">
        <label>Admin Password</label>
        <input type="password" name="password" placeholder="Enter password" required autofocus>
      </div>
      <button type="submit" class="btn">View Submissions</button>
    </form>
  </div>
</body>
</html>`;
  }

  // Dashboard view
  const quizGroups = {};
  for (const row of data) {
    const quiz = row.quiz_name || 'Unknown Quiz';
    if (!quizGroups[quiz]) quizGroups[quiz] = [];
    quizGroups[quiz].push(row);
  }

  let tableHTML = '';

  if (data.length === 0) {
    tableHTML = '<div class="empty">No submissions yet. Waiting for students to upload their responses.</div>';
  } else {
    for (const [quizName, rows] of Object.entries(quizGroups)) {
      tableHTML += `
        <div class="quiz-group">
          <div class="quiz-header">
            <span class="quiz-name">${quizName}</span>
            <span class="quiz-count">${rows.length} submission${rows.length !== 1 ? 's' : ''}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Reg Number</th>
                <th>Submitted At</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>`;

      rows.forEach((row, i) => {
        const time = row.submitted_at
          ? new Date(row.submitted_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
          : 'N/A';
        tableHTML += `
              <tr>
                <td>${i + 1}</td>
                <td><strong>${row.reg_number}</strong></td>
                <td>${time}</td>
                <td><span class="badge">Submitted</span></td>
              </tr>`;
      });

      tableHTML += `
            </tbody>
          </table>
        </div>`;
    }
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Submissions Dashboard</title>
  ${getStyles()}
  <style>
    .dashboard { max-width: 700px; width: 100%; }
    .dashboard h2 { margin-bottom: 5px; }
    .summary {
      display: flex; gap: 15px; margin: 20px 0; flex-wrap: wrap;
    }
    .summary-card {
      background: #f8f9fa; border-radius: 8px; padding: 15px 20px;
      flex: 1; min-width: 120px; text-align: center;
    }
    .summary-card .num { font-size: 28px; font-weight: bold; color: #10ac84; }
    .summary-card .label { font-size: 12px; color: #666; margin-top: 4px; }
    .quiz-group { margin-bottom: 25px; }
    .quiz-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 15px; background: #10ac84; color: white;
      border-radius: 8px 8px 0 0; font-weight: bold;
    }
    .quiz-count {
      background: rgba(255,255,255,0.2); padding: 3px 10px;
      border-radius: 12px; font-size: 13px;
    }
    table {
      width: 100%; border-collapse: collapse;
      background: white; border-radius: 0 0 8px 8px;
      overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }
    th {
      background: #f8f9fa; padding: 10px 15px; text-align: left;
      font-size: 13px; color: #666; border-bottom: 1px solid #eee;
    }
    td {
      padding: 12px 15px; border-bottom: 1px solid #f0f0f0;
      font-size: 14px;
    }
    tr:last-child td { border-bottom: none; }
    tr:hover td { background: #f8fffe; }
    .badge {
      background: #d4f8e8; color: #10ac84; padding: 3px 10px;
      border-radius: 12px; font-size: 12px; font-weight: bold;
    }
    .empty {
      background: #f8f9fa; padding: 40px; text-align: center;
      border-radius: 8px; color: #666; font-size: 15px;
    }
    .refresh-row {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 15px;
    }
    .btn-small {
      padding: 8px 16px; border: none; border-radius: 5px;
      background: #10ac84; color: white; font-size: 13px;
      cursor: pointer; text-decoration: none;
    }
    .btn-small:hover { background: #0e9b76; }
    .btn-outline {
      background: white; color: #10ac84; border: 1px solid #10ac84;
    }
    .btn-outline:hover { background: #f0fff8; }
    .last-updated { font-size: 12px; color: #999; }
  </style>
</head>
<body>
  <div class="card dashboard">
    <h2>Submissions Dashboard</h2>
    <p class="sub">Live view of student submissions</p>

    <div class="summary">
      <div class="summary-card">
        <div class="num">${data.length}</div>
        <div class="label">Total Submissions</div>
      </div>
      <div class="summary-card">
        <div class="num">${Object.keys(quizGroups).length}</div>
        <div class="label">Quizzes</div>
      </div>
      <div class="summary-card">
        <div class="num">${new Set(data.map(d => d.reg_number)).size}</div>
        <div class="label">Unique Students</div>
      </div>
    </div>

    <div class="refresh-row">
      <span class="last-updated">Updated: ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
      <form method="POST" style="display:inline;">
        <input type="hidden" name="password" value="${ADMIN_PASSWORD}">
        <button type="submit" class="btn-small btn-outline">Refresh</button>
      </form>
    </div>

    ${tableHTML}
  </div>
</body>
</html>`;
}

function getStyles() {
  return `<style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: Arial, sans-serif;
      background: linear-gradient(135deg, #1dd1a1 0%, #10ac84 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      background: white;
      border-radius: 10px;
      box-shadow: 0 0 20px rgba(0,0,0,0.1);
      padding: 30px;
      width: 100%;
      text-align: center;
    }
    h2 { color: #10ac84; margin-bottom: 10px; }
    p.sub { color: #666; margin-bottom: 20px; font-size: 14px; }
    .form-group { margin-bottom: 15px; text-align: left; }
    .form-group label { display: block; margin-bottom: 5px; font-weight: bold; font-size: 14px; }
    .form-group input {
      width: 100%; padding: 10px; border: 1px solid #ddd;
      border-radius: 5px; font-size: 16px;
    }
    .btn {
      width: 100%; padding: 12px; border: none; border-radius: 5px;
      background: #10ac84; color: white; font-size: 16px;
      cursor: pointer; margin-top: 10px;
    }
    .btn:hover { background: #0e9b76; }
    .error {
      background: #ffe0e0; color: #ff4757; padding: 10px;
      border-radius: 5px; margin-bottom: 15px; font-size: 14px;
    }
  </style>`;
}
