# Roadmap to 1.0

[中文](im-roadmap.md)

[DotBridge 0.11.0](https://github.com/Arcueid77/dot-bridge/releases/tag/v0.11.0) pins core 0.15.0. The 1.0 goal is a complete installation, acceptance, upgrade and recovery path for new users. See [channel capabilities](../README.en.md#supported-channels), [versioned evidence](acceptance.json) and [development notes](development.md).

## What 1.0 delivers

A stable self-hosted product that external users can install from scratch, connect to their own IM accounts and original dot, operate continuously, upgrade, back up, restore, and migrate. Keep the existing independent providers → shared core → aggregate router → official Secure MCP Tunnel → original dot architecture.

Start with GitHub Releases, immutable source versions, and verifiable release archives. Decide npm registry distribution separately; retain `private: true` until the npm installation and dependency design passes acceptance.

Secure MCP Tunnel supports private MCP connections. Public plugin submission requires a stable public HTTPS MCP endpoint. Treat store submission as a separate project; the current 1.0 plan retains private Tunnel connections. [Official distribution boundary](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)

Check the target account/workspace's custom MCP access and Tunnel roles at the beginning of setup. Runtime credentials use Tunnels Read + Use; creation/management privileges are handled separately. [Official access requirements](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels#permissions-and-access)

## Delivered work and open checks

| Area | Shipped or observed | Before 1.0 |
| --- | --- | --- |
| Private chats | QQ, Lark, Weixin, Telegram and Discord completed real round trips. Records include Lark cards, progressive Telegram and Discord replies and replies after restart | Verify pairing, original dot subscriptions, one reply per message and restarts on DingTalk, WeCom and LINE. Check public HTTPS, signatures and certificate renewal for LINE |
| Groups and controls | Lark, Telegram, Discord, DingTalk and WeCom support explicit group rules. QQ supports mentions in configured groups. Owner private chats are the default | Exercise membership, true mentions, triggers and conversation boundaries. Check cards, streams, native choices and loading indicators per channel |
| Tasks and reminders | Saved results, conversation queues, weekday and interval schedules, pause and resume | Check account eligibility, opt-in, rejections and uncertain outcomes. Check Weixin sends without conversation context separately |
| Attachments | QQ images and PDFs passed in private chat on 0.10.3. Version 0.11.0 adds document continuation on eight channels and audio windows on seven. WeCom supplies the transcript | Exercise continuation, quotes, expiry, speech synthesis, video and stickers in real chats and record supported formats by channel |
| Installation | CLI setup, management UI, Linux systemd, Docker Compose, Windows foreground operation and Linux/Windows CI for all ten repositories | Verify clean installations and Windows service and shutdown behavior. macOS is unverified and feedback is welcome |
| Upgrades and migration | A five-channel deployment moved between hosts. On 0.11.0 a Linux VPS retained five gateways and subscriptions and the plugin exposed the new inputs | Repeat recovery on a clean destination, rehearse all eight channels and verify keys, queues, deduplication, subscriptions and `uncertain` records |

## Next steps

1. Qualify the three remaining accounts and verify newer interactions on the five existing connections. Follow [operations](operations.en.md) to refresh the original plugin and retain tasks and subscriptions.
2. Watch new users follow [setup](getting-started.en.md). Record obstacles in account eligibility, pairing, callback approval, tool refresh and recovery.
3. Freeze manifest, CLI, MCP parameters and errors, schema upgrades and rollback rules. Rehearse restoring a single active consumer after a failed move, preserving messages received since cutover.
4. Improve diagnostics for expired credentials, expiring subscriptions, full disks and overload. The original dot or platform renews subscriptions. The bridge reports leases and delivery state.

## 1.0.0-rc: freeze features and validate sustained operation

- At least two testers uninvolved in implementation complete documented clean Linux/Windows installs. Classify feedback as installation, platform access, subscription, or product defects.
- Qualify real private chats, consecutive messages, long answers, and advertised media features for every channel. Test proactive sends and reminders only for verified eligible channels.
- Observe at least seven continuous days and at least one real renewal for every supported subscription type. Extend observation or use a controlled lease rehearsal when a lease exceeds the window.
- Rehearse gateway/Tunnel outages, process crashes, network timeouts, expiry, disk exhaustion, and failed upgrades. Run full-host restart acceptance during an approved maintenance window.
- Rehearse clean-host restore and single-consumer migration. Preserve original storage keys, bindings, queues, deduplication, subscriptions, and uncertain outcomes.
- Measure eight-channel operation and media resource use, publish recommended capacity, and accept only defect fixes or necessary compatibility fixes during RC.

## Stable release gates

P0 includes credential exposure, unauthorized/cross-chat delivery, corruption of acknowledged state, and automatic resends of uncertain messages. P1 includes broken basic onboarding, messaging, subscription renewal, or recovery when documented platform prerequisites are met.

- [ ] All eight basic private-chat live acceptance records pass; the published matrix matches results.
- [ ] No unresolved P0/P1 defects, cross-chat delivery, unauthorized replies, or automatic resends of uncertain messages.
- [ ] Linux/Windows clean install, persistent operation, restart, upgrade, rollback, and complete restore pass.
- [ ] Real subscription expiry/renewal and sustained-operation acceptance pass.
- [ ] Every component has immutable SHA/version/digests; required CI and final archive checks pass.
- [ ] Bilingual setup/troubleshooting/capability/maintenance docs and third-party release licensing review are complete.

Build stable tags from verified `main` commits. Use the project's Squash PR flow; release core and provider artifacts before pinning the distribution. Providers keep independent versions. Publish digests, component/dependency inventories, release notes, known limits, and rollback instructions, and verify build provenance and third-party licensing. Keep production credentials on the runtime host.

## Human involvement

Account owners handle sign-in, QR/OTP checks, organization permissions, application and persistent-credential approvals, owner pairing, and domain/certificate/ingress approval. Original-dot subscriptions use callbacks from the real host flow.

The Agent prefers CLI, APIs, SSH, and files for setup, checks, packaging, and rehearsals. Obtain scoped authorization when Computer Use is necessary. Provide official manual steps and secure handoff when an automation tool cannot access a console. Use ordinary private-chat test messages and consolidate human verification.

## Later 1.x candidates

Evaluate more messengers, document formats, group use cases and processor architectures as demand emerges. Plan multi-user hosting and public plugin distribution separately.

<details>
<summary>Existing transports and future platform research</summary>

The existing research baseline is [cc-connect](https://github.com/chenhg5/cc-connect/tree/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/platform), reviewed 2026-10-19. Its IM-side transports are a reference; DotBridge retains the original dot and official Tunnel/event integration.

| Provider | Transport | Platform setup |
| --- | --- | --- |
| DingTalk | Stream/WebSocket | Application permissions, owner pairing, message/reply credentials |
| WeCom | Intelligent robot WebSocket | Eligible administrator, API long-connection robot; separate from a send-only group webhook |
| Weixin iLink | QR login and long polling | Account login, durable cursor, media, conversation context |
| Discord | Gateway WebSocket | Bot installation, DM/member authorization, required intents |
| Telegram | Bot API long polling | Bot token, owner allowlist, durable cursor, attachments |
| LINE | Messaging API webhook | Public HTTPS, signatures, reply-token lifetime |

Lark/QQ/core/provider repositories remain independent and the distribution pins reviewed packages. A new channel needs its provider implementation, shared-core reuse, component/management integration, real original-dot/private-chat/restart acceptance, and then inclusion in the supported distribution.

Future research candidates include Matrix (homeserver/device credentials and E2EE state) and Google Chat (Cloud project, Pub/Sub, service account/IAM). Other research directories include Weibo, WPS/AgentSpace, Webex, MAX, Yuanbao, and Tuitui. `cloud-web` is a web surface rather than an IM provider. Prefer existing official dot support for Slack.

Platform tokens and the Tunnel runtime key have separate purposes. QQ personal-account OneBot/NapCat is a separate integration from the official QQ bot.

</details>
