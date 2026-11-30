// User storage. Uses MongoDB when MONGODB_URI is set (accounts survive
// redeploys), otherwise a local JSON file (fine for local development, but
// Render's disk is wiped on every deploy).
const fs = require('fs');
const crypto = require('crypto');

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();
const newId = () => 'u_' + crypto.randomBytes(8).toString('hex');

function publicUser(u) {
  if (!u) return null;
  const { password, _id, ...rest } = u;
  return rest;
}

function createFileStore(file) {
  let users = [];
  try {
    if (file && fs.existsSync(file)) users = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error('[DB] Could not read users file, starting empty:', err.message);
  }
  const save = () => {
    if (!file) return;
    try { fs.writeFileSync(file, JSON.stringify(users, null, 2), 'utf8'); } catch (err) { console.error('[DB] Could not save users:', err.message); }
  };
  return {
    kind: 'file',
    async findByEmail(email) { return users.find(u => u.email === normalizeEmail(email)) || null; },
    async findById(id) { return users.find(u => u.id === id) || null; },
    async create(data) {
      const email = normalizeEmail(data.email);
      if (users.some(u => u.email === email)) throw Object.assign(new Error('User already exists'), { code: 'DUPLICATE' });
      const user = { id: newId(), createdAt: new Date().toISOString(), company: '', theme: 'dark', ...data, email };
      users.push(user);
      save();
      return user;
    },
    async update(id, changes) {
      const user = users.find(u => u.id === id);
      if (!user) return null;
      Object.assign(user, changes);
      save();
      return user;
    },
    async close() {}
  };
}

async function createMongoStore(uri, dbName = 'meetx') {
  const { MongoClient } = require('mongodb');
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const col = client.db(dbName).collection('users');
  await col.createIndex({ email: 1 }, { unique: true });
  await col.createIndex({ id: 1 }, { unique: true });
  await col.createIndex({ googleId: 1 }, { unique: true, sparse: true });
  return {
    kind: 'mongodb',
    async findByEmail(email) { return col.findOne({ email: normalizeEmail(email) }); },
    async findById(id) { return col.findOne({ id }); },
    async create(data) {
      const user = { id: newId(), createdAt: new Date().toISOString(), company: '', theme: 'dark', ...data, email: normalizeEmail(data.email) };
      try {
        await col.insertOne(user);
      } catch (err) {
        if (err.code === 11000) throw Object.assign(new Error('User already exists'), { code: 'DUPLICATE' });
        throw err;
      }
      return user;
    },
    async update(id, changes) {
      return col.findOneAndUpdate({ id }, { $set: changes }, { returnDocument: 'after' });
    },
    async close() { await client.close(); }
  };
}

async function createUserStore({ uri, file } = {}) {
  if (uri) {
    try {
      const store = await createMongoStore(uri);
      console.log('[DB] Connected to MongoDB');
      return store;
    } catch (err) {
      console.error('[DB] MongoDB connection failed, falling back to file storage:', err.message);
    }
  } else {
    console.warn('[DB] MONGODB_URI not set: using a local JSON file. Accounts are lost when Render redeploys.');
  }
  return createFileStore(file);
}

module.exports = { createUserStore, createFileStore, normalizeEmail, publicUser };
