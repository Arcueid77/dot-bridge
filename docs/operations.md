# 安装、迁移与常驻运行

## 首次接入

第一次配置 IM 账号与官方 Tunnel，请从[从零接入教程](getting-started.md)开始。下文用于查阅目录、权限、常驻运行、迁移和更新规则。

准备 Node.js 24（至少 24.15），然后按根目录 README 安装总仓库。

各渠道的配对流程继续使用自己的官方应用与组件引导：

- [飞书配置与配对](https://github.com/Arcueid77/dot-lark-bridge)
- [QQ 配置与绑定](https://github.com/Arcueid77/dot-qq-bridge)
- [钉钉、企业微信、微信 iLink、Discord、Telegram 和 LINE](new-channels.md)

总入口读取已有配置，不代替平台授权，也不创建新的 dot。示例文件在 [examples](../examples)：它们只包含路径与占位符，需要换成自己的已核验配置。

聚合入口和每个启用渠道各用一份独立 service key；数据库存储密钥与平台凭据也保持独立。私有文件放在最终运行用户拥有的目录中：Linux 目录 0700、文件 0600；Windows 使用私有 ACL。不要把凭据放进项目目录或提交到 Git。

清单可以放在项目外，例如 `/var/lib/dot-bridge/bridge.json`。`init` 只创建清单文件，目标存在时会拒绝覆盖。`channels` 中只保留需要运行的渠道；聚合器会据此生成上游端口和密钥文件引用，无需在两处重复维护启用列表。

正式运行的数据目录约定：

```text
/var/lib/dot-bridge/
  bridge.json
  private/            环境文件、配对文件、密钥
  lark/               飞书数据库及其 WAL/SHM
  qq/                 QQ 数据库及其 WAL/SHM
  locks/              模式锁及共享语音锁
```

可以通过 `dataDirectory` 改变根目录。每个渠道的 `DATABASE_PATH` 必须位于自己的子目录，`BRIDGE_LOCK_DIRECTORY` 指向根目录下的 `locks`。

## Windows 私有文件检查

使用本机 NTFS 目录和 Python 3.10 或更高版本。在执行检查或前台启动的 PowerShell 中选择解释器。

```powershell
$env:DOT_BRIDGE_PYTHON = (Get-Command python.exe).Source
& $env:DOT_BRIDGE_PYTHON --version
```

确认显示真实的 Python 3 版本；Microsoft Store 的安装占位程序不能代替解释器。也可以直接填写已有 `python.exe` 的绝对路径。子进程会沿用这个明确选择，私有文件 ACL 检查仍然生效。

## 官方 Tunnel 与原 dot

沿用[官方 Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)提供的客户端和当前版本支持的配置方式。只运行一个对应的 Tunnel 客户端实例，将 MCP HTTP target 指向聚合入口，例如 `http://127.0.0.1:8789/mcp`。

入口的 `X-Dot-Bridge-Service-Key` 使用聚合 key 的文件引用。实际客户端参数和 `file:` 语法以已安装版本及官方说明为准。Tunnel runtime key、私有 profile 和订阅 callback 都不由总入口生成。

在原 dot 中刷新现有插件目录，再由原 dot 建立或续订对应渠道的真实事件订阅。callback 必须来自这个订阅流程。进程在线和本地目录可访问不代表 IM 已经接通；最后从本人私聊发消息，确认原 dot 在原会话回复。

事件订阅有有效期，由原 dot／平台按照 `refreshBefore` 续订。升级、重启服务会保留数据库里的订阅状态，但不会替原 dot 延长订阅。

## 从现有桥迁移

1. 保留原配置、配对文件、storage key、数据库和有效订阅。
2. 用总仓库创建一个指向原环境文件的清单，以原运行用户执行 `doctor`。
3. 确认没有未完成的回复任务，优雅停止原来的对应消费者。跨主机迁移需要单独确认旧主机已经停止。
4. 若必须移动数据库，使用 SQLite 一致性备份或停机后的完整备份，保留原 storage key。
5. 用总入口启动同一份状态，观察原消息没有重复发送，再发送新消息确认收发。

总仓库读取数据库的方式由各组件决定，不会导入旧目录的临时文件，也不会重建身份或去重状态。端口已占用时，前台启动会拒绝继续。

## Linux 常驻运行

推荐把总仓库安装在运行用户可读、普通运行用户不可修改的位置，例如 `/opt/dot-bridge/distribution`。准备专用非 root 用户、对应的数据目录、私有文件和清单，并确保运行用户能读取清单。

先以该用户运行 `doctor`，然后由管理员在**最终 Linux 主机**生成服务文件：

```bash
node bin/dotbridge.js service render --config /var/lib/dot-bridge/bridge.json --output ./systemd-output
```

生成目录必须是新目录。文件使用绝对路径、专用运行用户、失败重启和 180 秒优雅停止。各 IM 只获得自己的数据目录及共享锁目录的写权限；聚合器无状态目录写权限。普通 systemd 服务使用信号停止。

管理员检查生成的单元和目标路径后安装。**已有同名服务时先备份并安排切换，不直接覆盖正在使用的定义。** 新安装示例：

```bash
sudo install -m 0644 systemd-output/*.service systemd-output/*.target /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable dot-bridge.target
sudo node bin/dotbridge.js service start --config /var/lib/dot-bridge/bridge.json --confirm-live
```

这里管理选中的 IM 组件和聚合路由。官方 Tunnel 客户端仍使用它已有的服务。如果希望启动目标时同时拉起一个已配置好的 Tunnel 服务，可在清单的 `systemd` 中设置 `tunnelUnit`（例如 `dot-bridge-tunnel.service`）；该服务自身的停止关系继续由它的单元定义决定。

如果希望并存另一套完全独立的配置，可以修改 `systemd.prefix`，同时分开端口、状态、凭据和绑定；不要把同一个平台应用的消费者同时开两份。

## 查看状态与日志

```bash
node bin/dotbridge.js status --config /var/lib/dot-bridge/bridge.json
node bin/dotbridge.js service status --config /var/lib/dot-bridge/bridge.json
journalctl -u dot-bridge-lark.service -u dot-bridge-qq.service -u dot-bridge-router.service
```

`status` 把每个渠道的本地连接、本人绑定、平台网关和事件订阅分开显示。未知字段显示为空，
不会用“工具能发现”代替“订阅已成功”。某个渠道离线时，其他渠道的结果仍然可见。

新渠道还会显示最近五次订阅请求的时间、阶段、RPC code、固定错误分类和回调域名，
不包含完整回调地址、密钥或消息。空记录只能说明当前版本没有记录，无法还原此前失败。

遇到“网关在线但没有回复”时，先看订阅是否有效：

- `policy` / `callback_policy_required`：核对真实回调域名和 `CALLBACK_HOSTS`；先确认权限再改。飞书和 QQ 的旧配置名仍为 `MCP_CALLBACK_ALLOWED_HOSTS`。
- `transport`：主机的出网条件尚未满足，先检查实际代理和 HTTPS 连接设置。
- `challenge`：请求到了桥，但回调验证没有完成；把脱敏错误交给原 dot 排查，不连续创建订阅。
- 没有记录：不能据此猜测失败位置。请原 dot 保留一次真实创建操作的结果，再对应查看。

前台总入口输出组件启停和认证目录状态，不转发第三方 SDK 的原始诊断文字。systemd 日志使用各组件已有的日志行为。新生成的单元使用主机默认 journald 保留策略；如需限定天数和容量，由管理员为服务配置独立 namespace 和保留策略。它不会继承某台旧服务器的日志设置。

媒体、群聊和语音能力分别受平台接口、渠道配置与 dot 能力限制。QQ 的官方机器人与个人号 OneBot/NapCat 属于不同接法；本发行版提供的是前者。

## 更新与回滚

运行主机可以直接从 GitHub 总仓库拉取源码。总仓库已包含固定版本的 core 和各渠道构件；配置、密钥、数据库及订阅状态继续放在仓库外。

推荐使用一个 Git 缓存仓库，并为每个已审核的完整 SHA 创建独立发布目录。部署管理员在首次设置缓存时执行：

```bash
git init --bare --initial-branch=main /opt/dot-bridge/repository.git
git --git-dir=/opt/dot-bridge/repository.git remote add origin https://github.com/Arcueid77/dot-bridge.git
git --git-dir=/opt/dot-bridge/repository.git config remote.origin.fetch '+refs/heads/main:refs/remotes/origin/main'
git --git-dir=/opt/dot-bridge/repository.git config --add remote.origin.fetch '+refs/heads/main:refs/heads/main'
```

下面用 [v0.11.0](https://github.com/Arcueid77/dot-bridge/releases/tag/v0.11.0) 演示。更新其他版本时同时替换标签和已核对的完整提交 SHA。使用新的发布目录，先确认远端标签解析出的提交一致。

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

在新发布目录以最终服务用户运行下列安装和检查命令。安装期间仅为该新目录及专用 npm 缓存提供必要写权限；安装完成后由部署管理员将源码和 `node_modules` 设为运行用户只读。私有数据目录继续由最终服务用户持有：

```bash
npm ci --omit=dev --ignore-scripts --no-audit --no-fund
npm run check
npm test
node bin/dotbridge.js doctor --config /var/lib/dot-bridge/bridge.json
```

检查通过后，核对在途工作，优雅停止本次切换涉及的消费者和聚合器，用 SQLite backup API 保存一致性快照，并备份现有服务定义。将生效的 systemd 启动路径更新到新发布目录，执行 `daemon-reload` 后启动并核对本地认证、目录、网关与原订阅。

已有 drop-in 时同时查看 `systemctl show <服务名> -p ExecStart -p DropInPaths`，确认最终生效路径。未选用渠道保持停用；官方 Tunnel 沿用原实例及配置。普通 systemd 服务继续使用信号停止，不设置前台监督器的 stdin 开关。

生产目录固定在所选 SHA；后续 Git 拉取用于准备下一套发布目录。旧发布目录、原服务定义和当前数据保留供回滚。回滚代码时使用上一套兼容代码与依赖，保留升级后新收到的数据、已发送状态及 `uncertain`，不自动重发。

退回尚不支持媒体回复的旧版本前，先确认没有等待发送、正在处理或结果不明的媒体任务。
有这类任务时保留当前版本或停机等待处理，不删除队列、改状态或把媒体计划改成文字重发。
各渠道的回滚检查见对应组件说明。

## 降级新版提醒与选项

降级到 core 0.11 或更早版本前，先暂停或结束工作日、间隔提醒，并处理已经接收的选项和正在上传的附件。旧版缺少这些入口。保留当前数据库、存储密钥和发送结果，切回已保存的兼容发行目录及服务配置。恢复旧快照会丢失升级后收到的消息。


## 附件分段读取

1. 升级渠道与聚合器后，用 `status` 核对运行 SHA、`catalogStatus`、网关和订阅。保留原 Tunnel、插件、任务和订阅。
2. 在 ChatGPT 打开原 Tunnel 插件的设置，选择“刷新工具”。刷新完成后打开工具详情。若已有会话还显示旧参数，重新打开会话或新开对话检查。
3. 查看 `get_<渠道>_attachment` 的 `page`、`text_offset` 和返回的 `next`。能读取原始音频的渠道还应有 `start_ms`。工具总数可能保持不变。用一份可重复验证的[长文档或录音](channel-experience.md)在原会话测试续读。

- 被动纯文本支持 UTF-8 和带 BOM 的 UTF-16。PDF 和受支持的 Office 文件需要 Linux 受保护的 Python 3、`prlimit` 和 `DOT_BRIDGE_AUDIO_GUARD`。用 `/usr/bin/python3 -I -B -c "import pypdf"` 检查 PDF 依赖。解析器只提取现有文本。
- 按时间读取录音需要 Linux 上的 FFmpeg、`prlimit` 和 `flock`。设置 `DOT_BRIDGE_AUDIO_TRANSCRIPTION=local-whisper`，使用现有的 `DOT_BRIDGE_WHISPER_BINARY`、`DOT_BRIDGE_WHISPER_MODEL`、`DOT_BRIDGE_AUDIO_GUARD` 和私有的 `BRIDGE_LOCK_DIRECTORY`。程序、模型、保护库和文档脚本及其上级目录由 root 持有，禁止组和其他用户写入，避免链接。运行用户仍使用自己的私有锁目录。
- 在有效的原消息上先试 10 到 15 秒的片段。返回 `unsupported` 时先看是否有下一段，再检查静音、依赖、文件权限、转写锁和超时。识别可能在分段处断句，重要内容可以按指定时间重读。

## 本地语音与目录核对

Linux 主机可安装发行版官方源中的 espeak-ng、ffmpeg、util-linux，并复用原受保护音频 guard 和 `BRIDGE_LOCK_DIRECTORY`。需要语音的渠道环境中设置 `DOT_BRIDGE_SPEECH_SYNTHESIS=local-espeak`，可用 `DOT_BRIDGE_SPEECH_VOICE=zh` 选择本地声音。修改后按原流程重启对应后端，用 `check_<channel>_speech` 核对真实准备状态。Discord 原生语音另需 `DISCORD_NATIVE_VOICE=enabled`。

`status` 的 `catalogStatus` 比较安装目录与运行服务实际公布的完整工具／事件目录，并返回运行 SHA。发现差异时先检查有效 ExecStart 和组件固定版本，再刷新原 dot 的原插件。此检查会明确标明客户端目录尚需核对。

降级包含合并批次的新数据库前，先停止新输入并处理可完成工作，选择支持现有批次、任务和提醒格式的兼容版本。保留 uncertain、原数据库和密钥，并核对每条来源及唯一回复锚点。
