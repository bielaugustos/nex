import { DatabaseSync } from 'node:sqlite';
import { chmodSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const TABLES = new Set(['devices', 'invites', 'sessions', 'reminders', 'deliveryEvents']);

export function openPushStore(filename) {
  if (!filename) throw new Error('Informe o caminho da base SQLite.');
  if (filename !== ':memory:') {
    filename = resolve(filename);
    mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
    try {
      chmodSync(dirname(filename), 0o700);
    } catch {
      // Algumas plataformas não oferecem chmod.
    }
  }

  const db = new DatabaseSync(filename);
  try {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
    db.exec(`
      CREATE TABLE IF NOT EXISTS push_records (
        kind TEXT NOT NULL,
        key TEXT NOT NULL,
        payload TEXT NOT NULL,
        PRIMARY KEY (kind, key)
      );
      CREATE INDEX IF NOT EXISTS push_records_kind ON push_records (kind);
    `);
    if (filename !== ':memory:' && existsSync(filename)) {
      try {
        chmodSync(filename, 0o600);
      } catch {
        // Algumas plataformas não oferecem chmod.
      }
    }
  } catch (error) {
    db.close();
    throw error;
  }

  const read = db.prepare('SELECT payload FROM push_records WHERE kind = ? AND key = ?');
  const write = db.prepare(`
    INSERT INTO push_records (kind, key, payload)
    VALUES (?, ?, ?)
    ON CONFLICT(kind, key) DO UPDATE SET payload = excluded.payload
  `);
  const remove = db.prepare('DELETE FROM push_records WHERE kind = ? AND key = ?');
  const all = db.prepare('SELECT key, payload FROM push_records WHERE kind = ?');

  function table(kind) {
    if (!TABLES.has(kind)) throw new Error('Tabela inválida.');
    return {
      get(key) {
        const row = read.get(kind, key);
        return row ? JSON.parse(row.payload) : undefined;
      },
      set(key, value) {
        write.run(kind, key, JSON.stringify(value));
        return this;
      },
      delete(key) {
        return remove.run(kind, key).changes > 0;
      },
      get size() {
        return all.all(kind).length;
      },
      entries() {
        return all.all(kind)
          .map((row) => [row.key, JSON.parse(row.payload)])[Symbol.iterator]();
      },
      [Symbol.iterator]() {
        return this.entries();
      },
    };
  }

  const devices = table('devices');
  const invites = table('invites');
  const sessions = table('sessions');
  const reminders = table('reminders');
  const deliveryEvents = table('deliveryEvents');

  function expire(now = Date.now()) {
    let deleted = 0;
    for (const kind of ['invites', 'sessions']) {
      const records = table(kind);
      for (const [key, value] of records) {
        const expiry = value?.expiry ?? value?.expiresAt;
        if (!Number.isFinite(expiry) || expiry <= now) {
          deleted += remove.run(kind, key).changes;
        }
      }
    }
    return deleted;
  }

  function close() {
    db.close();
  }

  return { devices, invites, sessions, reminders, deliveryEvents, expire, close };
}
