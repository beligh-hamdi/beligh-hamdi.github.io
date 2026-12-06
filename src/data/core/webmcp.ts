import webmcpData from './webmcp.json';

export type WebMcpToolName =
  | 'get_profile'
  | 'get_skills'
  | 'list_blog_posts'
  | 'get_blog_post'
  | 'navigate_to'
  | 'set_preferences';

export interface WebMcpToolDefinition {
  name: WebMcpToolName;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
}

/** Tool metadata for WebMCP (names, descriptions, JSON Schemas) lives in webmcp.json. */
export const WEBMCP_TOOLS = (webmcpData as { tools: WebMcpToolDefinition[] }).tools;
