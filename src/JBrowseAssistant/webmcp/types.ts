export interface WebMCPToolContentItem {
  type: 'text'
  text: string
}

export interface WebMCPResult {
  content: WebMCPToolContentItem[]
}

export interface WebMCPAgent {
  requestUserInteraction<T>(callback: () => Promise<T>): Promise<T>
}

export interface WebMCPTool {
  name: string
  description: string
  inputSchema: {
    type: 'object'
    properties: Record<string, unknown>
    required?: string[]
    additionalProperties?: boolean
  }
  execute: (input: unknown, agent: WebMCPAgent) => Promise<WebMCPResult>
}

export interface WebMCPContext {
  tools: WebMCPTool[]
}

export interface ModelContext {
  provideContext(config: WebMCPContext): void
  registerTool(tool: WebMCPTool): void
  unregisterTool(name: string): void
}

declare global {
  interface Navigator {
    modelContext?: ModelContext
  }
}

export function isWebMCPSupported() {
  return typeof window !== 'undefined' && 'modelContext' in window.navigator
}
