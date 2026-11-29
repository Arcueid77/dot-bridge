import fs from 'node:fs';
import path from 'node:path';
import {createHash, randomBytes} from 'node:crypto';
import {readPrivateFile, openPrivateDirectory} from '@dot-bridge/core/platform/private-files.js';
import {channelIds} from './components.js';
import {parseEnvironment, readManifest} from './config.js';
import {refuse} from './errors.js';
import {upsertEnvSetting, validCallbackHost, writeNewPrivateFile} from './private-files.js';

const digest = value => createHash('sha256').update(value).digest('hex');

export async function allowCallbackHost({configFile, host, channels} = {}) {
  const normalized = typeof host === 'string' ? host.trim().toLowerCase() : '';
  if (!validCallbackHost(normalized)) {
    refuse('callback_host_invalid', '请提供精确的回调域名（例如 callback.example.com，不含协议、路径、通配符或 IP）。');
  }
  const manifest = readManifest(configFile);
  if (manifest.mode !== 'live') {
    refuse('mode_mismatch', '仅 live 模式支持配置回调域名；readiness 模式禁止写入回调白名单。');
  }
  const targets = channels === undefined ? [...manifest.selected] : channels;
  if (!Array.isArray(targets) || !targets.length || new Set(targets).size !== targets.length || targets.some(id => !channelIds.includes(id) || !manifest.selected.includes(id))) {
    refuse('channels_invalid', '请选择当前配置清单中已启用的渠道，且不能重复。');
  }

  const updated = [];
  for (const id of targets) {
    const envFile = manifest.channels[id];
    const setting = ['lark', 'qq'].includes(id) ? 'MCP_CALLBACK_ALLOWED_HOSTS' : 'CALLBACK_HOSTS';
    let currentBytes, nextBytes, directory, temporary;
    try {
      currentBytes = readPrivateFile(envFile, {maxBytes: 65536});
      const env = parseEnvironment(currentBytes);
      const existing = (env[setting] ?? '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
      if (existing.some(item => !validCallbackHost(item))) {
        refuse('environment_unsafe', `${id} 现有的 ${setting} 含无效域名，请先人工核对环境文件。`);
      }
      const nextHosts = existing.includes(normalized) ? existing : [...existing, normalized];
      if (nextHosts.length > 16) {
        refuse('callback_hosts_limit', `${id} 的回调域名数量已达上限（16 个）。`);
      }
      if (!existing.includes(normalized)) {
        nextBytes = upsertEnvSetting(currentBytes, setting, nextHosts.join(','));
        if (nextBytes.length > 65536) {
          refuse('environment_unsafe', `${id} 环境文件超过大小限制。`);
        }
        directory = openPrivateDirectory(path.dirname(envFile));
        const before = fs.lstatSync(envFile);
        const suffix = randomBytes(10).toString('hex');
        temporary = path.join(path.dirname(envFile), `.dotbridge-${id}-callback-${suffix}.tmp`);
        writeNewPrivateFile(temporary, nextBytes);
        const reread = readPrivateFile(envFile, {maxBytes: 65536});
        try {
          const actual = fs.lstatSync(envFile);
          if (actual.ino !== before.ino || actual.dev !== before.dev || digest(reread) !== digest(currentBytes)) {
            refuse('configuration_changed', `${id} 环境文件在写入前已被修改，请重试。`);
          }
        } finally {
          reread.fill(0);
        }
        fs.renameSync(temporary, envFile);
        temporary = undefined;
        if (typeof directory.fd === 'number') fs.fsyncSync(directory.fd);
      }
      updated.push({channel: id, setting, hostCount: nextHosts.length, added: !existing.includes(normalized)});
    } catch (error) {
      if (error?.name === 'OperatorError') throw error;
      refuse('environment_unsafe', `未能安全更新 ${id} 的 ${setting}；请确认由运行用户执行且权限符合要求。`);
    } finally {
      currentBytes?.fill(0);
      nextBytes?.fill(0);
      if (temporary) {
        try { fs.unlinkSync(temporary); } catch {}
      }
      directory?.close();
    }
  }

  return {
    ok: true,
    host: normalized,
    updated,
    restartRequired: updated.some(item => item.added),
    next: updated.some(item => item.added)
      ? '已写入受保护环境文件。重启桥接服务后生效，再在原 dot 中重试订阅。'
      : '目标渠道已包含该回调域名，无需重启。'
  };
}
