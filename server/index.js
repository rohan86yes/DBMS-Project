const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// --- USERS API ---
app.get('/api/users', (req, res) => {
  const users = db.prepare('SELECT * FROM Users').all();
  res.json(users);
});

// --- FOLDERS API ---
app.get('/api/folders', (req, res) => {
  const folders = db.prepare('SELECT * FROM Folders').all();
  res.json(folders);
});

app.post('/api/folders', (req, res) => {
  const { name, owner_id, parent_folder_id } = req.body;
  const insert = db.prepare('INSERT INTO Folders (name, owner_id, parent_folder_id) VALUES (?, ?, ?)');
  const info = insert.run(name, owner_id, parent_folder_id || null);
  const newFolder = db.prepare('SELECT * FROM Folders WHERE folder_id = ?').get(info.lastInsertRowid);
  res.json(newFolder);
});

// --- NOTES API ---
app.get('/api/notes', (req, res) => {
  const { user_id } = req.query;
  if (user_id) {
    // Get notes owned by user OR notes shared with user
    const notes = db.prepare(`
      SELECT DISTINCT n.* FROM Notes n
      LEFT JOIN Permissions p ON n.note_id = p.note_id
      WHERE n.owner_id = ? OR p.user_id = ?
    `).all(user_id, user_id);
    res.json(notes);
  } else {
    const notes = db.prepare('SELECT * FROM Notes').all();
    res.json(notes);
  }
});

app.get('/api/notes/:id', (req, res) => {
  const { user_id } = req.query;
  const note = db.prepare('SELECT * FROM Notes WHERE note_id = ?').get(req.params.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });
  
  let role = 'none';
  if (user_id) {
    if (note.owner_id == user_id) {
      role = 'owner';
    } else {
      const perm = db.prepare('SELECT role FROM Permissions WHERE note_id = ? AND user_id = ?').get(req.params.id, user_id);
      if (perm) role = perm.role;
    }
  }
  
  const versions = db.prepare('SELECT * FROM Note_Versions WHERE note_id = ? ORDER BY created_at DESC').all(req.params.id);
  res.json({ ...note, content: versions.length ? versions[0].content : '', versions, role });
});

app.post('/api/notes', (req, res) => {
  const { title, owner_id, folder_id, content } = req.body;
  const insertNote = db.prepare('INSERT INTO Notes (title, owner_id, folder_id) VALUES (?, ?, ?)');
  const info = insertNote.run(title, owner_id, folder_id || null);
  const noteId = info.lastInsertRowid;
  
  if (content !== undefined) {
    const insertVersion = db.prepare('INSERT INTO Note_Versions (note_id, content) VALUES (?, ?)');
    insertVersion.run(noteId, content);
  }
  
  const newNote = db.prepare('SELECT * FROM Notes WHERE note_id = ?').get(noteId);
  res.json({ ...newNote, content: content || '' });
});

app.put('/api/notes/:id', (req, res) => {
  const { title, folder_id, content } = req.body;
  const noteId = req.params.id;
  
  db.prepare('UPDATE Notes SET title = ?, folder_id = ? WHERE note_id = ?').run(title, folder_id || null, noteId);
  
  if (content !== undefined) {
    const insertVersion = db.prepare('INSERT INTO Note_Versions (note_id, content) VALUES (?, ?)');
    insertVersion.run(noteId, content);
  }
  
  res.json({ success: true });
});

app.delete('/api/notes/:id', (req, res) => {
  const noteId = req.params.id;
  // Manual cascade delete to maintain referential integrity
  db.prepare('DELETE FROM Note_Versions WHERE note_id = ?').run(noteId);
  db.prepare('DELETE FROM Permissions WHERE note_id = ?').run(noteId);
  db.prepare('DELETE FROM Note_Tags WHERE note_id = ?').run(noteId);
  db.prepare('DELETE FROM Comments WHERE note_id = ?').run(noteId);
  db.prepare('DELETE FROM Notes WHERE note_id = ?').run(noteId);
  
  res.json({ success: true });
});

app.post('/api/notes/:id/share', (req, res) => {
  const noteId = req.params.id;
  const { user_id, role } = req.body; // role: viewer, editor, admin
  
  // Insert or Replace (if using standard sqlite, we can use INSERT OR REPLACE if PK is matched)
  // Our permissions table has PK (note_id, user_id)
  const stmt = db.prepare(`
    INSERT INTO Permissions (note_id, user_id, role) 
    VALUES (?, ?, ?) 
    ON CONFLICT(note_id, user_id) DO UPDATE SET role=excluded.role
  `);
  stmt.run(noteId, user_id, role);
  res.json({ success: true });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
