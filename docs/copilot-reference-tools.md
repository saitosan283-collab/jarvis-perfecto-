# JARVIS documentation tools

## Modern Web Guidance

The `modern-web-guidance` skill provides current browser-platform guidance for HTML, CSS, accessibility, and client-side JavaScript work. Copilot can invoke it when a web task matches its description, or it can be requested directly:

```text
/modern-web-guidance
Find current guidance for an accessible modal dialog, then summarize the applicable patterns before changing JARVIS.
```

The skill searches and retrieves focused guides with `npx -y modern-web-guidance@latest`. Approve each command through the host's normal Allow/Deny prompt; do not create an allowlist or enable automatic approvals.

## Context7 MCP

The repository configures only the Context7 documentation server in `.vscode/mcp.json`. Example:

```text
Use Context7 to find the current Cloudflare Workers documentation for the API I'm asking about. Verify the API name and include the relevant source in your answer; don't change code yet.
```

Context7 can resolve a library and return its current documentation. Its configured endpoint is `https://mcp.context7.com/mcp`; no API key or credential is stored in this repository. Approve Context7 tool calls through the host's normal Allow/Deny flow.
