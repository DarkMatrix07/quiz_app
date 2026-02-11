import { createClient } from '@supabase/supabase-js';
import JSZip from 'jszip';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Di@190207';

export default async function handler(req, res) {
  // Show password page on GET
  if (req.method === 'GET') {
    return res.status(200).send(getPasswordPage());
  }

  // Handle password submission on POST
  if (req.method === 'POST') {
    const { password, quiz } = req.body;

    if (!password || password !== ADMIN_PASSWORD) {
      return res.status(401).send(getPasswordPage('Incorrect password. Try again.'));
    }

    try {
      let query = supabase
        .from('responses')
        .select('*')
        .order('created_at', { ascending: true });

      if (quiz) {
        query = query.eq('quiz_name', quiz);
      }

      const { data, error } = await query;

      if (error) {
        return res.status(500).send(getPasswordPage('Database error. Try again.'));
      }

      if (!data || data.length === 0) {
        return res.status(200).send(getPasswordPage('No responses found.'));
      }

      const zip = new JSZip();
      for (const row of data) {
        zip.file(row.file_name, row.response_data);
      }

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
      const zipName = quiz
        ? quiz.replace(/[^a-z0-9]/gi, '_') + '_responses.zip'
        : 'all_responses.zip';

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);
      return res.status(200).send(zipBuffer);

    } catch (err) {
      console.error('Server error:', err);
      return res.status(500).send(getPasswordPage('Server error. Try again.'));
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

function getPasswordPage(message = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Download Responses</title>
  <style>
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
      padding: 40px;
      max-width: 400px;
      width: 100%;
      text-align: center;
    }
    h2 { color: #10ac84; margin-bottom: 10px; }
    p.sub { color: #666; margin-bottom: 25px; font-size: 14px; }
    .form-group { margin-bottom: 15px; text-align: left; }
    .form-group label { display: block; margin-bottom: 5px; font-weight: bold; font-size: 14px; }
    .form-group input {
      width: 100%; padding: 10px; border: 1px solid #ddd;
      border-radius: 5px; font-size: 16px;
    }
    .form-group small { color: #666; font-size: 12px; }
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
  </style>
</head>
<body>
  <div class="card">
    <h2>Download Responses</h2>
    <p class="sub">Enter admin password to download all response files as ZIP</p>
    ${message ? '<div class="error">' + message + '</div>' : ''}
    <form method="POST">
      <div class="form-group">
        <label>Admin Password</label>
        <input type="password" name="password" placeholder="Enter password" required autofocus>
      </div>
      <div class="form-group">
        <label>Quiz Name (optional)</label>
        <input type="text" name="quiz" placeholder="Leave empty to download all">
        <small>Filter by specific quiz name</small>
      </div>
      <button type="submit" class="btn">Download All Responses</button>
    </form>
  </div>
</body>
</html>`;
}
