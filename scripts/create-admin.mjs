// Creates the SQL to add (or reset) an admin account.
// Usage (on your PC, in the project folder):
//   node scripts/create-admin.mjs
// It asks for e-mail, name and password, then writes "create-admin.sql".
// Run that file on D1, then DELETE it (it contains the password hash).

import { createInterface } from 'node:readline';
import { writeFile } from 'node:fs/promises';
import { hashPassword, passwordProblem } from '../functions/_lib/auth.js';

// One reader for all questions. Password answers are shown as stars.
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: Boolean(process.stdin.isTTY) });
rl.setPrompt('');
let hideAnswer = false;
const write = rl._writeToOutput?.bind(rl);
if (write) {
  rl._writeToOutput = (text) => {
    if (hideAnswer) write(text.replace(/[^\r\n]/g, '*'));
    else write(text);
  };
}

const lines = rl[Symbol.asyncIterator]();

async function ask(question, hidden = false) {
  process.stdout.write(question);
  hideAnswer = hidden;
  const { value } = await lines.next();
  hideAnswer = false;
  if (hidden || !process.stdin.isTTY) process.stdout.write('\n');
  return String(value ?? '').trim();
}

const sql = (value) => `'${String(value).replace(/'/g, "''")}'`;

const email = (await ask('E-mail de l’administrateur : ')).toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('E-mail invalide.');
  rl.close();
  process.exit(1);
}
const name = await ask('Nom affiché : ');
const password = await ask('Mot de passe (10 caractères minimum, lettres et chiffres) : ', true);
const problem = passwordProblem(password);
if (problem) {
  console.error(problem);
  rl.close();
  process.exit(1);
}
const confirm = await ask('Répétez le mot de passe : ', true);
if (confirm !== password) {
  console.error('Les deux mots de passe sont différents.');
  rl.close();
  process.exit(1);
}

const hash = await hashPassword(password);
const now = new Date().toISOString();
const id = crypto.randomUUID();
const content = `-- Admin account for ${email}. Delete this file after use.
INSERT INTO admin_users (id, email, name, password_hash, created_at, updated_at)
VALUES (${sql(id)}, ${sql(email)}, ${sql(name || email)}, ${sql(hash)}, ${sql(now)}, ${sql(now)})
ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, name = excluded.name, updated_at = excluded.updated_at;
`;

rl.close();
await writeFile('create-admin.sql', content, 'utf8');
console.log('\nFichier "create-admin.sql" créé.');
console.log('Lancez : npx wrangler d1 execute clinique-content --remote --file=create-admin.sql');
console.log('Puis supprimez create-admin.sql.');
