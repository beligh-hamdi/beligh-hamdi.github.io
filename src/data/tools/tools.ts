import toolsData from './tools.json';

export type ToolId = 'assistant' | 'semanticSearch' | 'medgemma' | 'judge';
export type ToolTone = 'primary' | 'secondary' | 'tertiary';
export type ToolShape = 'cookie' | 'clover' | 'burst' | 'arch';
export type HighlightId = 'private' | 'offline' | 'free';
export type ToolTagId = 'ai' | 'medical' | 'search' | 'decisions';

export interface ToolEntry {
  id: ToolId;
  /** Site path of the tool's page. */
  to: string;
  icon: string;
  /** Color role of the card (an M3 container color). */
  tone: ToolTone;
  /** Large decorative shape drifting behind the card. */
  shape: ToolShape;
  /** Shape of the icon medallion (see .m3-medallion-* in index.css). */
  medallionShape: 'squircle' | 'clover' | 'arch' | 'pill';
  /** Types of the tool, shown as icon tags and used by the filter on /tools. */
  tags: ToolTagId[];
}

export interface ToolHighlight {
  id: HighlightId;
  icon: string;
}

export interface ToolTag {
  id: ToolTagId;
  icon: string;
}

interface ToolsJson {
  highlights: ToolHighlight[];
  tags: ToolTag[];
  tools: ToolEntry[];
}

const data = toolsData as ToolsJson;

/** The tools listed on /tools. Add a tool here, in both i18n files and as a route in App.tsx. */
export const TOOLS = data.tools;
export const TOOL_HIGHLIGHTS = data.highlights;
export const TOOL_TAGS = data.tags;

/** The tools of one type, or every tool when no type is given. */
export const toolsWithTag = (tag: ToolTagId | null) => (tag ? TOOLS.filter((tool) => tool.tags.includes(tag)) : TOOLS);
