# 通往 1.0 的路线图

[English](im-roadmap.en.md)

[DotBridge 0.11.0](https://github.com/Arcueid77/dot-bridge/releases/tag/v0.11.0) 固定 core 0.15.0。1.0 的重点是让新用户能自行部署、验收、升级和恢复。已发布能力见[渠道表](../README.md#支持的渠道)，分版本的验证结果见[验收记录](acceptance.json)和[开发说明](development.md)。

## 1.0 要交付什么

面向外部用户发布可自行部署的稳定版本：从零接通自己的 IM 和原来的 dot，长期运行，并完成升级、备份、恢复和迁移。继续采用「独立渠道组件 → 共享 core → 聚合路由 → 官方 Secure MCP Tunnel → 原 dot」结构。

发布渠道先采用 GitHub Release、固定版本源码和可校验发行包。npm registry 发布另行决定，`private: true` 保持到 npm 安装路径和包依赖方案验收完成。

官方 Tunnel 适用于私有 MCP 连接；插件商店公开上架要求稳定、公开可达的 HTTPS MCP 入口。商店上架列为独立后续项目，现有 1.0 保持私有 Tunnel 接法。[官方发行边界](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)

首次接入先核对目标账号／工作区的自定义 MCP 权限和 Tunnel 角色。运行凭据采用 Tunnels Read + Use；创建或管理 Tunnel 的权限单独处理。[官方权限说明](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels#permissions-and-access)

## 已交付与待验收

| 范围 | 已交付或实测 | 1.0 前要核对 |
| --- | --- | --- |
| 本人私聊 | QQ、飞书、微信、Telegram、Discord 有真实消息往返记录。飞书卡片、Telegram 和 Discord 渐进回复及重启后回复有实测 | 完成钉钉、企业微信、LINE 的本人绑定、原 dot 订阅、单次回复和重启验收。LINE 另验公网 HTTPS、签名与证书续期 |
| 群聊和交互 | 飞书、Telegram、Discord、钉钉、企微提供指定群规则，QQ 提供指定群 @。默认仅本人私聊 | 验证成员范围、真实 @、群内触发和会话隔离。按渠道核对卡片、回复流、原生选项和加载提示 |
| 长任务与提醒 | 已支持完整结果查询、连续消息队列、工作日和间隔提醒、暂停与恢复 | 逐账号验证主动消息开关、平台权限、拒绝和结果不明的处理。微信另核对是否允许脱离会话发送 |
| 附件 | 0.10.3 在 QQ 私聊验证图片和 PDF。0.11.0 支持八渠道文档续读、七渠道音频分段，企微语音使用平台转写 | 用真实消息核对续读、引用、授权过期、语音合成、视频和贴图，按平台记录可用格式 |
| 安装与运行 | CLI 向导、管理页、Linux systemd、Docker Compose、Windows 前台运行。十个仓库均有 Linux 和 Windows CI | 验证干净安装、Windows 常驻及退出行为。macOS 尚未验证，欢迎试用并反馈 |
| 升级与迁移 | 五渠道完成过跨主机迁移。0.11.0 已在 Linux VPS 核对原有五个网关、订阅和插件参数 | 在干净目标机重做恢复，演练八渠道组合，核对密钥、队列、去重、订阅和 `uncertain` |

## 下一阶段

1. 补齐真实账号记录。优先核对缺少验证的三个渠道，再用已有五条连接复测新版交互。按[运维说明](operations.md)刷新原插件，保留原任务和订阅。
2. 让新用户按[接入教程](getting-started.md)完成安装，记录账号权限、配对、回调域名、目录刷新和恢复中卡住的步骤。
3. 冻结清单、CLI、MCP 参数与错误、数据库升级和回滚约定。演练迁移失败时的单实例恢复，保留切换后收到的新消息。
4. 完善令牌失效、订阅临期、磁盘不足与过载诊断。续订由原 dot 或平台完成，桥显示实际租期和投递状态。

## 1.0.0-rc：冻结功能并验证长期运行

- 至少两名未参与实现的试用者，分别在干净 Linux／Windows 环境按文档完成安装；问题归入安装、平台授权、订阅或产品缺陷。
- 八渠道各完成真实私聊、连续消息、长文及其声称支持的媒体操作；主动发送和固定提醒仅对已验证可用的渠道验收。
- 连续观察至少七天，并观测到所支持订阅至少一次真实续订；租期超出观察窗口时延长观察或安排可控租期演练。
- 演练网关断线、Tunnel 中断、进程异常退出、网络超时、过期、满盘及升级失败。整机重启在获准的维护窗口验收。
- 演练新机器恢复及迁移互斥，检查原存储密钥、绑定、队列、去重、订阅与结果不明状态完整保留。
- 实测八渠道同时运行和媒体处理的资源占用，公布推荐配置及容量边界。RC 阶段只收缺陷修复和必要兼容性修复。

## 1.0 发布门槛

P0 包括凭据泄漏、越权／串会话、已确认状态损坏和自动重发结果不明消息。P1 包括已满足平台条件的基础接入、收发、订阅续期或恢复流程不可用。

- [ ] 八渠道基础私聊的真实验收完成，公开能力矩阵与实际结果一致。
- [ ] 无未解决的 P0／P1 缺陷；没有串会话、越权回复或自动重发结果不明消息。
- [ ] Linux／Windows 干净安装、常驻、重启、升级、回滚及完整状态恢复通过。
- [ ] 订阅到期与续订经过真实验证，长期运行观察通过。
- [ ] 每个组件固定 SHA、版本及哈希；所有必需 CI 和最终发行包验证通过。
- [ ] 双语安装、故障处理、能力与维护文档完成，第三方许可证及发行文件核对完成。

正式发布使用经验证的 `main` 提交和稳定标签构建。PR 按项目既定 Squash 流程合并；先发布共享 core 和渠道构件，再固定总包。渠道组件保留独立版本号。发行页提供包校验、组件与依赖清单、更新说明、已知限制和回滚说明，核对构建来源与第三方许可，生产凭据留在运行主机。

## 人工操作边界

平台登录／扫码／验证码、组织管理员授权、应用及长期凭据确认、本人配对，以及域名／证书／公网入口批准仍需账号主人参与。原 dot 的订阅使用真实流程产生的 callback。

Agent 优先使用 CLI、API、SSH 和文件完成配置、检查、打包及演练。确需 Computer Use 时明确范围并取得授权；工具无法访问的管理页面提供官方手动步骤和安全交接入口。人工消息验证使用普通内容，尽量集中完成。

## 1.x 后续候选

后续按实际需求评估更多 IM、文档格式、群聊场景和处理器架构。多用户托管与插件商店公开上架单独规划。

<details>
<summary>现有 IM 接法与后续平台研究</summary>

八种入口及各自的消息格式见[渠道表](../README.md#支持的渠道)和[接入说明](new-channels.md)。

本次参考 [cc-connect 的平台实现](https://github.com/chenhg5/cc-connect/tree/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/platform)，核对日期为 2026-10-19。cc-connect 连接的是本地编程 Agent；这里借鉴其 IM 侧接法，dot 侧继续使用现有官方 Tunnel 和事件订阅。

## 现有渠道的接法

各渠道独立维护，由总入口统一安装。下表保留早期调研时参考的接法，当前群聊能力以各渠道的规则和平台实际投递为准。

| 渠道 | 独立仓库 | cc-connect 采用的接法 | 平台条件与限制 |
| --- | --- | --- | --- |
| [钉钉](https://github.com/chenhg5/cc-connect/blob/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/docs/dingtalk.md) | `dot-dingtalk-bridge` | Stream / WebSocket | 企业应用权限、消息类型转换和回复凭据的有效期；部署方式与现有飞书长连接接近 |
| [企业微信](https://github.com/chenhg5/cc-connect/blob/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/docs/wecom.md) | `dot-wecom-bridge` | 智能机器人 WebSocket；也有应用回调方案 | 优先采用长连接，需要账号具备创建对应智能机器人的资格；普通群机器人 webhook 不具备完整的双向收发能力 |
| [微信 iLink](https://github.com/chenhg5/cc-connect/blob/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/docs/weixin.md) | `dot-weixin-bridge` | iLink 长轮询、扫码绑定 | 扫码授权、登录失效、消息游标、媒体及 `context_token`；可用的私聊和群聊能力取决于实际账号与接口 |
| [Discord](https://github.com/chenhg5/cc-connect/blob/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/docs/discord.md) | `dot-discord-bridge` | Gateway WebSocket | Bot、频道和成员授权、所需 intents；私聊、群频道和线程分别绑定 |
| [Telegram](https://github.com/chenhg5/cc-connect/blob/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/docs/telegram.md) | `dot-telegram-bridge` | Bot API 长轮询 | Bot token、本人白名单、消息游标持久化和附件下载；无需公网入站端口 |
| [LINE](https://github.com/chenhg5/cc-connect/tree/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/platform/line) | `dot-line-bridge` | Messaging API webhook | HTTPS 入站地址、签名校验及回复 token 时效；部署时需要额外配置接收回调的入口 |

Slack 不在本轮接入范围内，优先使用 dot 已有的官方支持。

## 暂不安排

| 候选 IM | 接法 | 主要前置条件 |
| --- | --- | --- |
| [Matrix](https://github.com/chenhg5/cc-connect/blob/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/docs/matrix.md) | `/sync` 长轮询 | homeserver、专用设备与访问令牌；加密房间需要额外处理 E2EE 设备和密钥状态 |
| [Google Chat](https://github.com/chenhg5/cc-connect/blob/2dec7173bdd44ec598c3c7e5c7ff00407acfdedf/docs/googlechat.md) | Chat App + Cloud Pub/Sub pull | Google Cloud 项目、服务账号及 IAM；部署与账号管理比普通 bot 更复杂 |

源码里还出现微博、WPS 协作 / AgentSpace、Webex、MAX、元宝、推推等目录。它们可以作为后续调查入口，不能仅凭目录存在就承诺本项目支持，也需要分别确认官方开放资格和实际使用需求。`cloud-web` 属于 Web 交互入口，不作为新增 IM 计数。

## 新渠道如何进入总发行版

现有 `dot-lark-bridge`、`dot-qq-bridge` 和 `dot-bridge-core` 保持独立。各渠道仓库负责平台接入，`dot-bridge-core` 提供共享能力，`dot-bridge` 总仓库负责统一安装、配置和运行管理。用户可以只启用自己需要的渠道。

1. 新建独立 `dot-<渠道>-bridge` 仓库，完成平台绑定、收发、附件及平台限制处理。
2. 公共能力复用 `dot-bridge-core`；提供统一的组件导出和渠道能力说明。
3. 在总仓库登记固定版本，补齐配置入口、运行管理和组合测试。
4. 使用真实账号确认原 dot 收到消息、原会话只回复一次，以及重启恢复。
5. 在 `channels` 命令和文档里区分已实现、已启用和已通过真实账号验收的能力。

平台 token 和 dot 的 Tunnel runtime key 是两种不同凭据。新增渠道不意味着改用模型 API，也不意味着更换原 dot。QQ 个人号 OneBot/NapCat 与已有的 QQ 官方机器人也是两种接入方式，应分开评估。

</details>
