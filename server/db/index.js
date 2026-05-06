const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new Database(dbPath, { verbose: console.log });

// Enable foreign keys
db.pragma('foreign_keys = ON');

function initDb() {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  
  db.exec(schema);
  console.log('Database initialized with schema.');

  // Insert mock users if none exist
  const userCount = db.prepare('SELECT COUNT(*) as count FROM Users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare('INSERT INTO Users (name, email) VALUES (?, ?)');
    insertUser.run('Alice', 'alice@example.com');
    insertUser.run('Bob', 'bob@example.com');
    insertUser.run('Charlie', 'charlie@example.com');
    console.log('Inserted default mock users: Alice, Bob, Charlie.');
  }
}

initDb();

module.exports = db;
