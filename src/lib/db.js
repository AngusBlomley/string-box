import fs from 'fs';
import path from 'path';
import { createClient } from '@libsql/client';

// Orders are stored in SQLite through libSQL. With no DATABASE_URL it is a
// file on this machine; set DATABASE_URL (and DATABASE_AUTH_TOKEN) to a hosted
// libSQL database such as Turso and the same code runs on any serverless host.
const SCHEMA = [
    'CREATE TABLE IF NOT EXISTS orders (',
    '  ref TEXT PRIMARY KEY, token TEXT NOT NULL, status TEXT NOT NULL,',
    '  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,',
    '  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT,',
    '  method TEXT NOT NULL, address_line1 TEXT, address_line2 TEXT, city TEXT, postcode TEXT,',
    '  racquets INTEGER NOT NULL, racquet_model TEXT, string_type TEXT NOT NULL,',
    '  tension INTEGER NOT NULL, pattern TEXT NOT NULL, notes TEXT,',
    '  string_pence INTEGER NOT NULL, postage_pence INTEGER NOT NULL, total_pence INTEGER NOT NULL,',
    '  courier TEXT, tracking_number TEXT, paid_at TEXT,',
    '  promo_code TEXT, discount_pence INTEGER NOT NULL DEFAULT 0, scheduled_date TEXT, paid_via TEXT,',
    '  multi_discount_pence INTEGER NOT NULL DEFAULT 0, marketing_opt_in INTEGER NOT NULL DEFAULT 0, reminder_sent_at TEXT, heard_from TEXT',
    ');',
    'CREATE TABLE IF NOT EXISTS events (',
    '  id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL, status TEXT NOT NULL, at TEXT NOT NULL',
    ');',
    'CREATE TABLE IF NOT EXISTS outbox (',
    '  id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, to_addr TEXT NOT NULL,',
    '  subject TEXT NOT NULL, body TEXT NOT NULL, ref TEXT, delivery TEXT NOT NULL, html TEXT',
    ');',
    'CREATE TABLE IF NOT EXISTS unsubscribed (email TEXT PRIMARY KEY, at TEXT NOT NULL);',
].join('\n');

// Columns added after the first version, as 'table column definition';
// skipped when already present.
const LATER_COLUMNS = [
    'orders promo_code TEXT', 'orders discount_pence INTEGER NOT NULL DEFAULT 0', 'orders scheduled_date TEXT', 'orders paid_via TEXT',
    'orders multi_discount_pence INTEGER NOT NULL DEFAULT 0',
    'outbox html TEXT',
    'orders marketing_opt_in INTEGER NOT NULL DEFAULT 0', 'orders reminder_sent_at TEXT',
    'orders heard_from TEXT',
];

function databaseUrl() {
    if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
    let file = process.env.STRINGBOX_DB;
    if (!file) {
        const dir = path.join(process.cwd(), '.data');
        fs.mkdirSync(dir, { recursive: true });
        file = path.join(dir, 'stringbox.db');
    }
    return 'file:' + file;
}

function connect() {
    const url = databaseUrl();
    const state = globalThis.__stringboxDb;
    if (state && state.url === url) return state;
    const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
    const ready = (async () => {
        await client.executeMultiple(SCHEMA);
        for (const column of LATER_COLUMNS) {
            try {
                const [table, ...definition] = column.split(' ');
                await client.execute('ALTER TABLE ' + table + ' ADD COLUMN ' + definition.join(' '));
            } catch (err) {
                if (!/duplicate column/i.test(String(err && err.message))) throw err;
            }
        }
    })();
    globalThis.__stringboxDb = { url, client, ready };
    return globalThis.__stringboxDb;
}

function plainRows(result) {
    return result.rows.map((row) => Object.fromEntries(result.columns.map((column, i) => [column, row[i]])));
}

async function execute(sql, args) {
    const { client, ready } = connect();
    await ready;
    return client.execute({ sql, args });
}

// db.prepare(sql).all(...) / .get(...) / .run(...), each returning a promise.
export function getDb() {
    return {
        prepare(sql) {
            return {
                all: async (...args) => plainRows(await execute(sql, args)),
                get: async (...args) => plainRows(await execute(sql, args))[0],
                run: async (...args) => ({ changes: (await execute(sql, args)).rowsAffected }),
            };
        },
    };
}
