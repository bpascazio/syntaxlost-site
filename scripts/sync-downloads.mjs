import fs from 'node:fs';
import path from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'vendor/coding-agent-tutorial');
const dest = path.join(root, 'public/downloads/coding-agent');

const include = [
  'index.html',
  'agent.py',
  'requirements.txt',
  'test_agent_offline.py',
  'README.md',
  'chapters',
  'extras',
  'tests',
  'tools',
];

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
for (const name of include) {
  fs.cpSync(path.join(src, name), path.join(dest, name), { recursive: true });
}

fs.mkdirSync(path.join(root, 'public/scripts'), { recursive: true });
fs.copyFileSync(path.join(src, 'tools/app.js'), path.join(root, 'public/scripts/tutorial.js'));

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (!entry.name.endsWith('.zip')) files.push(full);
  }
}
walk(dest);
files.sort();

function dosStamp(date) {
  const time =
    (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

const stamp = dosStamp(new Date());
const parts = [];
const centrals = [];
let offset = 0;

for (const file of files) {
  const data = fs.readFileSync(file);
  const compressed = deflateRawSync(data);
  const method = compressed.length < data.length ? 8 : 0;
  const payload = method === 8 ? compressed : data;
  const rel = path.posix.join(
    'coding-agent-tutorial',
    path.relative(dest, file).split(path.sep).join('/'),
  );
  const name = Buffer.from(rel);
  const crc = crc32(data) >>> 0;

  const local = Buffer.alloc(30 + name.length);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(method, 8);
  local.writeUInt16LE(stamp.time, 10);
  local.writeUInt16LE(stamp.day, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(payload.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(name.length, 26);
  name.copy(local, 30);

  const central = Buffer.alloc(46 + name.length);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(method, 10);
  central.writeUInt16LE(stamp.time, 12);
  central.writeUInt16LE(stamp.day, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(payload.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(offset, 42);
  name.copy(central, 46);

  parts.push(local, payload);
  centrals.push(central);
  offset += local.length + payload.length;
}

const directory = Buffer.concat(centrals);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(centrals.length, 8);
end.writeUInt16LE(centrals.length, 10);
end.writeUInt32LE(directory.length, 12);
end.writeUInt32LE(offset, 16);

const zipPath = path.join(dest, 'coding-agent-tutorial.zip');
fs.writeFileSync(zipPath, Buffer.concat([...parts, directory, end]));
console.log(`synced downloads (${files.length} files, zip ${fs.statSync(zipPath).size} bytes)`);
