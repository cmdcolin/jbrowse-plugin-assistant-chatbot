import { ModelContext, WebMCPTool } from './types'

export class WebMCPPolyfill implements ModelContext {
  private tools = new Map<string, WebMCPTool>()
  private onToolsChanged?: (tools: WebMCPTool[]) => void

  provideContext(config: { tools: WebMCPTool[] }) {
    this.tools.clear()
    config.tools.forEach(tool => {
      this.tools.set(tool.name, tool)
    })
    this.notifyChange()
  }

  registerTool(tool: WebMCPTool) {
    this.tools.set(tool.name, tool)
    this.notifyChange()
  }

  unregisterTool(name: string) {
    this.tools.delete(name)
    this.notifyChange()
  }

  getAllTools() {
    return Array.from(this.tools.values())
  }

  getTool(name: string) {
    return this.tools.get(name)
  }

  onToolRegistrationChange(callback: (tools: WebMCPTool[]) => void) {
    this.onToolsChanged = callback
  }

  private notifyChange() {
    if (this.onToolsChanged) {
      this.onToolsChanged(this.getAllTools())
    }
  }
}

export function installWebMCPPolyfill() {
  if (typeof window === 'undefined') {
    return null
  }

  if ('modelContext' in window.navigator) {
    console.info('[WebMCP Polyfill] Native WebMCP detected, skipping polyfill')
    return null
  }

  const polyfill = new WebMCPPolyfill()

  Object.defineProperty(window.navigator, 'modelContext', {
    value: polyfill,
    writable: false,
    configurable: true,
  })

  console.info('[WebMCP Polyfill] Installed WebMCP polyfill')
  return polyfill
}

export function uninstallWebMCPPolyfill() {
  if (typeof window === 'undefined') {
    return
  }

  const descriptor = Object.getOwnPropertyDescriptor(
    window.navigator,
    'modelContext',
  )
  if (descriptor?.configurable) {
    delete (window.navigator as { modelContext?: unknown }).modelContext
    console.info('[WebMCP Polyfill] Uninstalled WebMCP polyfill')
  }
}
