#!/usr/bin/env node
// Make, check and revoke private CV links for faggian.dev.
//
// How the links work: index.html holds the CV encrypted with one content key.
// Each link has its own "slot" in index.html: the content key and the link's
// name, encrypted with a key derived from that link's code. A link looks like
// https://faggian.dev/r/<name>#k=<code>. The code is never sent to the server
// (it sits after the #), and the page moves the address bar to /r/<name>, so
// Cloudflare Web Analytics counts each link's visits under its own path.
//
// The codes are never stored in this repo. Link names are only readable with
// a code, so this script keeps a list of the names you make, with a note on who
// each one is for, in private/cv-links.csv, which git ignores.
//
// Usage (Node 18 or later, no installs):
//   node tools/cv-link.mjs add <name> [--note "who it's for"] [--keep-link] [--with-code]
//   node tools/cv-link.mjs check            # paste a link or code, see which name it opens
//   node tools/cv-link.mjs revoke           # paste a link or code, remove its slot
//   node tools/cv-link.mjs count            # how many links the page holds
//   node tools/cv-link.mjs list             # the names in private/cv-links.csv
//
// "add" asks for any link or code that already works, to unlock the content
// key, then makes a new code, adds the slot to index.html and prints the link.
// --with-code asks for the new link's code instead of making one, for putting
// back a link that was already handed out. --keep-link also saves the full link
// in private/cv-links.csv, which stays on this machine only.
// After add or revoke, commit index.html and push for the change to go live.

import {readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = join(ROOT, 'index.html');
const LIST = join(ROOT, 'private', 'cv-links.csv');
const SITE = 'https://faggian.dev';
const NAME_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;

const b64 = bytes => Buffer.from(bytes).toString('base64');
const unb64 = s => Uint8Array.from(Buffer.from(s, 'base64'));
const enc = new TextEncoder(), dec = new TextDecoder();

function die(msg) { console.error(msg); process.exit(1); }

function readPage() {
  const html = readFileSync(PAGE, 'utf8');
  const m = html.match(/const D=(\{.*?\});/s);
  if (!m || html.split('const D=').length !== 2) die('Could not find the encrypted CV block (const D=...) in index.html.');
  return {html, raw: m[1], D: JSON.parse(m[1])};
}

function writePage({html, raw}, D) {
  const next = JSON.stringify(D);
  writeFileSync(PAGE, html.replace('const D=' + raw + ';', () => 'const D=' + next + ';'));
}

// Accept a whole link, the part after #k=, or a bare code, as the page does.
function toCode(input) {
  let s = input.trim();
  const i = s.indexOf('#k=');
  if (i >= 0) s = s.slice(i + 3);
  try { s = decodeURIComponent(s); } catch { /* use as typed */ }
  return s.trim();
}

async function slotKey(code, salt, n, usage) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: n, hash: 'SHA-256'},
    base, {name: 'AES-GCM', length: 256}, false, [usage]);
}

// Same search the page does: try the code against every slot.
async function open(D, code) {
  for (const [index, slot] of D.slots.entries()) {
    const key = await slotKey(code, unb64(slot.s), D.n, 'decrypt');
    try {
      const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(slot.i)}, key, unb64(slot.c));
      return {index, ...JSON.parse(dec.decode(pt))};
    } catch { /* not this slot */ }
  }
  return null;
}

async function makeSlot(D, code, payload) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await slotKey(code, salt, D.n, 'encrypt');
  const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, enc.encode(JSON.stringify(payload)));
  return {s: b64(salt), i: b64(iv), c: b64(new Uint8Array(ct))};
}

// Read a line without echoing it, so codes stay off the screen and out of shell history.
// When input is piped in, each question takes the next line.
let piped = null;
function ask(prompt) {
  if (process.env.CV_CODE && prompt.startsWith('Existing')) return Promise.resolve(process.env.CV_CODE);
  process.stderr.write(prompt);
  const stdin = process.stdin;
  if (!stdin.isTTY) {
    piped ??= new Promise(resolve => {
      let buf = '';
      stdin.setEncoding('utf8');
      stdin.on('data', d => { buf += d; });
      stdin.on('end', () => resolve(buf.split('\n')));
    });
    return piped.then(lines => { process.stderr.write('\n'); return lines.shift() || ''; });
  }
  return new Promise(resolve => {
    let buf = '';
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
    const onData = ch => {
      for (const c of ch) {
        if (c === '\r' || c === '\n') {
          stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData);
          process.stderr.write('\n'); resolve(buf); return;
        }
        if (c === '\u0003') { process.stderr.write('\n'); process.exit(130); }
        if (c === '\u007f') buf = buf.slice(0, -1); else buf += c;
      }
    };
    stdin.on('data', onData);
  });
}

function readList() {
  if (!existsSync(LIST)) return [];
  return readFileSync(LIST, 'utf8').split('\n').slice(1).filter(Boolean).map(l => {
    const [date, name, note, link] = parseCsvLine(l);
    return {date, name, note, link};
  });
}

function parseCsvLine(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out;
}

const csv = v => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;

function addToList(row) {
  mkdirSync(dirname(LIST), {recursive: true});
  if (!existsSync(LIST)) writeFileSync(LIST, 'date,name,note,link\n');
  appendFileSync(LIST, [row.date, row.name, row.note, row.link].map(v => csv(v || '')).join(',') + '\n');
}

function flag(args, name) { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; }
function option(args, name) { const i = args.indexOf(name); if (i < 0) return ''; const v = args[i + 1] || ''; args.splice(i, 2); return v; }

async function main() {
  const args = process.argv.slice(2);
  const cmd = args.shift();
  const page = readPage();
  const {D} = page;

  if (cmd === 'count') {
    console.log(`index.html holds ${D.slots.length} CV link${D.slots.length === 1 ? '' : 's'}.`);
    return;
  }

  if (cmd === 'list') {
    const rows = readList();
    if (!rows.length) { console.log('No links recorded in private/cv-links.csv yet.'); return; }
    for (const r of rows) console.log(`${r.date}  /r/${r.name}  ${r.note}${r.link ? '  ' + r.link : ''}`);
    console.log(`\nindex.html holds ${D.slots.length} links, and ${rows.length} of them ${rows.length === 1 ? 'is' : 'are'} recorded here.`);
    return;
  }

  if (cmd === 'check' || cmd === 'revoke') {
    const code = toCode(await ask('Link or code: '));
    const hit = await open(D, code);
    if (!hit) { console.log('That code does not open any link in index.html.'); return; }
    if (cmd === 'check') { console.log(`That code opens /r/${hit.s}.`); return; }
    D.slots.splice(hit.index, 1);
    writePage(page, D);
    console.log(`Removed /r/${hit.s}. Commit and push index.html for it to stop working on the live site.`);
    return;
  }

  if (cmd === 'add') {
    const note = option(args, '--note');
    const keepLink = flag(args, '--keep-link');
    const withCode = flag(args, '--with-code');
    const name = (args.shift() || '').toLowerCase();
    if (!NAME_RE.test(name)) die('Give the link a short name: lower-case letters, digits or dashes, like r6 or acme-recruiter.');
    if (readList().some(r => r.name === name)) die(`/r/${name} is already in private/cv-links.csv. Pick another name.`);

    const existing = toCode(await ask('Existing link or code (to unlock the CV key): '));
    const unlocked = await open(D, existing);
    if (!unlocked) die('That code does not open any link in index.html, so the CV key could not be unlocked.');

    let code;
    if (withCode) {
      code = toCode(await ask(`Code for /r/${name}: `));
      if (await open(D, code)) die('That code already opens a link in index.html.');
    } else {
      code = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url');
    }

    D.slots.push(await makeSlot(D, code, {k: unlocked.k, s: name, v: unlocked.v || 0}));

    // Check the new slot opens with the new code before saving anything.
    const back = await open(D, code);
    if (!back || back.s !== name || back.k !== unlocked.k) die('The new link did not check out, so nothing was changed.');
    writePage(page, D);

    const link = `${SITE}/r/${name}#k=${encodeURIComponent(code)}`;
    addToList({date: new Date().toISOString().slice(0, 10), name, note, link: keepLink ? link : ''});
    console.log(`\nAdded /r/${name}. Its link (shown once${keepLink ? ', also saved in private/cv-links.csv' : ''}):\n\n  ${link}\n`);
    console.log('Commit and push index.html for the link to work on the live site.');
    return;
  }

  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
}

main().catch(e => die(e.message || String(e)));
