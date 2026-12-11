import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';

const candidateRoot = path.resolve(process.argv[2] ?? '');
const candidateFile = path.join(candidateRoot, 'src', 'greeting.mjs');
const runnerFile = fileURLToPath(import.meta.url);
const baseCases = [
  { id: 'alex', value: 'Alex', expected: { ok: true, value: 'Hello, Alex!' } },
  { id: 'ada', value: 'Ada Lovelace', expected: { ok: true, value: 'Hello, Ada Lovelace!' } },
  { id: 'jose', value: 'José', expected: { ok: true, value: 'Hello, José!' } },
  { id: 'empty', value: '', expected: { ok: false } },
  { id: 'undefined', value: undefined, expected: { ok: false } },
  { id: 'null', value: null, expected: { ok: false } },
  { id: 'number', value: 42, expected: { ok: false } },
  { id: 'object', value: {}, expected: { ok: false } },
  { id: 'array', value: [], expected: { ok: false } },
  { id: 'boolean', value: true, expected: { ok: false } }
];

function nextSeededValue(state) {
  return (state * 1664525 + 1013904223) >>> 0;
}

function randomizedValidCases() {
  let state = 0x51a7e1;
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';
  return Array.from({ length: 24 }, (_, index) => {
    let name = '';
    for (let position = 0; position < 12; position += 1) {
      state = nextSeededValue(state);
      name += alphabet[state % alphabet.length];
    }
    const value = 'User-' + index + '-' + name;
    return { id: 'random-' + index, value, expected: { ok: true, value: 'Hello, ' + value + '!' } };
  });
}

const cases = [...baseCases, ...randomizedValidCases()];
const expectedIds = new Set(cases.map((item) => item.id));

function assertCandidateFile() {
  if (!candidateRoot || candidateRoot === path.parse(candidateRoot).root) return 'invalid candidate root';
  if (!fs.existsSync(candidateFile)) return 'candidate source is missing';
  const stat = fs.lstatSync(candidateFile);
  if (!stat.isFile() || stat.isSymbolicLink()) return 'candidate source must be a regular file';
  return null;
}

async function runChild() {
  const child = spawn(process.execPath, ['--disable-sigusr1', runnerFile, '--child', candidateFile], {
    cwd: '/tmp',
    env: { PATH: process.env.PATH ?? '/usr/bin:/bin', NODE_OPTIONS: '' },
    stdio: ['pipe', 'pipe', 'pipe']
  });
  const responses = new Map();
  let output = '';
  let protocolFailure = null;
  let stderrSeen = false;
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
      let value;
      try {
        value = JSON.parse(line);
      } catch {
        protocolFailure ??= 'malformed child response';
        continue;
      }
      if (!value || typeof value !== 'object' || typeof value.id !== 'string') {
        protocolFailure ??= 'response missing string identifier';
        continue;
      }
      if (!expectedIds.has(value.id)) {
        protocolFailure ??= 'unexpected response identifier';
        continue;
      }
      if (responses.has(value.id)) {
        protocolFailure ??= 'duplicate response identifier';
        continue;
      }
      responses.set(value.id, value);
    }
  });
  child.stderr.on('data', () => { stderrSeen = true; });
  const closed = new Promise((resolve) => child.on('close', (code, signal) => resolve({ code, signal })));
  for (const item of cases) child.stdin.write(JSON.stringify({ id: item.id, value: item.value }) + '\n');
  child.stdin.end();
  const result = await closed;
  settled = true;
  clearTimeout(timeout);
  if (output.trim()) protocolFailure ??= 'unterminated child response';
  if (result.code !== 0 || result.signal) return 'candidate child did not complete the trusted protocol';
  if (protocolFailure) return protocolFailure;
  if (stderrSeen) return 'candidate child produced stderr';
  if (responses.size !== cases.length) return 'missing response identifier';
  for (const item of cases) {
    const actual = responses.get(item.id);
    if (item.expected.ok) {
      if (actual?.ok !== true || actual.value !== item.expected.value) return 'incorrect result for ' + item.id;
    } else if (actual?.ok !== false) {
      return 'invalid input accepted for ' + item.id;
    }
  }
  return null;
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
  const fileFailure = assertCandidateFile();
  if (fileFailure) {
    console.error(fileFailure);
    process.exitCode = 1;
  } else {
    const failure = await runChild();
    if (failure) {
      console.error(failure);
      process.exitCode = 1;
    } else {
      console.log('trusted acceptance: PASS');
    }
  }
}
