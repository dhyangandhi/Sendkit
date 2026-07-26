---
name: sendkit
description: Use Sendkit to send telegram message from agents through the Sendkit MCP tool or CLI fallback.
Use when a user asks to send a telegram message, use Sendkit, interact with the Sendkit toolset,
verify Sendkit manually, or choose between Sendkit MCP and CLI workflows.
---

# Sendkit

A skill for sending Telegram messages using Sendkit.

## When to Use

- User asks to send a telegram message
- User wants to use Sendkit
- User wants to interact with the Sendkit toolset
- User wants to verify Sendkit manually
- User wants to choose between Sendkit MCP and CLI workflows

## Workflow

1. **Check for Sendkit MCP tool availability** - If the `sendkit_telegram` tool is available, use it directly
2. **Fallback to CLI** - If MCP tool is not available, use the Sendkit CLI via bash commands

## MCP Tool Usage

When `sendkit_telegram` is available:
- Use `sendkit_telegram` tool with `chatId` and `message` parameters
- This is the preferred method for sending messages

## CLI Fallback

When the MCP tool is not available, use bash commands:
- Send messages via Sendkit CLI
- Check Sendkit installation and configuration

## Examples

### Using MCP Tool
```
sendkit_telegram(chatId: "123456789", message: "Hello from Sendkit!")
```

### Using CLI
```bash
sendkit send --chat-id 123456789 --message "Hello from Sendkit!"
```
