# Using DotBridge in chat

[简体中文](channel-experience.md) · [Home](../README.en.md)

## Buttons and choice menus

Ask your original dot to offer a PDF or Markdown choice. Feishu, Telegram, Discord and LINE support native choices. Choices last up to ten minutes and bind to the requesting person, conversation and topic. Repeating the same click reuses its first outcome.

A choice becomes one new input for the original dot. Reminder buttons can pause, resume or cancel the reminder and revision they reference. Other channels show numbered choices that you can answer in text.

Telegram installs a command menu only in the paired owner's private chat. For Feishu, the application administrator needs to review the callback configuration and enable `card.action.trigger` using the existing long connection. See the [official callback guide](https://open.feishu.cn/document/event-subscription-guide/callback-subscription/receive-and-handle-callbacks).

## Long answers

On channels with file replies, ask for a Markdown file to receive the complete answer as an attachment. Telegram, Discord and LINE offer text chunks. LINE sends multiple text parts within one reply and has no generic file reply.

Chunking preserves paragraphs, code blocks and tables where they fit. Large tables repeat their headers. Progressive replies coalesce frequent small updates before submitting the final answer. On QQ, choose file delivery before starting a stream.

## Albums and generated files

Telegram combines an album into one input and retains its captions. Received attachments can be returned by their original attachment index.

Your original dot can upload a generated report or image and send it to the original conversation. Its tool environment must be able to read that generated file programmatically and call the upload tools. Chunks are checked for size and SHA-256 before a separate final-send operation. Original files are limited to 5 MiB and provider format rules still apply.

## Reading long documents and voice messages

Try “Continue from page 31 of the PDF and summarize the conclusions” or “Start two minutes into the recording and list the action items in 15-second segments.” Attach the file or recording while the source message is still accessible.

dot uses the same `get_<channel>_attachment` tool. An ordinary call still includes the original attachment. Pass the fields of `next` alongside the original `message_id` and `attachment_index` to request just the next text segment and attachment metadata. Every read checks the original authorization again. Resend the source if access expires.

- `text_offset` counts UTF-16 units from zero. Set `text_limit` to 2–12,000 per call. Use the returned position to avoid splitting emoji.
- PDF pages start at one. An explicit `page` selects one page by default. Set `page_count` to 1–30. Office files count supported internal text parts, which can differ from printed pages. Image-only scans need separate OCR.
- QQ, Lark, Weixin, Telegram, Discord, DingTalk and LINE can read time windows when source audio is available. WeCom delivers its own transcript as message text.
- `start_ms` and `duration_ms` select a voice segment. The default is 15 seconds and the accepted range is 1–120 seconds. QQ and Weixin decode up to 100 seconds per SILK window. For a long recording, try `start_ms=0` if a full read fails. A silent segment can still include `next`.
- See [Operations](operations.en.md) for document extraction and local speech recognition. A QQ reference transcript can be read by character. Timed transcription requires local speech recognition. Reading another segment keeps the original message deadline.

For example, request PDF pages 31 and 32 with `page=31` and `page_count=2`. If the text limit is reached on page 31, continuation can begin partway through that page. A long transcript can also resume inside the same time window. Use every field of `next` to avoid skipping text.

## Reminders

Reminders support once, daily, weekly, Monday through Friday, and fixed intervals of at least five minutes. Recurring reminders require an end date.

The management page has a reminders view for creation, editing, pause, resume, cancellation and the last twenty delivery attempts. A reminder can be saved paused for review. Delivery uses the selected channel's already paired owner private chat and requires that channel's proactive-send setting.

Resuming recurring work skips old paused occurrences. Edit a missed one-time reminder to a future time before resuming. Unknown delivery outcomes stay available for owner reconciliation. See [scheduled messages](scheduled-messages.en.md) and [management access](management.en.md).


## Long work and result lookup

The original dot can track a task before long work and receive its source-bound reference, passive deadline and remaining seconds. A complete text result can be saved in encrypted state for the source retention period. In the paired DM, use `/tasks`, then `/result reference`. Channels with short passive windows, including LINE, can return a saved result in that fresh query's response.

## Consecutive messages

Operators can add `queue` to the protected interaction policy, for example `{"mode":"batch","window_ms":750,"max_messages":5}`. Modes are independent, serial and batch; independent is the default. Serial waits for earlier work in the same context. Batch combines unread plain-text sources within the short window while retaining every source and its outcome. Attachments, quotes and work already started stay separate. Existing group/topic/member isolation continues to apply.

## Voice answers

After an administrator enables local eSpeak NG, ask for a short spoken answer. The original dot checks the channel's speech tools and supplies the genuine complete answer, up to 2000 characters and 120 seconds. The text is also retained in its task. QQ/Weixin use native voice, Lark/Telegram use Opus, Discord can use a native voice message with a real waveform, LINE uses M4A up to 60 seconds, and DingTalk/WeCom return a WAV file. The application's media permissions and protected settings apply.

## Explicit rejection retry

The management page offers a confirmed retry for a known rejected one-time proactive message. It keeps the original ID and current revision and records a new attempt. Recurring reminders use edit/resume for future occurrences. Ambiguous outcomes remain uncertain for owner review.
