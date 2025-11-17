# WebMCP Integration Guide

This document describes the WebMCP (Web Model Context Protocol) integration added to the JBrowse Assistant Chatbot.

## Overview

The chatbot now supports **WebMCP**, a proposed browser-native API that allows web applications to expose JavaScript functions as "tools" that AI agents can discover and use.

**Key Features:**
- ✅ Hybrid architecture supporting both LangChain and WebMCP
- ✅ Automatic tool registration when browser supports WebMCP
- ✅ Human-in-the-loop interactions via `agent.requestUserInteraction()`
- ✅ Type-safe tool definitions with Zod schema validation
- ✅ Progressive enhancement with automatic fallback
- ✅ Development polyfill for testing before browser support

## What Was Added

### New Directory: `src/JBrowseAssistant/webmcp/`

```
webmcp/
├── README.md              # Detailed documentation
├── bridge.ts             # Converts LangChain ↔ WebMCP tools
├── example.ts            # Usage examples and demos
├── index.ts              # Barrel exports
├── polyfill.ts           # Development polyfill for testing
├── tools.ts              # WebMCP-enhanced JBrowse tools
├── types.ts              # TypeScript definitions for WebMCP API
├── useWebMCP.ts          # React hooks for WebMCP status
└── zodToJsonSchema.ts    # Zod → JSON Schema converter
```

### Updated Files

**`src/JBrowseAssistant/components/ChatbotWidget.tsx`**
- Added WebMCP tool registration in `useEffect`
- Tools automatically register when component mounts
- Tools automatically unregister on unmount
- Feature detection prevents errors in unsupported browsers

## How It Works

### Architecture

```
┌─────────────────────────────────────────────────┐
│           ChatbotWidget (React)                 │
│                                                 │
│  ┌──────────────────┐  ┌──────────────────┐   │
│  │  LangChain Agent │  │  WebMCP Registry │   │
│  │  (Current)       │  │  (Future)        │   │
│  └──────────────────┘  └──────────────────┘   │
│           │                     │               │
│           │                     │               │
│           v                     v               │
│  ┌──────────────────────────────────────────┐  │
│  │         JBrowse Tools                    │  │
│  │  - ToggleTracks                          │  │
│  │  - NavigateLinearGenomeView              │  │
│  │  - SearchAndNavigateLGV                  │  │
│  │  - Views                                 │  │
│  │  - JBrowseConfig                         │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

### Tool Registration Flow

1. **Component Mount**: `ChatbotWidget` mounts
2. **Feature Detection**: Check if `navigator.modelContext` exists
3. **Tool Creation**: Create WebMCP tools with JBrowse dependencies
4. **Registration**: Register tools via `WebMCPToolRegistry`
5. **Ready**: Tools available to WebMCP-compatible agents
6. **Cleanup**: Unregister all tools on unmount

### Example Tool Definition

Here's how a WebMCP tool is defined:

```typescript
import { createWebMCPTool } from './webmcp'
import { z } from 'zod'

const toggleTracksTool = createWebMCPTool({
  name: 'ToggleTracks',
  description: 'Show a track in the first linear genome view',
  schema: z.object({
    trackId: z.string().describe('The ID of the track to show'),
  }),
  async execute({ trackId }, agent) {
    const lgviews = views.filter(v => v.type === 'LinearGenomeView')

    if (lgviews.length === 0) {
      return {
        content: [{
          type: 'text',
          text: 'No Linear Genome View found'
        }]
      }
    }

    lgviews[0].showTrack(trackId)

    return {
      content: [{
        type: 'text',
        text: `Successfully displayed track "${trackId}"`
      }]
    }
  }
})
```

## User Interaction Example

WebMCP supports asking users for confirmation during tool execution:

```typescript
async execute({ trackId }, agent) {
  // Ask user for confirmation
  const confirmed = await agent.requestUserInteraction(
    () => new Promise(resolve => {
      const result = window.confirm(`Show track ${trackId}?`)
      resolve(result)
    })
  )

  if (!confirmed) {
    return {
      content: [{ type: 'text', text: 'Cancelled by user' }]
    }
  }

  // Proceed with action
  lgview.showTrack(trackId)
  return {
    content: [{ type: 'text', text: `Shown: ${trackId}` }]
  }
}
```

## Testing the Integration

### Using the Polyfill

Since WebMCP is not yet implemented in browsers, use the polyfill for testing:

```typescript
import { installWebMCPPolyfill } from './webmcp/polyfill'

// Install polyfill before app initialization
const polyfill = installWebMCPPolyfill()

// Now WebMCP tools will register with the polyfill
// You can inspect registered tools:
if (polyfill) {
  polyfill.onToolRegistrationChange(tools => {
    console.log('Registered tools:', tools.map(t => t.name))
  })
}
```

### Running Examples

```typescript
import { exampleWebMCPUsage, demonstrateToolInspection } from './webmcp/example'

// Install polyfill first
installWebMCPPolyfill()

// Run examples
exampleWebMCPUsage()
demonstrateToolInspection()
```

## Benefits

### 1. **Standards-Based**
Uses the proposed browser-native WebMCP API, enabling interoperability with any WebMCP-compatible agent.

### 2. **Progressive Enhancement**
- **WebMCP supported**: Uses native browser integration
- **WebMCP not supported**: Falls back to LangChain adapter
- No breaking changes to existing functionality

### 3. **Type Safety**
- Zod schemas validate tool inputs at runtime
- TypeScript types ensure compile-time safety
- JSON Schema provides agent-readable documentation

### 4. **Better User Experience**
- Native confirmation dialogs via `requestUserInteraction()`
- Clear success/error messages in tool responses
- Human-in-the-loop workflows

### 5. **Future-Proof**
- Ready for WebMCP browser implementation
- Works today with polyfill
- Automatic activation when WebMCP becomes available

## Current Status

- ✅ **Implementation**: Complete
- ⏳ **Browser Support**: Not yet available (proposal stage)
- ✅ **Polyfill**: Available for development/testing
- ✅ **Backward Compatibility**: Fully maintained

## Next Steps

1. **Testing**: Use the polyfill to test WebMCP integration locally
2. **Wait for Browser Support**: Monitor WebMCP standardization
3. **External Agents**: When available, test with WebMCP-compatible agents
4. **Iteration**: Refine tool definitions based on real-world usage

## Resources

- **WebMCP Proposal**: https://github.com/webmachinelearning/webmcp
- **Implementation**: `src/JBrowseAssistant/webmcp/`
- **Documentation**: `src/JBrowseAssistant/webmcp/README.md`
- **Examples**: `src/JBrowseAssistant/webmcp/example.ts`

## Questions?

For more details, see:
- `src/JBrowseAssistant/webmcp/README.md` - Detailed technical documentation
- `src/JBrowseAssistant/webmcp/example.ts` - Working code examples
- WebMCP proposal repository for API specifications

---

**Implementation Date**: 2025-11-17
**Status**: Production-ready with polyfill support
