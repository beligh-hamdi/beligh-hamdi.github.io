# WebMCP

The site exposes a few capabilities as tools for in-browser AI agents through the
[WebMCP](https://webmachinelearning.github.io/webmcp/) draft API (`document.modelContext.registerTool`).
WebMCP is an evolving W3C Community Group draft, so registration is feature-detected and silently skipped where it is unsupported.

## Files

- `src/data/core/webmcp.json` — tool names, descriptions, JSON Schemas and annotations (data lives in JSON per AGENTS.md).
- `src/data/core/webmcp.ts` — typed loader.
- `src/shared/hooks/useWebMcp.ts` — feature detection (`document.modelContext`, falling back to `navigator.modelContext`), handlers, registration with an `AbortController` signal (unregisters on unmount).
- `src/core/shell/WebMcpTools.tsx` — renders nothing; mounted in `App.tsx` inside the router so `navigate_to` works.

## Tools

| Tool | Effect |
| --- | --- |
| `get_profile` | Public profile in the current language (email is not exposed) |
| `get_skills` | Skill groups, optional `group` filter |
| `list_blog_posts` | Articles newest first; `category`, `query`, `limit`, `offset` |
| `get_blog_post` | Full article text and sources by `slug` |
| `navigate_to` | Opens home, blog, contact, or an article by `slug` |
| `set_preferences` | Sets theme (`light`/`dark`) and language (`en`/`fr`) |

Adding a tool: add its entry to `webmcp.json`, extend `WebMcpToolName` in `webmcp.ts`, and add the handler in `useWebMcp.ts`.

`navigate_to` and `set_preferences` share their handlers (`src/features/agent/actions.ts`) with the on-device assistant ([docs/assistant.md](assistant.md)).

## Testing

Chrome ships WebMCP behind its early-access flags; check the current Chrome docs for how to enable it. Without a browser, stub `document.modelContext` before the app loads and call each registered `execute`.
