import { installWebMCPPolyfill, WebMCPPolyfill } from './polyfill'
import { WebMCPAgent } from './types'

export async function exampleWebMCPUsage() {
  const polyfill = installWebMCPPolyfill() as WebMCPPolyfill

  if (!polyfill) {
    console.log('Using native WebMCP implementation')
    return
  }

  polyfill.onToolRegistrationChange(tools => {
    console.log(`Tools registered: ${tools.map(t => t.name).join(', ')}`)
  })

  const mockAgent: WebMCPAgent = {
    async requestUserInteraction<T>(callback: () => Promise<T>) {
      console.log('Agent requesting user interaction...')
      return await callback()
    },
  }

  console.log('Waiting for tools to be registered...')

  setTimeout(async () => {
    const tools = polyfill.getAllTools()
    console.log(`Available tools: ${tools.map(t => t.name).join(', ')}`)

    const toggleTool = polyfill.getTool('ToggleTracks')
    if (toggleTool) {
      console.log('Testing ToggleTracks tool...')
      try {
        const result = await toggleTool.execute(
          { trackId: 'test-track-id' },
          mockAgent,
        )
        console.log('Result:', result)
      } catch (error) {
        console.error('Error executing tool:', error)
      }
    }

    const navigateTool = polyfill.getTool('NavigateLinearGenomeView')
    if (navigateTool) {
      console.log('Testing NavigateLinearGenomeView tool...')
      try {
        const result = await navigateTool.execute(
          { locString: 'chr1:1-1000' },
          mockAgent,
        )
        console.log('Result:', result)
      } catch (error) {
        console.error('Error executing tool:', error)
      }
    }
  }, 1000)
}

export function demonstrateToolInspection() {
  const polyfill = installWebMCPPolyfill() as WebMCPPolyfill

  if (!polyfill) {
    console.log('Native WebMCP in use')
    return
  }

  setTimeout(() => {
    const tools = polyfill.getAllTools()

    console.log('=== WebMCP Tool Inspection ===')
    console.log(`Total tools registered: ${tools.length}`)
    console.log('')

    tools.forEach(tool => {
      console.log(`Tool: ${tool.name}`)
      console.log(`Description: ${tool.description}`)
      console.log(`Input Schema:`)
      console.log(JSON.stringify(tool.inputSchema, null, 2))
      console.log('')
    })
  }, 1000)
}
