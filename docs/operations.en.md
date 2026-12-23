# Installation and operation

## Initial setup

For a first IM account and official Tunnel connection, start with [Getting started](getting-started.en.md). This page covers paths, permissions, persistent operation, migration and updates.

Use Node.js >=24.15 and <25. Pair each channel using its existing component flow:

- [Lark configuration](https://github.com/Arcueid77/dot-lark-bridge)
- [QQ configuration](https://github.com/Arcueid77/dot-qq-bridge)
- [DingTalk, WeCom, Weixin iLink, Discord, Telegram and LINE setup](new-channels.md)

The distribution reads protected configuration and preserves the original dot. It does not perform pairing or create credentials. Examples contain paths and placeholders only. Use separate service keys for the aggregate and each enabled backend. Store private files outside the repository under the final runtime user: 0700 directories and 0600 files on Linux, private ACLs on Windows.

The manifest can live outside the checkout, for example `/var/lib/dot-bridge/bridge.json`. `init` never overwrites an existing manifest. The manifest selects channels; the aggregate derives upstream ports and key references from their environment files.

Under `dataDirectory`, each channel owns its own database directory, named after its channel ID, and all use `locks/`. Private configuration belongs in a separate `private/` directory. Run `doctor` and foreground operation as the same user that will own the service.

## Windows private files

Use local NTFS storage. In the PowerShell session used for checks and foreground operation, select an existing Python 3.10+ interpreter.

```powershell
$env:DOT_BRIDGE_PYTHON = (Get-Command python.exe).Source
& $env:DOT_BRIDGE_PYTHON --version
```

The command must print a real Python 3 version, not invoke a Microsoft Store installation placeholder. An explicit absolute `python.exe` path is also accepted. Child processes preserve this choice and keep the ACL checks enabled.

## Tunnel and subscriptions

Use the [official Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) client and its supported configuration format. Keep one client instance for the existing Tunnel. Point its HTTP MCP target to the aggregate, for example `http://127.0.0.1:8789/mcp`, and reference the aggregate service-key file for `X-Dot-Bridge-Service-Key`.

Actual command-line arguments and `file:` support must match the installed official client. The distribution does not generate runtime keys, private profiles or callback URLs. Refresh the existing plugin catalog and let the original dot establish or renew its actual subscriptions. Local health does not prove end-to-end delivery; verify a real owner private message and its reply.

Subscriptions expire. The original dot/platform must renew before `refreshBefore`; restarting the bridge does not extend them.

## Migration

Keep existing pairing, storage keys, databases and subscriptions. Run `doctor` against their protected environment files. Drain unfinished work and stop the previous consumers before starting the distribution. Cross-host migration requires explicit confirmation that the old host stopped. If moving SQLite, use a consistent backup or a complete stopped backup, including the original storage key. Preserve sent and uncertain outcomes without replaying them.

## Linux persistent services

Install the distribution in a runtime-readable location protected against runtime writes. Prepare a dedicated non-root user, private configuration and writable channel/lock directories. On the final Linux host:

```bash
node bin/dotbridge.js service render --config /var/lib/dot-bridge/bridge.json --output ./systemd-output
```

The output directory must be new. Review the generated units before installation. They use absolute paths, the configured runtime user, failure restart, a 180-second stop grace, ordinary signal shutdown and restricted writes. Back up and plan a cutover for existing units with the same names; do not overwrite a running installation casually.

For a new installation:

```bash
sudo install -m 0644 systemd-output/*.service systemd-output/*.target /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable dot-bridge.target
sudo node bin/dotbridge.js service start --config /var/lib/dot-bridge/bridge.json --confirm-live
```

This controls selected backends and the aggregate. The official Tunnel keeps its own configured service. An optional `systemd.tunnelUnit` adds an existing Tunnel service as a startup dependency; that unit still defines its own stop relationships. Prefixes can distinguish independent installations, but each must have separate ports, bindings, credentials and data. Never run duplicate consumers for one app binding.

## Status, logs and upgrades

`guide --channels telegram` shows setup steps without reading credentials. `status` checks authenticated catalogs and reports each channel's binding, gateway and subscription separately. Unknown fields remain null. An unreachable backend does not hide other channel results. `service status` reports selected systemd units.

The six generic channels retain the last five subscription attempts as encrypted, redacted diagnostics: time, phase, RPC code, fixed reason and hostname. No callback path, secret or message text is returned. Empty history cannot reconstruct older failures. A policy error requires checking the actual callback host; a transport error concerns the host's network policy; a challenge error means verification did not finish. Do not repeatedly create subscriptions. These channels use `CALLBACK_HOSTS`; existing Lark/QQ configuration uses `MCP_CALLBACK_ALLOWED_HOSTS`.

Foreground output contains lifecycle state rather than raw SDK diagnostics. Generated systemd units use the host's default journal retention; a dedicated namespace and retention policy are an administrator choice and are not copied from an old VPS.

The runtime host can fetch the distribution directly from GitHub. The repository includes pinned core/provider artifacts. Keep configuration, credentials, databases, and subscription state outside the checkout.

Use a Git cache and one detached worktree per reviewed full commit SHA. The deployment administrator initializes the cache once:

```bash
git init --bare --initial-branch=main /opt/dot-bridge/repository.git
git --git-dir=/opt/dot-bridge/repository.git remote add origin https://github.com/Arcueid77/dot-bridge.git
git --git-dir=/opt/dot-bridge/repository.git config remote.origin.fetch '+refs/heads/main:refs/remotes/origin/main'
git --git-dir=/opt/dot-bridge/repository.git config --add remote.origin.fetch '+refs/heads/main:refs/heads/main'
```

This example uses [v0.11.0](https://github.com/Arcueid77/dot-bridge/releases/tag/v0.11.0). For another version replace both the tag and the reviewed full commit SHA. Use a new directory and verify the fetched tag resolves to the expected commit.

```bash
set -eu
BRIDGE_TAG=v0.11.0
BRIDGE_REV=1f4372bd7a8c8f764afe35847473e23f281c404b
BRIDGE_GIT_CACHE=/opt/dot-bridge/repository.git
BRIDGE_RELEASE=/opt/dot-bridge/releases/git-$BRIDGE_REV
test ! -e "$BRIDGE_RELEASE"
git --git-dir="$BRIDGE_GIT_CACHE" -c http.sslVerify=true fetch --depth=1 --no-tags origin "refs/tags/$BRIDGE_TAG"
test "$(git --git-dir="$BRIDGE_GIT_CACHE" rev-parse 'FETCH_HEAD^{commit}')" = "$BRIDGE_REV"
git --git-dir="$BRIDGE_GIT_CACHE" update-ref "refs/releases/$BRIDGE_REV" "$BRIDGE_REV"
git --git-dir="$BRIDGE_GIT_CACHE" worktree add --detach "$BRIDGE_RELEASE" "$BRIDGE_REV"
cd "$BRIDGE_RELEASE"
```

Install dependencies in the new directory with a dedicated writable npm cache. The installation user needs write access during staging; make source and `node_modules` read-only to the runtime user afterward. Keep private data owned by the final service user. Run `npm ci --omit=dev --ignore-scripts --no-audit --no-fund`, `npm run check`, `npm test`, and `doctor` as that user.

After checks pass, inspect outstanding work, gracefully stop affected consumers and the aggregate, take SQLite-consistent backups, and preserve existing unit definitions. Update effective systemd commands to the new release, reload definitions, start services, and verify authenticated catalogs, gateways, and original subscriptions. Inspect both `ExecStart` and `DropInPaths` when overrides exist. Keep omitted channels inactive and preserve the existing official Tunnel instance/profile. Normal systemd operation uses signals rather than the foreground supervisor's stdin switch.

Keep the running checkout pinned to its SHA; later fetches prepare another release directory. Roll back to the previous compatible code/dependencies and preserved service definitions while retaining current databases, original storage keys, sent outcomes, and uncertain state without automatic resend.

Before downgrading to a version without media replies, check for pending, processing or uncertain media jobs. Preserve the current version or stop for review while those jobs exist; do not delete the queue, rewrite outcomes or resend an encoded media plan as text.

Media and group capabilities follow channel policy and dot capabilities. Official QQ bots and personal-account OneBot/NapCat integrations are distinct; this distribution uses the official bot route.

## Downgrading reminders and choices

Before returning to core 0.11 or earlier, pause or finish weekday and interval schedules, settle accepted choices and in-progress uploads, then switch to the saved compatible code and service configuration. Preserve the current databases, storage keys and delivery outcomes. Old database snapshots omit messages received since that snapshot.


## Reading attachment segments

1. After upgrading providers and the router, use `status` to check the running revision, `catalogStatus`, gateways and subscriptions. Keep the original Tunnel, plugin, tasks and subscriptions.
2. In ChatGPT open the existing Tunnel plugin settings, refresh tools and inspect tool details. If an open conversation still shows old inputs, reopen it or check a new conversation.
3. Check `get_<channel>_attachment` for `page` and `text_offset` inputs and `next` in results. Providers with raw audio also expose `start_ms`. The tool count can stay unchanged. Test [continuation](channel-experience.en.md) in the source chat with a known document or recording.

- Passive text supports UTF-8 and BOM-marked UTF-16. PDF and supported Office documents require the protected Linux Python 3 runtime, `prlimit` and `DOT_BRIDGE_AUDIO_GUARD`. Run `/usr/bin/python3 -I -B -c "import pypdf"` to check PDF support. The parser reads embedded text.
- Timed transcription requires FFmpeg, `prlimit` and `flock` on Linux. Set `DOT_BRIDGE_AUDIO_TRANSCRIPTION=local-whisper` with the existing `DOT_BRIDGE_WHISPER_BINARY`, `DOT_BRIDGE_WHISPER_MODEL`, `DOT_BRIDGE_AUDIO_GUARD` and private `BRIDGE_LOCK_DIRECTORY`. Keep runtime files, the model, guard, document script and parent directories root-owned without group or world write access. Avoid links. The service account owns the private lock directory.
- Start with a 10–15 second segment on an authorized message. For `unsupported`, look for another window and check for silence, missing dependencies, permissions, transcription lock contention and timeouts. Recognition can split words across windows. Reread critical passages by time if needed.

## Local speech and catalog reconciliation

On Linux, install espeak-ng, ffmpeg and util-linux from the distribution's official source. Reuse the protected audio guard and `BRIDGE_LOCK_DIRECTORY`. Set `DOT_BRIDGE_SPEECH_SYNTHESIS=local-espeak` for selected channels and optionally `DOT_BRIDGE_SPEECH_VOICE=zh`. Restart the relevant backend and inspect `check_<channel>_speech`. Native Discord voice additionally uses `DISCORD_NATIVE_VOICE=enabled`.

CLI `status` includes `catalogStatus`, comparing the installation with the full tool/event catalog returned by the running service and its actual source SHA. Check effective ExecStart and immutable component pins before refreshing the original dot's plugin directory. The status explicitly leaves that client-directory check to the plugin.

Before downgrading a database containing combined batches, stop new inputs and settle completable work. Select code compatible with its retained batch/task/reminder state. Keep uncertain outcomes, the original database/key pair and every source-to-anchor link.
