import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {cleanupPrivateFixture, privateMkdtempSync} from '@dot-bridge/core/platform/test-fixtures.js';
import {bootstrapConfig} from '../src/setup.js';
import {allowCallbackHost} from '../src/callback-hosts.js';
import {backendConfiguration, parseEnvironment, prepare, readEnvironment, readManifest} from '../src/config.js';
import {startStack} from '../src/stack.js';
import {inspectMcp} from '../src/rpc.js';
import {upsertEnvSetting, writeNewPrivateFile} from '../src/private-files.js';

const cli = fileURLToPath(new URL('../bin/dotbridge.js', import.meta.url));

test('setup creates isolated readiness stack, passes doctor and refuses overwrite', async t => {
  const root = privateMkdtempSync(path.join(os.tmpdir(), 'dot-setup-readiness-'));
  cleanupPrivateFixture(t, root);
  const dataDir = path.join(root, 'data');
  const configFile = path.join(dataDir, 'bridge.json');

  const result = spawnSync(process.execPath, [
    cli, 'setup', '--non-interactive',
    '--data-dir', dataDir,
    '--channels', 'lark,telegram',
    '--mode', 'readiness'
  ], {encoding: 'utf8', windowsHide: true});
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const summary = JSON.parse(result.stdout);
  assert.deepEqual(summary.channels, ['lark', 'telegram']);
  assert.equal(summary.mode, 'readiness');
  assert.equal(summary.keysGenerated, true);
  assert.equal(summary.created, configFile);

  const manifest = readManifest(configFile);
  const plan = await prepare(manifest);
  for (const keyFile of [
    plan.router.keyFile,
    plan.backends.lark.keyFile,
    plan.backends.telegram.keyFile
  ]) {
    assert.equal(result.stdout.includes(fs.readFileSync(keyFile, 'utf8')), false);
  }

  const stack = await startStack(plan);
  t.after(() => stack.close());
  const tools = await inspectMcp(plan.router);
  assert.equal(tools.status, 200);
  assert.deepEqual(tools.body.result.tools.map(item => item.name).sort(), ['check_lark_readiness', 'check_telegram_readiness']);
  await stack.close();

  const second = spawnSync(process.execPath, [
    cli, 'setup', '--non-interactive',
    '--config', configFile,
    '--data-dir', dataDir,
    '--channels', 'telegram',
    '--mode', 'readiness'
  ], {encoding: 'utf8', windowsHide: true});
  assert.equal(second.status, 1);
  assert.equal(JSON.parse(second.stdout).error, 'manifest_exists');
});

test('setup generates valid live configs and allow-callback updates channel-specific host settings', async t => {
  const root = privateMkdtempSync(path.join(os.tmpdir(), 'dot-setup-live-'));
  cleanupPrivateFixture(t, root);
  const dataDir = path.join(root, 'data');
  const configFile = path.join(dataDir, 'bridge.json');

  const summary = await bootstrapConfig({
    configFile,
    dataDirectory: dataDir,
    channels: ['lark', 'telegram', 'qq'],
    mode: 'live',
    larkAppId: 'cli_0123456789abcdef'
  });
  assert.equal(summary.created, configFile);
  const qqPairing = summary.nextSteps.find(step => step.startsWith('完成 qq'));
  assert.match(qqPairing, /qq-authorize-persistent\.js .*--confirm-save-qq-credentials/u);
  assert.ok(qqPairing.includes(path.join(summary.envDirectory, 'qq')));

  const manifest = readManifest(configFile);
  writeNewPrivateFile(
    path.join(summary.envDirectory, 'lark-paired.json'),
    JSON.stringify({
      version: 1,
      status: 'paired',
      appId: 'cli_0123456789abcdef',
      appSecret: 'SYNTHETIC_LARK_SECRET',
      tenantKey: 'fixture-tenant',
      ownerOpenId: 'fixture-owner',
      ownerChatId: 'fixture-chat'
    })
  );
  writeNewPrivateFile(
    path.join(summary.envDirectory, 'telegram.credentials.json'),
    JSON.stringify({
      botToken: '123456789:SYNTHETIC_TELEGRAM_TOKEN_ONLY',
      ownerId: '10001',
      conversationId: '10001'
    })
  );

  const larkBefore = await backendConfiguration(manifest, 'lark');
  const tgBefore = await backendConfiguration(manifest, 'telegram');
  assert.deepEqual(larkBefore.config.callbackHosts, []);
  assert.deepEqual(tgBefore.config.callbackHosts, []);
  const multilineNote = 'LOCAL_NOTE="first\nCALLBACK_HOSTS=just a note\nlast"\n';
  fs.appendFileSync(manifest.channels.telegram, multilineNote);

  const first = spawnSync(process.execPath, [
    cli, 'allow-callback', '--config', configFile, '--host', 'Callback.Example.com'
  ], {encoding: 'utf8', windowsHide: true});
  assert.equal(first.status, 0, first.stdout + first.stderr);
  const parsed = JSON.parse(first.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.host, 'callback.example.com');
  assert.equal(parsed.restartRequired, true);
  assert.equal(first.stdout.includes('SYNTHETIC_LARK_SECRET'), false);
  assert.equal(first.stdout.includes('SYNTHETIC_TELEGRAM_TOKEN_ONLY'), false);

  const larkEnv = readEnvironment(manifest.channels.lark);
  const tgEnv = readEnvironment(manifest.channels.telegram);
  assert.equal(larkEnv.MCP_CALLBACK_ALLOWED_HOSTS, 'callback.example.com');
  assert.equal(tgEnv.CALLBACK_HOSTS, 'callback.example.com');
  assert.ok(fs.readFileSync(manifest.channels.telegram, 'utf8').endsWith(multilineNote));
  assert.equal(larkEnv.LARK_EXPECTED_APP_ID, 'cli_0123456789abcdef');

  const larkAfter = await backendConfiguration(manifest, 'lark');
  const tgAfter = await backendConfiguration(manifest, 'telegram');
  assert.deepEqual(larkAfter.config.callbackHosts, ['callback.example.com']);
  assert.deepEqual(tgAfter.config.callbackHosts, ['callback.example.com']);

  const duplicate = await allowCallbackHost({configFile, host: 'callback.example.com'});
  assert.equal(duplicate.restartRequired, false);

  const invalid = spawnSync(process.execPath, [
    cli, 'allow-callback', '--config', configFile, '--host', 'https://callback.example.com/hook'
  ], {encoding: 'utf8', windowsHide: true});
  assert.equal(invalid.status, 1);
  assert.equal(JSON.parse(invalid.stdout).error, 'callback_host_invalid');
});

test('inserting an environment setting preserves quoted multiline values and CRLF', () => {
  const original = '\uFEFF# Windows dotenv\r\nOTHER="first\r\nCALLBACK_HOSTS=just a note\r\nlast"\r\n';
  const updated = upsertEnvSetting(Buffer.from(original), 'CALLBACK_HOSTS', 'callback.example.com');
  assert.ok(updated.toString('utf8').startsWith(original));
  assert.ok(updated.toString('utf8').endsWith('\r\n'));
  assert.deepEqual(parseEnvironment(updated), {
    OTHER: 'first\nCALLBACK_HOSTS=just a note\nlast',
    CALLBACK_HOSTS: 'callback.example.com'
  });
  assert.throws(() => parseEnvironment(Buffer.from('CALLBACK_HOSTS=one\nCALLBACK_HOSTS=two\n')), /Duplicate/u);
});
