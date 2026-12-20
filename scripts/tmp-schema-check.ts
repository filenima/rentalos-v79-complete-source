// Compare schema.prisma BlogPost model vs actual DB columns
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'fs';

const db = new DatabaseSync('/home/z/my-project/db/custom.db', { readOnly: true });
const actual = db.prepare('PRAGMA table_info(BlogPost)').all().map(c => c.name);

const schema = readFileSync('prisma/schema.prisma', 'utf8');
const m = schema.match(/model BlogPost \{([\s\S]*?)\n\}/);
const cols: string[] = [];
if (m) {
  for (const line of m[1].split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('//') || t.startsWith('@@')) continue;
    const name = t.split(/\s+/)[0];
    if (name && !name.startsWith('@')) cols.push(name);
  }
}
const missingInDb = cols.filter(c => !actual.includes(c));
const extraInDb = actual.filter(c => !cols.includes(c));
console.log('schema cols:', cols.length, '| db cols:', actual.length);
console.log('MISSING IN DB (need db push):', JSON.stringify(missingInDb));
console.log('EXTRA IN DB:', JSON.stringify(extraInDb));

// check critical tables exist
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r: any) => r.name);
const critical = ['User', 'RentalListing', 'RentalReservation', 'SiteSettings', 'HeroMedia', 'Theme', 'AgencyPartner', 'Lead', 'Subscription', 'LicenseKey'];
critical.forEach(t => console.log(t + ':', tables.includes(t) ? 'EXISTS' : 'MISSING'));
