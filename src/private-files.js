import fs from 'node:fs';
import path from 'node:path';
import {parseEnv} from 'node:util';
import {windowsWritePrivateFile} from '@dot-bridge/core/platform';
import {openPrivateDirectory} from '@dot-bridge/core/platform/private-files.js';

const HOST_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/u;
const ASSIGNMENT = /^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)[ \t]*=[ \t]*/gmu;

export function validCallbackHost(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 253 && HOST_PATTERN.test(value);
}

export function formatEnvValue(value) {
  const text = String(value);
  for (const candidate of ["'" + text + "'", '`' + text + '`', JSON.stringify(text), text]) {
    try {
      if (parseEnv('VALUE=' + candidate + '\n').VALUE === text) return candidate;
    } catch {}
  }
  throw new Error('Value cannot be safely encoded in environment file.');
}

export function writeNewPrivateFile(file, bytes) {
  const payload = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, 'utf8');
  if (process.platform === 'win32') {
    windowsWritePrivateFile(file, payload);
    return;
  }
  const fd = fs.openSync(file, fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_WRONLY | fs.constants.O_NOFOLLOW, 0o600);
  try {
    fs.writeFileSync(fd, payload);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

export function ensurePrivateDirectory(directory) {
  const handle = openPrivateDirectory(directory, {create: true});
  handle.close();
}

function* environmentAssignments(text) {
  let end = 0;
  for (const match of text.matchAll(ASSIGNMENT)) {
    // Assignment-shaped lines inside a quoted value are part of that value.
    if (match.index < end) continue;
    const start = match.index + match[0].length;
    const quote = text[start];
    const closingQuote = ['"', "'", '`'].includes(quote) ? text.indexOf(quote, start + 1) : -1;
    if (closingQuote !== -1) {
      end = closingQuote + 1;
    } else {
      const newline = text.indexOf('\n', start);
      const line = text.slice(start, newline === -1 ? text.length : newline);
      end = start + line.split('#', 1)[0].trimEnd().length;
    }
    yield {name: match[1], start, end};
  }
}

export function parseUniqueEnvironment(text) {
  const names = new Set();
  for (const {name} of environmentAssignments(text)) {
    if (names.has(name)) throw new Error('Duplicate environment setting.');
    names.add(name);
  }
  return parseEnv(text);
}

export function upsertEnvSetting(bytes, setting, value) {
  const source = bytes.toString('utf8');
  const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
  const text = source.slice(bom.length);
  const expected = {...parseUniqueEnvironment(text), [setting]: value};
  const assignment = [...environmentAssignments(text)].find(item => item.name === setting);
  const replacement = value === '' ? '' : formatEnvValue(value);
  let next;
  if (assignment) {
    next = text.slice(0, assignment.start) + replacement + text.slice(assignment.end);
  } else {
    const newline = text.includes('\r\n') ? '\r\n' : '\n';
    const separator = text && !text.endsWith('\n') ? newline : '';
    next = text + separator + setting + '=' + replacement + newline;
  }
  const actual = parseUniqueEnvironment(next);
  if (Object.keys(actual).length !== Object.keys(expected).length ||
      Object.entries(expected).some(([name, expectedValue]) => actual[name] !== expectedValue)) {
    throw new Error('Environment update would change other settings.');
  }
  return Buffer.from(bom + next, 'utf8');
}
