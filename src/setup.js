import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import {randomBytes} from 'node:crypto';
import {existingWindowsPython} from '@dot-bridge/core/platform';
import {channelIds, components} from './components.js';
import {assertNode} from './config.js';
import {OperatorError, refuse} from './errors.js';
import {
  ensurePrivateDirectory,
  formatEnvValue,
  validCallbackHost,
  writeNewPrivateFile
} from './private-files.js';

const DEFAULT_PORTS = Object.freeze({
  qq: 8787,
  lark: 8788,
  router: 8789,
  dingtalk: 8790,
  wecom: 8791,
  weixin: 8792,
  discord: 8793,
  telegram: 8794,
  line: 8795
});

const PAIRING_HINTS = Object.freeze({
  lark: (envDir) => `node node_modules/dot-lark-bridge/scripts/setup.js pair --credentials <飞书应用文件> --binding ${path.join(envDir, 'lark-paired.json')} --confirm-bind`,
  qq: (envDir) => `设置 QQ_APP_ID 为已核验的应用 ID，QQ_CREDENTIAL_DIRECTORY 为 ${path.join(envDir, 'qq')}。确认旧消费者已停止并获准保存凭据后，运行 node node_modules/dot-qq-bridge/scripts/qq-authorize-persistent.js --confirm-official-scan --confirm-scanner-is-owner --confirm-save-qq-credentials`,
  dingtalk: (envDir) => `node node_modules/dot-dingtalk-bridge/scripts/pair-owner.js --app-credentials-file <钉钉应用文件> --output ${path.join(envDir, 'dingtalk.credentials.json')} --confirm-stopped --confirm-private-storage`,
  wecom: (envDir) => `node node_modules/dot-wecom-bridge/scripts/pair-owner.js --app-credentials-file <企微应用文件> --output ${path.join(envDir, 'wecom.credentials.json')} --confirm-stopped --confirm-private-storage`,
  weixin: (envDir) => `node node_modules/dot-weixin-bridge/scripts/login.js --credentials-file ${path.join(envDir, 'weixin.credentials.json')} --confirm-private-storage --confirm-stopped`,
  discord: (envDir) => `将 Discord Bot Token / ownerId / conversationId 写入受保护文件 ${path.join(envDir, 'discord.credentials.json')}（参考 node_modules/dot-discord-bridge/README.md）`,
  telegram: (envDir) => `node node_modules/dot-telegram-bridge/scripts/pair-owner.js --token-file <Token私有文件> --credentials-file ${path.join(envDir, 'telegram.credentials.json')} --confirm-stopped --confirm-private-storage`,
  line: (envDir) => `将 LINE Channel Secret / Access Token / ownerId / conversationId 写入受保护文件 ${path.join(envDir, 'line.credentials.json')}（参考 node_modules/dot-line-bridge/docs/setup.md）`
});

function defaultDataDirectory() {
  return path.join(os.homedir(), '.dot-bridge');
}

function systemdUser() {
  if (process.platform === 'linux' && process.getuid() !== 0) {
    // A container can run as an unprivileged host UID absent from /etc/passwd.
    try {
      const {username} = os.userInfo();
      if (/^[a-z_][a-z0-9_-]{0,31}$/u.test(username)) return username;
    } catch {}
  }
  return 'dot-bridge';
}

function canListen(port) {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen({host: '127.0.0.1', port, exclusive: true}, () => server.close(() => resolve(true)));
  });
}

function ephemeralPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen({host: '127.0.0.1', port: 0, exclusive: true}, () => {
      const {port} = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function allocatePort(preferred, used) {
  let candidate = preferred;
  for (let attempt = 0; attempt < 20; attempt++) {
    if (!used.has(candidate) && await canListen(candidate)) {
      used.add(candidate);
      return candidate;
    }
    candidate++;
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    const port = await ephemeralPort();
    if (!used.has(port)) {
      used.add(port);
      return port;
    }
  }
  refuse('port_unavailable', '无法分配可用的本地回环端口。');
}

function credentialPathFor(id, envDirectory) {
  if (id === 'lark') return path.join(envDirectory, 'lark-paired.json');
  if (id === 'qq') return path.join(envDirectory, 'qq', 'credentials.json');
  return path.join(envDirectory, `${id}.credentials.json`);
}

function buildChannelEnv({id, mode, port, webhookPort, serviceKeyFile, storageKeyFile, dataDirectory, envDirectory, locksDirectory, callbackHosts, larkAppId, qqAppId}) {
  const prefix = components[id].adapter.envPrefix;
  const lines = [
    'AUTH_MODE=tunnel-service',
    'BRIDGE_MODE=tunnel',
    `TUNNEL_SERVICE_OPERATION=${mode}`,
    'TUNNEL_SERVICE_OWNER_ID=tunnel-owner:dot-bridge',
    'HOST=127.0.0.1',
    `PORT=${port}`,
    `TUNNEL_SERVICE_KEY_FILE=${formatEnvValue(serviceKeyFile)}`
  ];
  if (mode === 'readiness') {
    lines.push(`${prefix}_TRANSPORT=disabled`);
    return lines.join('\n') + '\n';
  }
  const dbPath = path.join(dataDirectory, id, 'bridge.sqlite');
  const credentialsFile = credentialPathFor(id, envDirectory);
  lines.push(
    `STORAGE_KEY_FILE=${formatEnvValue(storageKeyFile)}`,
    `DATABASE_PATH=${formatEnvValue(dbPath)}`,
    `BRIDGE_LOCK_DIRECTORY=${formatEnvValue(locksDirectory)}`,
    'CALLBACK_TRANSPORT_MODE=standard'
  );
  if (id === 'lark') {
    lines.push(
      'LARK_TRANSPORT=long-connection',
      `LARK_CREDENTIALS_FILE=${formatEnvValue(credentialsFile)}`,
      `LARK_EXPECTED_APP_ID=${larkAppId || 'REPLACE_WITH_YOUR_VERIFIED_APP_ID'}`,
      `MCP_CALLBACK_ALLOWED_HOSTS=${callbackHosts.join(',')}`
    );
  } else if (id === 'qq') {
    lines.push(
      'QQ_TRANSPORT=gateway',
      'QQ_API_PROFILE=tencent-sdk',
      `QQ_APP_ID=${qqAppId || 'REPLACE_WITH_YOUR_VERIFIED_APP_ID'}`,
      `QQ_CREDENTIALS_FILE=${formatEnvValue(credentialsFile)}`,
      `MCP_CALLBACK_ALLOWED_HOSTS=${callbackHosts.join(',')}`
    );
  } else {
    lines.push(
      `${prefix}_CREDENTIALS_FILE=${formatEnvValue(credentialsFile)}`,
      `CALLBACK_HOSTS=${callbackHosts.join(',')}`
    );
    if (webhookPort !== undefined) {
      lines.push(`${prefix}_WEBHOOK_PORT=${webhookPort}`);
    }
  }
  return lines.join('\n') + '\n';
}

export async function bootstrapConfig({
  configFile,
  channels = ['telegram'],
  mode = 'live',
  dataDirectory = defaultDataDirectory(),
  envDirectory,
  callbackHosts = [],
  larkAppId,
  qqAppId
} = {}) {
  assertNode();
  if (process.platform === 'win32') {
    try { existingWindowsPython(); }
    catch { refuse('python_required', 'Windows 私有文件检查需要已有的 Python 3；请把 DOT_BRIDGE_PYTHON 设置为 python.exe 的绝对路径。'); }
  }
  if (!Array.isArray(channels) || !channels.length || channels.some(id => !channelIds.includes(id)) || new Set(channels).size !== channels.length) {
    refuse('channels_invalid', '请选择 channels 命令列出的渠道，且不能重复。');
  }
  if (!['live', 'readiness'].includes(mode)) {
    refuse('mode_invalid', 'mode 必须是 readiness 或 live。');
  }
  if (callbackHosts.length > 16 || new Set(callbackHosts).size !== callbackHosts.length || callbackHosts.some(host => !validCallbackHost(host))) {
    refuse('callback_host_invalid', '回调域名必须是精确的 DNS 域名（不含协议、路径、通配符或 IP）。');
  }

  const resolvedData = path.resolve(dataDirectory);
  const resolvedConfig = path.resolve(configFile ?? path.join(resolvedData, 'bridge.json'));
  const resolvedEnv = path.resolve(envDirectory ?? path.join(resolvedData, 'private'));
  const configParent = path.dirname(resolvedConfig);
  const samePath = (left, right) => process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right;
  const configInsideData = samePath(configParent, resolvedData) || configParent.startsWith(resolvedData + path.sep);
  if (!configInsideData && (!fs.existsSync(configParent) || !samePath(fs.realpathSync(configParent), configParent))) {
    refuse('directory_unavailable', '请先创建配置清单所在目录，并使用不含符号链接的真实路径。');
  }
  if (larkAppId !== undefined && !/^cli_[0-9a-fA-F]{16}$/.test(larkAppId)) {
    refuse('configuration_invalid', '飞书 App ID 格式应为 cli_ 后跟 16 位十六进制字符。');
  }
  if (qqAppId !== undefined && !/^[a-zA-Z0-9_-]{1,128}$/u.test(qqAppId)) {
    refuse('configuration_invalid', 'QQ App ID 必须与官方配对所需格式一致。');
  }
  if (fs.existsSync(resolvedConfig)) {
    refuse('manifest_exists', '配置清单已存在，setup 不会覆盖已有文件；请改用新的 --config 路径。');
  }

  const keysDirectory = path.join(resolvedEnv, 'keys');
  const locksDirectory = path.join(resolvedData, 'locks');
  const routerEnvFile = path.join(resolvedEnv, 'router.env');
  const aggregateKeyFile = path.join(keysDirectory, 'aggregate-service-key');
  const channelEnvFiles = Object.fromEntries(channels.map(id => [id, path.join(resolvedEnv, id === 'qq' && mode === 'live' ? 'qq-live.env' : `${id}.env`)]));

  const pendingFiles = [routerEnvFile, aggregateKeyFile, ...Object.values(channelEnvFiles)];
  for (const id of channels) {
    pendingFiles.push(path.join(keysDirectory, `${id}-service-key`));
    if (mode === 'live') pendingFiles.push(path.join(keysDirectory, `${id}-storage-key`));
  }
  for (const file of pendingFiles) {
    if (fs.existsSync(file)) {
      refuse('file_exists', `目标私有文件已存在（${path.basename(file)}），为保留已有密钥或配置已停止；请先核对或使用新目录。`);
    }
  }

  const usedPorts = new Set();
  const routerPort = await allocatePort(DEFAULT_PORTS.router, usedPorts);
  const channelPorts = {};
  const webhookPorts = {};
  for (const id of channels) {
    channelPorts[id] = await allocatePort(DEFAULT_PORTS[id] ?? components[id].adapter.defaultPort, usedPorts);
    if (components[id].adapter.webhookPort !== undefined) {
      webhookPorts[id] = await allocatePort(components[id].adapter.webhookPort, usedPorts);
    }
  }

  try {
    ensurePrivateDirectory(resolvedData);
    if (configInsideData && !samePath(configParent, resolvedData)) ensurePrivateDirectory(configParent);
    ensurePrivateDirectory(resolvedEnv);
    ensurePrivateDirectory(keysDirectory);
    ensurePrivateDirectory(locksDirectory);
    for (const id of channels) {
      ensurePrivateDirectory(path.join(resolvedData, id));
    }
    if (mode === 'live' && channels.includes('qq')) {
      ensurePrivateDirectory(path.join(resolvedEnv, 'qq'));
    }
  } catch {
    refuse('directory_unavailable', '无法建立或校验受保护的数据目录（Linux 需 0700，Windows 需私有 ACL）；请以最终运行用户执行。');
  }

  const secretBuffers = [];
  const writeSecret = (file, encoding) => {
    const raw = randomBytes(32);
    const encoded = Buffer.from(raw.toString(encoding), 'utf8');
    raw.fill(0);
    secretBuffers.push(encoded);
    writeNewPrivateFile(file, encoded);
  };

  try {
    writeSecret(aggregateKeyFile, 'base64url');
    for (const id of channels) {
      writeSecret(path.join(keysDirectory, `${id}-service-key`), 'base64url');
      if (mode === 'live') {
        writeSecret(path.join(keysDirectory, `${id}-storage-key`), ['lark', 'qq'].includes(id) ? 'base64url' : 'base64');
      }
      const envText = buildChannelEnv({
        id,
        mode,
        port: channelPorts[id],
        webhookPort: webhookPorts[id],
        serviceKeyFile: path.join(keysDirectory, `${id}-service-key`),
        storageKeyFile: path.join(keysDirectory, `${id}-storage-key`),
        dataDirectory: resolvedData,
        envDirectory: resolvedEnv,
        locksDirectory,
        callbackHosts,
        larkAppId,
        qqAppId
      });
      writeNewPrivateFile(channelEnvFiles[id], envText);
    }

    const routerText = [
      'AUTH_MODE=tunnel-service',
      'BRIDGE_MODE=tunnel',
      `TUNNEL_SERVICE_OPERATION=${mode}`,
      'TUNNEL_SERVICE_OWNER_ID=tunnel-owner:dot-bridge',
      'HOST=127.0.0.1',
      `PORT=${routerPort}`,
      `TUNNEL_SERVICE_KEY_FILE=${formatEnvValue(aggregateKeyFile)}`
    ].join('\n') + '\n';
    writeNewPrivateFile(routerEnvFile, routerText);

    const manifestContent = {
      version: 1,
      mode,
      channels: channelEnvFiles,
      routerEnv: routerEnvFile,
      dataDirectory: resolvedData,
      systemd: {prefix: 'dot-bridge', user: systemdUser()}
    };
    writeNewPrivateFile(resolvedConfig, JSON.stringify(manifestContent, null, 2) + '\n');
  } finally {
    for (const buffer of secretBuffers) buffer.fill(0);
  }

  return {
    created: resolvedConfig,
    mode,
    channels: [...channels],
    dataDirectory: resolvedData,
    envDirectory: resolvedEnv,
    routerEndpoint: `http://127.0.0.1:${routerPort}/mcp`,
    aggregateServiceKeyFile: aggregateKeyFile,
    credentialsCreated: false,
    keysGenerated: true,
    nextSteps: mode === 'readiness'
      ? [
          `npm run bridge -- doctor --config ${resolvedConfig}`,
          `npm run bridge -- run --config ${resolvedConfig}`
        ]
      : [
          ...channels.map(id => `完成 ${id} 配对/凭据：${PAIRING_HINTS[id](resolvedEnv)}`),
          ...(channels.includes('lark') && !larkAppId ? [`在 ${channelEnvFiles.lark} 填入真实 LARK_EXPECTED_APP_ID`] : []),
          ...(channels.includes('qq') && !qqAppId ? [`在 ${channelEnvFiles.qq} 填入真实 QQ_APP_ID`] : []),
          `运行离线检查：node bin/dotbridge.js doctor --config ${resolvedConfig}`,
          `启动桥接服务：node bin/dotbridge.js run --config ${resolvedConfig} --confirm-live`,
          ...(callbackHosts.length ? [] : [`若原 dot 订阅提示未批准回调域名，执行：node bin/dotbridge.js allow-callback --config ${resolvedConfig} --host <回调域名>`])
        ]
  };
}

export async function promptSetupOptions(defaults = {}) {
  if (!process.stdin.isTTY) {
    return {
      configFile: defaults.configFile,
      channels: defaults.channels ?? ['telegram'],
      mode: defaults.mode ?? 'live',
      dataDirectory: defaults.dataDirectory ?? defaultDataDirectory(),
      envDirectory: defaults.envDirectory,
      callbackHosts: defaults.callbackHosts ?? [],
      larkAppId: defaults.larkAppId,
      qqAppId: defaults.qqAppId
    };
  }
  const rl = readline.createInterface({input: process.stdin, output: process.stdout});
  try {
    process.stdout.write(`可选渠道：${channelIds.join(', ')}\n`);
    const rawChannels = (await rl.question(`要启用的渠道（逗号分隔，默认 ${(defaults.channels ?? ['telegram']).join(',')}）：`)).trim();
    const channels = rawChannels ? rawChannels.split(',').map(x => x.trim()).filter(Boolean) : (defaults.channels ?? ['telegram']);

    const rawMode = (await rl.question(`运行模式 live / readiness（默认 ${defaults.mode ?? 'live'}）：`)).trim();
    const mode = rawMode || (defaults.mode ?? 'live');

    const fallbackData = defaults.dataDirectory ?? defaultDataDirectory();
    const rawData = (await rl.question(`私有数据目录（默认 ${fallbackData}）：`)).trim();
    const dataDirectory = rawData || fallbackData;
    const fallbackConfig = defaults.configFile ?? path.join(dataDirectory, 'bridge.json');
    const rawConfig = (await rl.question(`配置清单路径（默认 ${fallbackConfig}）：`)).trim();
    const configFile = rawConfig || fallbackConfig;

    let larkAppId = defaults.larkAppId;
    if (mode === 'live' && channels.includes('lark') && !larkAppId) {
      const value = (await rl.question('飞书 App ID（cli_...，可留空稍后填写）：')).trim();
      if (value) larkAppId = value;
    }

    let qqAppId = defaults.qqAppId;
    if (mode === 'live' && channels.includes('qq') && !qqAppId) {
      const value = (await rl.question('QQ 机器人 App ID（可留空稍后填写）：')).trim();
      if (value) qqAppId = value;
    }

    let callbackHosts = defaults.callbackHosts ?? [];
    if (mode === 'live' && !callbackHosts.length) {
      const rawHosts = (await rl.question('已知原 dot 回调域名（逗号分隔，不知道可留空稍后用 allow-callback 添加）：')).trim();
      if (rawHosts) callbackHosts = rawHosts.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    }

    return {
      configFile,
      channels,
      mode,
      dataDirectory,
      envDirectory: defaults.envDirectory,
      callbackHosts,
      larkAppId,
      qqAppId
    };
  } catch (error) {
    if (error instanceof OperatorError) throw error;
    refuse('setup_cancelled', '向导已取消，未写入任何配置。');
  } finally {
    rl.close();
  }
}
