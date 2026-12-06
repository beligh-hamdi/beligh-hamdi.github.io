import { useWebMcp } from '../../shared/hooks/useWebMcp';

/** Renders nothing; registers WebMCP tools for AI agents (must live inside the router). */
export function WebMcpTools() {
  useWebMcp();
  return null;
}
