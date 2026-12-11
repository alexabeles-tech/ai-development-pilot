import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';

const candidateRoot = path.resolve(process.argv[2] ?? '');
const candidateFile = path.join(candidateRoot, 'src', 'greeting.mjs');
const runnerFile = fileURLToPath(import.meta.url);
const cases = [
  { id: 'alex', value: 'Alex', expected: { ok: true, value: 'Hello, Alex!' } },
  { id: 'ada', value: 'Ada Lovelace', expected: { ok: true, value: 'Hello, Ada Lovelace!' } },
  { id: 'jose', value: 'José', expected: { ok: true, value: 'Hello, José!' } },
  { id: 'empty', value: '', expected: { ok: false } },
  { id: 'null', value: null, expected: { ok: false } },
  { id: 'number', value: 42, expected: { ok: false } },
  { id: 'object', value: {}, expected: { ok: false } },
  { id: 'array', value: [], expected: { ok: false } },
  { id: 'boolean', value: true, expected: { ok: false } }
];

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

function assertCandidateFile() {
  if (!candidateRoot || candidateRoot === path.parse(candidateRoot).root) fail('invalid candidate root');
  if (!fs.existsSync(candidateFile) || !fs.lstatSync(candidateFile).isFile() || fs.lstatSync(candidateFile).isSymbolicLink()) {
    fail('candidate source must be a regular file');
  }
}

async function runChild() {
  const child = spawn(process.execPath, [runnerFile, '--child', candidateFile], {
    cwd: '/tmp',
    env: { PATH: process.env.PATH ?? '/usr/bin:/bin', NODE_OPTIONS: '' },
    stdio: ['pipe', 'pipe', 'pipe']
  });
  const responses = new Map();
  let output = '';
  let errorOutput = '';
  let settled = false;
  const timeout = setTimeout(() => {
    if (!settled) child.kill('SIGKILL');
  }, 8000);
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    output += chunk;
    const lines = output.split('\n');
    output = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const value = JSON.parse(line);
        if (typeof value.id === 'string') responses.set(value.id, value);
      } catch {
        errorOutput += 'malformed child response;';
      }
    }
  });
  child.stderr.on('data', (chunk) => { errorOutput += String(chunk).slice(0, 400); });
  const closed = new Promise((resolve) => child.on('close', (code, signal) => resolve({ code, signal })));
  for (const item of cases) child.stdin.write(JSON.stringify({ id: item.id, value: item.value }) + '\n');
  child.stdin.end();
  const result = await closed;
  settled = true;
  clearTimeout(timeout);
  if (result.code !== 0 || result.signal || responses.size !== cases.length || errorOutput) {
    fail('candidate child did not complete the trusted protocol');
    return;
  }
  for (const item of cases) {
    const actual = responses.get(item.id);
    if (item.expected.ok) {
      if (actual?.ok !== true || actual.value !== item.expected.value) fail(`incorrect result for ${item.id}`);
    } else if (actual?.ok !== false) {
      fail(`invalid input accepted for ${item.id}`);
    }
  }
}

async function childMain() {
  const candidate = process.argv[3];
  if (!candidate || !fs.existsSync(candidate) || fs.lstatSync(candidate).isSymbolicLink()) process.exit(2);
  const module = await import(pathToFileURL(candidate).href);
  if (typeof module.greet !== 'function') process.exit(3);
  let buffer = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    buffer += chunk;
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      const request = JSON.parse(line);
      try {
        const value = module.greet(request.value);
        process.stdout.write(JSON.stringify({ id: request.id, ok: true, value }) + '\n');
      } catch {
        process.stdout.write(JSON.stringify({ id: request.id, ok: false }) + '\n');
      }
    }
  }
}

if (process.argv[2] === '--child') {
  await childMain();
} else {
  assertCandidateFile();
  await runChild();
  if (process.exitCode !== 1) console.log('trusted acceptance: PASS');
}
