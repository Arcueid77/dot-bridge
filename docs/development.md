# Development and verification / 开发与验证

## Responsibilities / 仓库分工

The distribution owns installation, selected-channel composition, lifecycle and service rendering. Providers own their platform protocols. Canonical transport, encrypted state, private files, media processing and registered-adapter routing live in `dot-bridge-core`.

总仓库维护安装、渠道组合与运行入口，独立渠道维护平台协议，共享实现仅在 core。单飞书部署选择 `lark`，所需固定组件包随总仓库安装。

## Version baseline / 版本基线

[DotBridge v0.11.0](https://github.com/Arcueid77/dot-bridge/releases/tag/v0.11.0) pins core 0.15.0. [components.lock.json](../components.lock.json) records the exact source revision, version and SHA-256 of each bundled artifact. [acceptance.json](acceptance.json) tracks checks by version. A private deployment receipt records the checkout that actually ran.

总包 0.11.0 固定 core 0.15.0。QQ 为 0.11.0，微信为 0.10.0，飞书、Telegram、Discord 为 0.9.0，钉钉、企业微信、LINE 为 0.8.0。源码、锁定构件和现场验收分别记录。文档维护沿用现有构件，按正常发版流程更新包内文档。

Since core 0.11.1, processing-feedback leases and final delivery have separate states. Reading/beginning work leaves an unqueued final reply at `none`; only a final write reports `processing`. Unknown native outcomes remain `uncertain`. The regression fails on old behavior and verifies one answer with the fix. Historical call details for the earlier unanswered message were unavailable.

0.11.1 修复处理提示与最终发送状态混用的问题。回归用例复现旧行为会跳过唯一回答，并验证修复后只发送一次；旧现场消息的完整调用明细未取得。

## Packaging / 固定包构建

1. Commit reviewed clean core source and build a versioned artifact.
2. Update every provider's artifact, `vendor/core-release.json` and lockfile to that same core version/SHA/hash.
3. Commit and validate providers, then regenerate the distribution:

```sh
npm run vendor -- --sources /absolute/path/to/sibling-source-checkouts
npm install --package-lock-only --ignore-scripts --no-audit --no-fund
npm ci --omit=dev --ignore-scripts --no-audit --no-fund
npm run check
npm test
```

4. Review/commit the composition and verify exact remote SHA and CI.

脚本仅打包干净、已提交的源码。先固定 core，再统一供应各渠道及路由器；私有状态留在仓库外。文档修改保持现有压缩包不变，通过下一次正常发布进入新版组件包。

## Checks / 检查范围

Use Node.js >=24.15 and <25. Windows ACL tests need installed Python selected by `DOT_BRIDGE_PYTHON`; legacy TLS tests also use OpenSSL. Core, eight providers and the distribution have Windows/Linux CI.

Tests use synthetic credentials/callbacks and provider-disabled readiness services. Installed multi-channel fixtures start all eight actual packaged readiness backends, checking catalogs, routing and attachment contracts. Core covers callbacks, encrypted queues, owner binding, context isolation, feedback, progressive/partial sends, expiry, restart and uncertain outcomes.

普通测试使用合成私有文件、注入网络和禁用平台的 readiness 入口。分别记录 OS、Node、通过、失败、跳过及未运行。文档检查验证本地链接、语言导航和 JSON 策略；文件清单变动还检查包内文档覆盖。

## Maintainer acceptance / 维护者验收记录

Dated record: 2026-11-05.

| Scope | Recorded result / 记录结果 |
| --- | --- |
| Source CI | Core + eight providers + distribution passed Windows/Linux workflows |
| VPS package | 36 Linux distribution tests passed; credentials, policies and original subscriptions retained |
| Lark | Owner status command, normal reply and three generated card chunks completed |
| Discord | Four progress frames, reaction/typing cleanup, context and post-restart replies completed once |
| Telegram | Three progress frames, bold/lists, native quote and post-restart reply completed once |
| QQ / Weixin | Existing gateway/subscription retained; current interaction acceptance awaits owner messages |
| DingTalk / WeCom / LINE | Source/CI available; account onboarding and real acceptance pending |
| New groups | Telegram/Discord rules tested synthetically; no new groups activated in that deployment |

The five-channel composition exposed 85 tools/five events; catalog size follows selected adapters. Hosted pause/reset/approval remain platform operations. Real media return and new-group behavior were not rerun in that browser acceptance.

现场记录保持脱敏，不放正文、身份、凭据或完整 callback。原 dot／平台负责真实续订；发送结果不明保持人工核对。私有迁移打包工具仍有历史双渠道范围，完整多渠道迁移另行验证。

## P1 interaction batch / P1 交互批次

The 0.9.0 distribution consumes core 0.12.0 and the exact component revisions in
`components.lock.json`. Independent providers retain platform protocol ownership.

- Native choices use verified prompt receipts and actor/chat/topic binding on
  Lark, Telegram and Discord. Durable selection precedes callback acknowledgement.
  Other channels use numbered text choices. Reminder controls bind an opaque ID
  and revision and remain owner-private.
- Generated-file uploads use encrypted bounded chunks, exact offsets, SHA-256
  verification and the existing final media queue. Actual generated-file handoff
  also requires programmatic file access and tool calls in the original dot.
- Long-answer delivery can select Markdown files or supported native chunks.
  Markdown splitting preserves fitting code/table sections and repeats long-table
  headers. Progressive replies coalesce small updates. Telegram albums persist
  before offset advancement and recover failed storage writes safely.
- Reminder controls add weekdays, bounded intervals, paused creation, pause,
  resume, pagination and twenty delivery attempts. The management view converts
  local IANA times and shares the loopback/origin/session gate.

Local Linux gates passed all ten `check` / `test` suites with 1,092 tests passed
and nine platform-specific skips. Windows suites passed with platform-specific
skips recorded in the per-repository logs. From the QQ working directory, the
canonical sibling-core transport suite passed 167 tests and the QQ tunnel suite
passed 61 on both platforms. The actual sibling integration cases ran.

An isolated Chromium run exercised create-paused, resume and history through the
management UI. Desktop/mobile screenshots were inspected, script exceptions were
zero and the 390-pixel layout had no document overflow. These checks use synthetic
records. Live card callbacks, native selections, generated-file transfer and
reminder controls still require the original dot and account-side acceptance.

## Review fixes 0.9.1 / 审查反馈修复

The 2026-11-11 composition pins QQ 0.9.1 and Lark 0.7.1; core remains 0.12.0.
QQ enforces the approved one-message experiment at tool and provider entrypoints,
including native streams, media, choices and proactive writes, while preserving
the router's catalog contract. Its Docker command now enters persistent-service
preflight. Lark reuses core private-file checks in every durable database mode,
including existing SQLite sidecars, without changing unsafe files on refusal.
The existing upload fix also passes 5 MiB file and image tests through a local TLS
proxy fixture with destination, redirect and revocation restrictions intact.

Local Node 24.22.2 results:

| Repository | Windows passed / skipped | Linux passed / skipped |
| --- | --- | --- |
| QQ | 271 / 0 | 263 / 8 |
| Lark | 287 / 20 | 304 / 3 |
| Distribution | 38 / 1 | 39 / 0 |

All three `check` commands passed on both systems. The two Linux ownership cases
requiring root passed separately, as did core's three private-file checks. The
remaining Linux skips are eight Windows-only QQ cases and one audio guard case
whose protected runtime is not installed in this local fixture. Windows skips
include Linux-only storage/audio cases and the systemd unit verifier. New
regressions reproduced three QQ and eight Lark failures on previous source;
the fixed cases passed. The installed distribution exercised all eight real
provider-disabled readiness backends. Packaging checks found the fixed artifacts
and no obsolete QQ/Lark artifacts or private files.

以上数字来自 0.9.1 的本地检查。Docker 入口用例覆盖服务预检和缺配置时的退出行为。后续版本的完整容器检查、VPS 升级和账号验证见下方版本记录。

## Deployment / 部署维护

Stage an exact Git revision and dependency checks, settle work, back up databases consistently and switch selected adapters/router together. Keep MCP loopback and one official Tunnel target. Recovery preserves post-upgrade data, deduplication and delivery outcomes.

运行见[中文](operations.md)或 [English operations](operations.en.md)。小修复、文档和常规维护直接在 `main` 完成，不默认新建分支；较大且需要隔离的工作才使用 `dev/` 分支。源码、包检查、进程存活和真实消息验收分别记录。


## 0.10 功能准备（2026-11-17）

共享 core 0.14.0 固定提交 `63de5d01d103188681265f1676561a322daa3836`，Linux／Windows CI 通过。本轮加入本地 eSpeak 语音、加密长任务结果、三种会话队列、已拒绝一次性主动发送的明确确认重试、原生处理流及鉴权运行版本／目录指纹。QQ／飞书继续使用原数据库和租约工作器。

本地组件验证已通过，QQ 276 项、飞书 290 项并有 20 项 Windows 平台跳过、钉钉 23 项、企微 27 项、微信 49 项、Discord 34 项、Telegram 40 项、LINE 31 项。QQ／飞书实际独立包及聚合器集成用例有执行。Windows 私有文件检查使用 Python 3.12。

VPS 以最终运行用户执行的合成迁移检查 16 项全部通过，覆盖旧双渠道、五／八渠道清单、WAL、内嵌清单加密恢复、去重及 uncertain 保存。受保护 eSpeak／FFmpeg 管道合成中文 Opus 成功。后续 0.10.2 完成五渠道跨主机切换，保留原绑定、数据和订阅。

总包加入运行目录对账、群规则版本化编辑、拒绝发送的确认重试入口及接入指引。QQ群 @、钉钉配置群／表情／可选 AI 卡片、企微配置群／原生回复流、LINE 加载／快捷回复／原生 postback、Discord 原生合成语音及贴图图片、Telegram 视频／贴图、微信视频读取和会话诊断均有合成回归。钉钉、企微、LINE 的真实账号仍待接入验收；后续已刷新原插件，五条连接的新交互按版本和实际验证范围登记。


### 0.10.1 speech retry correction / 语音重试修复

Core 0.14.1 (`49fcf700a08be92706155df35e3cec1acdce6b5a`) binds a retry after failed local speech conversion to the task's already retained complete answer. The regression reproduces the former text mismatch, rejects a different replacement before conversion and allows the original answer to retry. Local core validation passed 318 tests with five platform skips. Component artifacts are rebuilt from immutable committed source.

core 0.14.1 将本地语音转换失败后的重试绑定到已保存的完整结果。新增回归先复现原问题，再验证不同文字会在转换前拒绝、原文字可继续重试。本地核心检查 318 项通过、5 项平台跳过；各组件按固定提交重新生成依赖包。


## Versioned release verification / 版本验收

Update [acceptance.json](acceptance.json) when a build gains fixture, readiness or real-account evidence. Generate bilingual GitHub release notes for the current package with `npm run --silent release:notes`. The installation check validates all version, channel and feature entries.

按版本、渠道和功能登记在同一份验收表。历史账号结果保留在对应版本中。新版本的源码测试、语音准备检查和实际收发分别更新。

### 0.10.3 · Attachment compatibility / 附件兼容性

QQ 0.10.3 covers file-only and image-only events, mixed voice and file attachments, and authenticated MCP reads with simulated downloads. Telegram and Discord 0.8.3 normalize MIME types in message metadata and download responses before core validation. The regressions include Telegram metadata saved before the upgrade and refreshed Discord attachment URLs. Core remains at 0.14.2. On a Linux VPS, QQ image and PDF messages each received one reply. Resending the PDF after installing pypdf returned its first 12,000 characters. Live Telegram and Discord attachment checks remain pending.

QQ 0.10.3 使用模拟下载验证纯文件、纯图片、语音与文件混合消息以及鉴权后的 MCP 读取。Telegram 和 Discord 0.8.3 在交给 core 校验前统一消息元数据和下载响应中的 MIME 格式。回归用例包含升级前保存的 Telegram 元数据和刷新地址后的 Discord 附件。core 保持 0.14.2。Linux VPS 上 QQ 私聊图片和 PDF 各收到一次回复。安装 pypdf 后重发 PDF，提取到前 12,000 个字符。Telegram、Discord 的附件修复仍待真实消息验证。

### 0.11.0 · Attachment ranges / 附件分段读取

Core 0.15.0 adds text-only continuation to the existing attachment tools. The packaged adapter tests cover document ranges on all eight channels and voice windows on seven. WeCom supplies a transcript as message text. Test PDF continuation with pypdf available in the isolated interpreter selected by `DOT_BRIDGE_TEST_PYTHON`. The synthetic voice tests exercise timing and transcript boundaries with an injected recognition result.

Core 0.15.0 在已有附件工具中增加了文字续读。整合包测试覆盖八个渠道的文档分段和七个渠道的音频分段，企微仍从消息正文读取平台转写。运行 PDF 续读测试时，确保 `DOT_BRIDGE_TEST_PYTHON` 指向的解释器能在隔离模式导入 pypdf。合成语音测试通过模拟识别结果核对切片时间和文本边界。

Linux and Windows CI passed for core, the eight providers and the distribution. A Linux VPS ran 49 distribution tests with no failures or skips. After the upgrade, five gateways and their subscriptions were active. The existing plugin exposed the new inputs after refresh. A synthetic 32-page PDF reached page 31 after the initial text and page limits. Local Whisper recognized two adjacent five-second windows of synthetic speech. Recognition errors are possible. End-to-end continuation in a real chat is still pending.

core、八个渠道和总包均通过 Linux 与 Windows CI。Linux VPS 上总包测试通过 49 项，失败和跳过均为 0。升级后五个网关和原订阅正常，原插件刷新后可见分段参数。32 页合成 PDF 的续读跨过首段字数限制并到达第 31 页。本地 Whisper 实际识别了合成录音的两个相邻五秒片段，曾出现数字识别偏差。长附件在真实私聊中的连续读取仍待复测。
