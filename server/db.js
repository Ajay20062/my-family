// One small data layer with two drivers:
//   - MongoDB, when MONGODB_URI is set
//   - NeDB (embedded, file-based, MongoDB-like queries) otherwise, so no setup is needed
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import Datastore from '@seald-io/nedb';
import { MongoClient } from 'mongodb';

const NAMES = [
  'users',
  'families',
  'events',
  'tasks',
  'shopping',
  'messages',
  'photos',
  'locations',
];
const UNIQUE = { users: 'email', families: 'code' };

function mongoCollection(col) {
  return {
    find: (query, sort = {}, limit = 0) => col.find(query).sort(sort).limit(limit).toArray(),
    findOne: (query) => col.findOne(query),
    insert: async (doc) => {
      const full = { _id: randomUUID(), ...doc };
      await col.insertOne(full);
      return full;
    },
    update: async (query, set) => (await col.updateMany(query, { $set: set })).matchedCount,
    upsert: (query, doc) => col.replaceOne(query, doc, { upsert: true }),
    remove: async (query) => (await col.deleteMany(query)).deletedCount,
  };
}

function nedbCollection(store) {
  return {
    find: (query, sort = {}, limit = 0) => {
      const cursor = store.findAsync(query).sort(sort);
      return limit ? cursor.limit(limit) : cursor;
    },
    findOne: (query) => store.findOneAsync(query),
    insert: (doc) => store.insertAsync({ _id: randomUUID(), ...doc }),
    update: async (query, set) =>
      (await store.updateAsync(query, { $set: set }, { multi: true })).numAffected,
    upsert: (query, doc) => store.updateAsync(query, doc, { upsert: true }),
    remove: (query) => store.removeAsync(query, { multi: true }),
  };
}

export async function openDatabase({ mongoUri, dataDir }) {
  const db = {};
  if (mongoUri) {
    const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 5000 });
    await client.connect();
    const database = client.db();
    for (const name of NAMES) {
      const col = database.collection(name);
      if (UNIQUE[name]) await col.createIndex({ [UNIQUE[name]]: 1 }, { unique: true });
      db[name] = mongoCollection(col);
    }
    db.close = () => client.close();
    db.kind = 'MongoDB';
  } else {
    for (const name of NAMES) {
      const store = new Datastore({ filename: path.join(dataDir, `${name}.db`) });
      await store.loadDatabaseAsync();
      if (UNIQUE[name]) await store.ensureIndexAsync({ fieldName: UNIQUE[name], unique: true });
      db[name] = nedbCollection(store);
    }
    db.close = async () => {};
    db.kind = 'embedded file database';
  }
  return db;
}
