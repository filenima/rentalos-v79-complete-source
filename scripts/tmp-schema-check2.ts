import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'fs';

const db = new DatabaseSync('/home/z/my-project/db/custom.db', { readOnly: true });
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r: any) => r.name);

const schema = readFileSync('prisma/schema.prisma', 'utf8');
const models = [...schema.matchAll(/^model (\w+) \{/gm)].map(m => m[1]);
console.log('schema models:', models.length, '| db tables:', tables.length);

const missingTables = models.filter(m => !tables.includes(m));
console.log('MISSING TABLES in DB:', JSON.stringify(missingTables));
const extraTables = tables.filter(t => !models.includes(t) && !t.startsWith('_prisma') && !t.startsWith('sqlite'));
console.log('EXTRA TABLES in DB:', JSON.stringify(extraTables.slice(0, 30)));
