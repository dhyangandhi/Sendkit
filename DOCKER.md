# Sendkit MCP Toolkit - Docker Setup Guide

This guide explains how to build and run the Sendkit MCP Server using Docker for both local stdio execution and remote SSE HTTP service deployment.

---

## 1. Building the Docker Image

From the project root directory, run:

```bash
docker build -t sendkit-mcp:latest .
```

---

## 2. Running Local MCP (stdio)

Local MCP clients (Claude Desktop, Cursor, Antigravity, VS Code MCP extensions) communicate over `stdio`.

### Test interactive run:
```bash
docker run -i --rm -e TELEGRAM_BOT_TOKEN="your_bot_token" sendkit-mcp:latest
```

### Client Configuration (`.mcp.json` / Claude Desktop config):

```json
{
  "mcpServers": {
    "sendkit-docker": {
      "type": "stdio",
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-e", "TELEGRAM_BOT_TOKEN=YOUR_TELEGRAM_BOT_TOKEN",
        "sendkit-mcp:latest"
      ]
    }
  }
}
```

---

## 3. Running Remote MCP Server (SSE / HTTP)

To deploy or run the `apps/remote-mcp` service using `docker-compose`:

1. Ensure your `.env` file contains required variables:
   ```env
   TELEGRAM_BOT_TOKEN=your_token
   CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   ```

2. Start the service:
   ```bash
   docker-compose up -d remote-mcp
   ```

3. The server will be available at:
   - Endpoint: `http://localhost:3000/mcp`
