import fs from 'node:fs';
import {spawn} from 'node:child_process';

const DEFAULT_CONFIG = '/var/lib/dot-bridge/bridge.json';
const args = process.argv.slice(2);
const cliArgs = args.length ? args : ['run', '--config', DEFAULT_CONFIG, '--confirm-live'];

if (process.getuid() === 0) {
  process.stderr.write('Run DotBridge with the unprivileged UID that owns its private files.\n');
  process.exit(1);
}

if (cliArgs[0] === 'run' && cliArgs.includes(DEFAULT_CONFIG) && !fs.existsSync(DEFAULT_CONFIG)) {
  process.stderr.write(
    'DotBridge is not initialized yet.\n' +
    'Run first:\n' +
    '  docker compose run --rm dotbridge setup --config /var/lib/dot-bridge/bridge.json --data-dir /var/lib/dot-bridge --channels telegram\n'
  );
  process.exit(1);
}

const child = spawn(process.execPath, ['bin/dotbridge.js', ...cliArgs], {
  stdio: 'inherit'
});
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (!child.killed) child.kill(sig);
  });
}
child.once('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
