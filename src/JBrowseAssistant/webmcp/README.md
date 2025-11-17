# WebMCP Integration

This directory contains the WebMCP (Web Model Context Protocol) integration for the JBrowse Assistant Chatbot.

## What is WebMCP?

WebMCP is a proposed browser-native API that allows web applications to expose JavaScript functions as "tools" that AI agents can discover and use. Unlike backend-based approaches (like MCP servers), WebMCP runs entirely client-side in the browser, allowing agents to interact with live web application state.

**Proposal:** https://github.com/webmachinelearning/webmcp

## Architecture

### Hybrid Approach

This implementation uses a **hybrid architecture** that supports both:

1. **LangChain Agent (Current)**: Custom agent using LangChain + assistant-ui
2. **WebMCP (Future)**: Browser-native agent integration via `navigator.modelContext`

This allows the chatbot to work with:
- The existing custom LangChain-based agent
- Future WebMCP-compatible browser agents
- External AI tools that support WebMCP

### Files

- **`types.ts`**: TypeScript definitions for WebMCP API
- **`zodToJsonSchema.ts`**: Converts Zod schemas to JSON Schema for WebMCP
- **`bridge.ts`**: Converts between LangChain tools and WebMCP tools
- **`tools.ts`**: WebMCP-enhanced versions of JBrowse tools
- **`useWebMCP.ts`**: React hooks for WebMCP status and registration
- **`index.ts`**: Barrel exports

## Usage

### Automatic Registration

WebMCP tools are automatically registered when `ChatbotWidget` mounts:

```tsx
// In ChatbotWidget.tsx
useEffect(() => {
  if (!isWebMCPSupported()) {
    console.info('WebMCP not supported, using legacy adapter')
    return
  }

  const registry = new WebMCPToolRegistry()
  const webmcpTools = createJBrowseWebMCPTools({
    jbrowse,
    views,
    assemblyManager,
    textSearchManager,
  })

  registry.register(webmcpTools)

  return () => registry.unregisterAll()
}, [jbrowse, views, assemblyManager, textSearchManager])
```

### Creating WebMCP Tools

Use `createWebMCPTool` to define new tools:

```typescript
import { createWebMCPTool } from './bridge'
import { z } from 'zod'

const myTool = createWebMCPTool({
  name: 'MyTool',
  description: 'Does something useful',
  schema: z.object({
    param: z.string().describe('A parameter'),
  }),
  async execute({ param }, agent) {
    // Tool implementation
    return {
      content: [{ type: 'text', text: 'Result' }]
    }
  }
})
```

### User Interactions

WebMCP supports human-in-the-loop confirmations via `agent.requestUserInteraction()`:

```typescript
async execute({ trackId }, agent) {
  const confirmed = await agent.requestUserInteraction(
    () => new Promise(resolve => {
      const result = window.confirm(`Delete track ${trackId}?`)
      resolve(result)
    })
  )

  if (!confirmed) {
    return { content: [{ type: 'text', text: 'Cancelled' }] }
  }

  // Proceed with action
}
```

### Converting Existing Tools

To convert existing JBTools to WebMCP format:

```typescript
import { convertJBToolToWebMCP } from './bridge'

const jbTool = ToggleTracksTool(views)
const webmcpTool = convertJBToolToWebMCP(jbTool)
```

## Feature Detection

WebMCP support is detected via:

```typescript
import { isWebMCPSupported } from './types'

if (isWebMCPSupported()) {
  // WebMCP is available
}
```

This checks for `window.navigator.modelContext` at runtime.

## Browser Support

**Current Status**: WebMCP is a proposal and not yet implemented in any browser.

When WebMCP becomes available, this integration will automatically activate without code changes.

## Benefits

1. **Standards-based**: Uses browser-native API (when available)
2. **Interoperability**: Any WebMCP agent can use these tools
3. **Type-safe**: Zod schemas ensure runtime validation
4. **Progressive Enhancement**: Falls back to LangChain adapter
5. **Better UX**: Native user interaction support via `requestUserInteraction()`

## Migration Path

1. ✅ Implement WebMCP integration (hybrid mode)
2. ⏳ Wait for browser support
3. ⏳ Test with WebMCP-compatible agents
4. ⏳ Eventually deprecate custom adapter

## Development

### Adding a New Tool

1. Define the tool in `tools.ts`:

```typescript
function createMyNewTool(deps: Dependencies): WebMCPTool {
  return createWebMCPTool({
    name: 'MyNewTool',
    description: 'What it does',
    schema: z.object({
      // parameters
    }),
    async execute(input, agent) {
      // implementation
    }
  })
}
```

2. Add to `createJBrowseWebMCPTools()`:

```typescript
export function createJBrowseWebMCPTools(deps) {
  return [
    // ...existing tools,
    createMyNewTool(deps),
  ]
}
```

3. Tool will be automatically registered when ChatbotWidget mounts

## Testing

Since WebMCP is not yet available in browsers, testing requires:

1. Polyfill/mock implementation of `navigator.modelContext`
2. Manual testing with mock agent
3. Integration tests for tool conversion logic

## References

- [WebMCP Proposal](https://github.com/webmachinelearning/webmcp)
- [WebMCP Explainer](https://github.com/webmachinelearning/webmcp/blob/main/README.md)
- [WebMCP Specification](https://github.com/webmachinelearning/webmcp/blob/main/docs/proposal.md)
