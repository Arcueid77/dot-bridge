# DotBridge

Connect Weixin iLink, Feishu/Lark, QQ, DingTalk, WeCom, Telegram, Discord, and LINE to your existing ChatGPT dot. Send text, images, audio, and files from your daily chat apps and receive replies in the same conversation.

[简体中文](README.md) · [Getting started](docs/getting-started.en.md) · [Chat experience](docs/channel-experience.en.md) · [Operations](docs/operations.en.md) · [Roadmap to 1.0](docs/im-roadmap.en.md)

These examples use [v0.11.0](https://github.com/Arcueid77/dot-bridge/releases/tag/v0.11.0). You can also unpack the source archive from the [latest release](https://github.com/Arcueid77/dot-bridge/releases/latest) and install from its root. It includes a lockfile and all eight providers. Only selected channels start.

## Quick start (Telegram example)

Use an account with access to ChatGPT dot and Secure MCP Tunnels, plus an always-on host. Native execution requires Node.js `>=24.15 <25`. [Official Tunnel documentation](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)

### Linux Docker Compose

Run these commands as the unprivileged user that runs your Tunnel client. Compose uses the host network and that user's UID and GID. The bridge listens on `127.0.0.1` and stores private files in a directory on the host. [Docker host networking](https://docs.docker.com/engine/network/drivers/host/)

```bash
git clone --branch v0.11.0 --single-branch https://github.com/Arcueid77/dot-bridge.git
cd dot-bridge
export DOT_BRIDGE_UID="$(id -u)" DOT_BRIDGE_GID="$(id -g)"
export DOT_BRIDGE_DATA_DIR="$HOME/.local/share/dot-bridge"
install -d -m 0700 "$DOT_BRIDGE_DATA_DIR"
docker compose run --build --rm dotbridge setup --non-interactive \
  --data-dir /var/lib/dot-bridge --channels telegram
```

Create or select your Telegram bot and confirm its previous consumer has stopped. Store its bot token in `$DOT_BRIDGE_DATA_DIR/private/telegram.token` with mode `0600`. When the pairing command prompts you, send the requested message from your own Telegram account. [Telegram pairing guide](docs/getting-started.en.md#3-create-and-pair-a-telegram-bot)

```bash
docker compose run --rm --entrypoint node dotbridge \
  node_modules/dot-telegram-bridge/scripts/pair-owner.js \
  --token-file /var/lib/dot-bridge/private/telegram.token \
  --credentials-file /var/lib/dot-bridge/private/telegram.credentials.json \
  --confirm-stopped --confirm-private-storage
docker compose run --rm dotbridge doctor --config /var/lib/dot-bridge/bridge.json
docker compose up -d
```

Run the official Tunnel client on the Linux host. Use the `routerEndpoint` reported by `setup` as the MCP target. Set `X-Dot-Bridge-Service-Key` to a `file:` reference to the absolute host path of `$DOT_BRIDGE_DATA_DIR/private/keys/aggregate-service-key`. Follow the guide to connect the plugin and subscribe in your original dot. [Tunnel and subscription setup](docs/getting-started.en.md#5-start-the-official-tunnel-client)

If the subscription requires a callback hostname to be approved, verify it in the original dot and replace the example hostname below. Restart the bridge and retry the subscription.

```bash
docker compose run --rm dotbridge allow-callback \
  --config /var/lib/dot-bridge/bridge.json --channels telegram --host callback.example.com
docker compose restart dotbridge
```

### Native Node.js

```bash
git clone --branch v0.11.0 --single-branch https://github.com/Arcueid77/dot-bridge.git
cd dot-bridge
npm ci --omit=dev --ignore-scripts --no-audit --no-fund

# Interactive wizard: creates private directories, keys, .env files, and bridge.json
npm run bridge -- setup
```

Complete the pairing step printed by the wizard. These commands use the wizard's default manifest path.

```bash
node bin/dotbridge.js doctor --config "$HOME/.dot-bridge/bridge.json"
node bin/dotbridge.js run --config "$HOME/.dot-bridge/bridge.json" --confirm-live
```

Use the wizard's `routerEndpoint` and `aggregateServiceKeyFile` to configure the official Tunnel client. Refresh the plugin catalog and subscribe in your original dot. If approval is required, replace the example with the verified callback hostname, restart the bridge, and retry the subscription. [Tunnel and subscription setup](docs/getting-started.en.md#5-start-the-official-tunnel-client)

```bash
node bin/dotbridge.js allow-callback --config "$HOME/.dot-bridge/bridge.json" --host callback.example.com
```

The pinned component tarballs are in `vendor/`. On Windows use local NTFS and point `DOT_BRIDGE_PYTHON` to Python 3.10 or newer. macOS remains unverified, and feedback from macOS users is welcome. [Windows private files](docs/operations.en.md#windows-private-files)

## Supported channels

All channels default to the **owner's private conversation**. The table shows where group and topic rules can be enabled.

| Channel | Receive | Reply | Interaction highlights |
| --- | --- | --- | --- |
| Feishu / Lark | Text, images, audio, files | Text, images, audio, files | Reactions/status card, progressive card, choices, groups |
| Official QQ bot | Text, images, audio, files | Text, images, native voice, files | Native typing, native stream, numbered choices, groups |
| Weixin iLink | Text, images, audio, files, video | Text, images, native voice, files | Official typing, numbered choices |
| Telegram | Text, images, audio, files, video, stickers | Text, images, voice, files, MP4 video, stickers | Reaction/typing, live edit, buttons, groups/topics |
| Discord | Text, images, audio, files, video, stickers | Text, images, optional native voice, files, video, stickers as images | Reaction/typing, live edit, buttons/selects, groups/topics |
| DingTalk | Text, images, audio, files | Text, images, AMR voice, files | Groups, reactions, optional AI cards |
| WeCom smart bot | Text, images, files (platform transcript for voice) | Text, images, AMR voice, files | Groups, native reply stream |
| LINE | Text, images, audio, files | Text (images/audio with media publisher) | Chunked text, loading animation, quick replies |

- **Attachments and long answers** support PDF pages, Office XML parts and timed audio reads. WeCom uses the platform transcript. See [chat features](docs/channel-experience.en.md) for long replies, media and local speech.
- **Owner chat commands** include `/status`, `/queue`, `/subscription` and `/cancel [reference]` for bridge operations. Use `/tasks` and `/result ID` for saved results. [Scheduled messages](docs/scheduled-messages.en.md) require outbound opt-in.

## Common operations

```bash
# Inspect binding, gateway, subscription, and recent delivery state
node bin/dotbridge.js status --config "$HOME/.dot-bridge/bridge.json"

# Open the loopback management dashboard (use --demo for an account-free preview)
node bin/dotbridge.js ui --config "$HOME/.dot-bridge/bridge.json"

# Render Linux systemd units
node bin/dotbridge.js service render --config "$HOME/.dot-bridge/bridge.json" --output ./systemd-output
```

Install the generated systemd units, then start them with `service start`. [Linux operations guide](docs/operations.en.md)

## Architecture and further reading

```mermaid
flowchart LR
    IM[8 IM channels] <--> P[Independent providers]
    P <--> R[Unified MCP router 127.0.0.1]
    R <--> T[Official Secure MCP Tunnel]
    T <--> D[Existing dot]
```

| Document | Topic |
| --- | --- |
| [Getting started](docs/getting-started.en.md) | End-to-end app setup, Tunnel wiring, and subscription walkthrough |
| [Operations](docs/operations.en.md) | Private permissions, Windows ACLs, migration, systemd, rollback |
| [Management](docs/management.en.md) | Local dashboard, group policy editor, release verification |
| [Channel setup & limits](docs/new-channels.en.md) | Provider protocols, media bounds, speech, and group rules |
| [Chat experience](docs/channel-experience.en.md) | Choices, albums, long replies, attachment ranges, voice, tasks and reminders |
| [Development](docs/development.md) | Pinned component lock ([components.lock.json](components.lock.json)), packaging, acceptance |
