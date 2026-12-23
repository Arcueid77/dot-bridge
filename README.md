# DotBridge

把微信、飞书、QQ、钉钉、企业微信、Telegram、Discord、LINE 接到你已有的 ChatGPT dot，在常用聊天软件里发消息、传图片/语音/文件并接收回复。

[English](README.en.md) · [从零接入教程](docs/getting-started.md) · [聊天体验与交互](docs/channel-experience.md) · [运维与迁移](docs/operations.md) · [1.0 路线图](docs/im-roadmap.md)

下例使用 [v0.11.0](https://github.com/Arcueid77/dot-bridge/releases/tag/v0.11.0)。也可以从[正式版](https://github.com/Arcueid77/dot-bridge/releases/latest)下载标签源码，解压后在项目根目录安装。源码附带锁文件和八个渠道组件，只启动选中的渠道。

## 快速开始（以 Telegram 为例）

准备可使用 ChatGPT dot 和官方 Secure MCP Tunnel 的账号，以及一台常驻主机。本机运行需要 Node.js `>=24.15 <25`。 [官方 Tunnel 文档](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)

### 方式一：Linux Docker Compose

以运行 Tunnel 的非 root 用户执行。Compose 使用宿主机网络和该用户的 UID/GID，桥接端口监听 `127.0.0.1`，私有文件保存在宿主机目录。 [Docker 宿主机网络](https://docs.docker.com/engine/network/drivers/host/)

```bash
git clone --branch v0.11.0 --single-branch https://github.com/Arcueid77/dot-bridge.git
cd dot-bridge
export DOT_BRIDGE_UID="$(id -u)" DOT_BRIDGE_GID="$(id -g)"
export DOT_BRIDGE_DATA_DIR="$HOME/.local/share/dot-bridge"
install -d -m 0700 "$DOT_BRIDGE_DATA_DIR"
docker compose run --build --rm dotbridge setup --non-interactive \
  --data-dir /var/lib/dot-bridge --channels telegram
```

按 Telegram 教程创建或选定 Bot，确认旧接收程序已停止，将 Bot token 放入 `$DOT_BRIDGE_DATA_DIR/private/telegram.token`，文件权限为 `0600`。看到配对提示后，由本人在 Telegram 发送配对消息。 [Telegram 配对教程](docs/getting-started.md#3-创建-telegram-bot-并绑定本人)

```bash
docker compose run --rm --entrypoint node dotbridge \
  node_modules/dot-telegram-bridge/scripts/pair-owner.js \
  --token-file /var/lib/dot-bridge/private/telegram.token \
  --credentials-file /var/lib/dot-bridge/private/telegram.credentials.json \
  --confirm-stopped --confirm-private-storage
docker compose run --rm dotbridge doctor --config /var/lib/dot-bridge/bridge.json
docker compose up -d
```

在 Linux 宿主机上运行官方 Tunnel 客户端。MCP target 使用 `setup` 输出的 `routerEndpoint`，请求头 `X-Dot-Bridge-Service-Key` 通过 `file:` 引用宿主机上 `$DOT_BRIDGE_DATA_DIR/private/keys/aggregate-service-key` 的绝对路径。按教程连接原 dot 的插件和订阅。 [Tunnel 与订阅步骤](docs/getting-started.md#5-配置并运行官方-tunnel-客户端)

从原 dot 的订阅流程核实回调域名后，在同一 Compose 环境中执行以下命令，将示例域名换成实际值。重启后回到原 dot 重试订阅。

```bash
docker compose run --rm dotbridge allow-callback \
  --config /var/lib/dot-bridge/bridge.json --channels telegram --host callback.example.com
docker compose restart dotbridge
```

### 方式二：本机直接安装

```bash
git clone --branch v0.11.0 --single-branch https://github.com/Arcueid77/dot-bridge.git
cd dot-bridge
npm ci --omit=dev --ignore-scripts --no-audit --no-fund

# 交互式向导：自动创建私有目录、密钥、.env 和 bridge.json
npm run bridge -- setup
```

向导完成后，按提示完成平台配对。以下命令使用向导的默认清单路径。

```bash
node bin/dotbridge.js doctor --config "$HOME/.dot-bridge/bridge.json"
node bin/dotbridge.js run --config "$HOME/.dot-bridge/bridge.json" --confirm-live
```

使用 `setup` 输出的 `routerEndpoint` 和 `aggregateServiceKeyFile` 配置官方 Tunnel，再在原 dot 刷新插件并建立订阅。若需批准回调域名，核实实际域名后将示例值替换为实际值，重启桥接服务并重试订阅。 [Tunnel 与订阅步骤](docs/getting-started.md#5-配置并运行官方-tunnel-客户端)

```bash
node bin/dotbridge.js allow-callback --config "$HOME/.dot-bridge/bridge.json" --host callback.example.com
```

`vendor/` 已包含固定版本的组件包。Windows 使用本机 NTFS 与 Python 3.10 或更高版本，通过 `DOT_BRIDGE_PYTHON` 指定解释器。macOS 尚未验证，欢迎试用并反馈。 [Windows 配置说明](docs/operations.md#windows-私有文件检查)

## 支持的渠道

默认仅响应**本人私聊**。群聊与话题按渠道显式开启，具体能力见下表。

| 渠道 | 收到的内容 | 可以回复 | 交互增强 |
| --- | --- | --- | --- |
| 飞书 / Lark | 文字、图片、音频、文件 | 文字、图片、音频、文件 | 表情/状态卡、卡片流式更新、按钮/单选、群聊 |
| QQ 官方机器人 | 文字、图片、音频、文件 | 文字、图片、原生语音、文件 | 原生输入提示、原生流式、编号选择、指定群 @ |
| 微信 iLink | 文字、图片、音频、文件、视频 | 文字、图片、原生语音、文件 | 官方 typing、编号选择 |
| Telegram | 文字、图片、音频、文件、视频、贴图 | 文字、图片、语音、文件、MP4 视频、贴图 | 表情/typing、同一消息编辑、按钮、群/话题 |
| Discord | 文字、图片、音频、文件、视频、贴图 | 文字、图片、可选原生语音、文件、视频、贴图转图片 | 表情/typing、同一消息编辑、按钮/单选、群/话题 |
| 钉钉 | 文字、图片、音频、文件 | 文字、图片、AMR 语音、文件 | 群聊、表情、可选 AI 卡片 |
| 企业微信智能机器人 | 文字、图片、文件（语音用平台转写） | 文字、图片、AMR 语音、文件 | 群聊、原生回复流 |
| LINE | 文字、图片、音频、文件 | 文字（配媒体发布器后可回图/语音） | 同回复分段、加载动画、快捷按钮 |

- **附件和长文**可按页续读 PDF、按部件读取 Office、按时段转写音频。企微语音使用平台转写。各渠道的长文、媒体和本地语音设置见[聊天体验](docs/channel-experience.md)。
- **本人私聊**可用 `/status`、`/queue`、`/subscription` 和 `/cancel [编号]` 管理桥侧队列，用 `/tasks` 和 `/result 编号` 查询已保存结果。主动发送默认关闭，见[定时消息](docs/scheduled-messages.md)。

## 常用运维与管理

```bash
# 查看各渠道绑定、网关连接、订阅与近期投递状态
node bin/dotbridge.js status --config "$HOME/.dot-bridge/bridge.json"

# 启动本机 Web 管理台（仅监听 127.0.0.1；可用 --demo 先看演示）
node bin/dotbridge.js ui --config "$HOME/.dot-bridge/bridge.json"

# 生成 Linux systemd 单元
node bin/dotbridge.js service render --config "$HOME/.dot-bridge/bridge.json" --output ./systemd-output
```

按运维文档安装生成的 systemd 单元，再用 `service start` 启动。 [Linux 常驻运行](docs/operations.md#linux-常驻运行)

## 架构与详细文档

```mermaid
flowchart LR
    IM[8 大 IM 渠道] <--> P[独立渠道组件]
    P <--> R[统一 MCP 路由 127.0.0.1]
    R <--> T[官方 Secure MCP Tunnel]
    T <--> D[原来的 dot]
```

| 文档 | 内容 |
| --- | --- |
| [从零接入教程](docs/getting-started.md) | 各平台应用申请、Tunnel 配置与订阅完整步骤 |
| [安装与常驻运行](docs/operations.md) | 目录权限、Windows ACL、迁移、systemd 与回滚 |
| [本机管理说明](docs/management.md) | Web 控制台、群规则与发版校验 |
| [渠道接入说明](docs/new-channels.md) | 八渠道协议差异、体积限制、语音与群聊规则 |
| [聊天体验说明](docs/channel-experience.md) | 选项、相册、长文、附件续读、语音、任务结果和提醒 |
| [开发说明](docs/development.md) | 十仓库组件锁（[components.lock.json](components.lock.json)）、发版与验收记录 |
