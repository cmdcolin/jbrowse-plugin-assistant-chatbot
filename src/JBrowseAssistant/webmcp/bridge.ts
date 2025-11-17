import { DynamicStructuredTool } from '@langchain/core/tools'
import { z } from 'zod'

import { JBTool } from '../tools/base'

import { isWebMCPSupported, WebMCPAgent, WebMCPResult, WebMCPTool } from './types'
import { zodToJsonSchema } from './zodToJsonSchema'

export interface WebMCPToolDefinition<SchemaT extends z.ZodTypeAny> {
  name: string
  description: string
  schema: SchemaT
  execute: (
    input: z.infer<SchemaT>,
    agent: WebMCPAgent,
  ) => Promise<string | WebMCPResult>
}

export function createWebMCPTool<SchemaT extends z.ZodTypeAny>(
  definition: WebMCPToolDefinition<SchemaT>,
): WebMCPTool {
  return {
    name: definition.name,
    description: definition.description,
    inputSchema: zodToJsonSchema(definition.schema),
    async execute(input: unknown, agent: WebMCPAgent) {
      const validatedInput = definition.schema.parse(input)
      const result = await definition.execute(validatedInput, agent)

      if (typeof result === 'string') {
        return {
          content: [{ type: 'text', text: result }],
        }
      }
      return result
    },
  }
}

export function convertLangChainToolToWebMCP(
  langchainTool: DynamicStructuredTool,
): WebMCPTool {
  return {
    name: langchainTool.name,
    description: langchainTool.description,
    inputSchema: zodToJsonSchema(langchainTool.schema),
    async execute(input: unknown, _agent: WebMCPAgent) {
      const result = await langchainTool.func(
        langchainTool.schema.parse(input),
        undefined,
        undefined,
      )
      return {
        content: [
          {
            type: 'text',
            text: typeof result === 'string' ? result : JSON.stringify(result),
          },
        ],
      }
    },
  }
}

export function convertJBToolToWebMCP(jbTool: JBTool): WebMCPTool {
  const langchainTool = jbTool.tool.execute({})
  return convertLangChainToolToWebMCP(langchainTool)
}

export class WebMCPToolRegistry {
  private registeredTools = new Set<string>()

  register(tools: WebMCPTool[]) {
    if (!isWebMCPSupported()) {
      console.warn('WebMCP is not supported in this browser')
      return
    }

    window.navigator.modelContext!.provideContext({ tools })

    tools.forEach(tool => {
      this.registeredTools.add(tool.name)
    })
  }

  registerSingle(tool: WebMCPTool) {
    if (!isWebMCPSupported()) {
      console.warn('WebMCP is not supported in this browser')
      return
    }

    window.navigator.modelContext!.registerTool(tool)
    this.registeredTools.add(tool.name)
  }

  unregister(toolName: string) {
    if (!isWebMCPSupported()) {
      return
    }

    window.navigator.modelContext!.unregisterTool(toolName)
    this.registeredTools.delete(toolName)
  }

  unregisterAll() {
    if (!isWebMCPSupported()) {
      return
    }

    this.registeredTools.forEach(toolName => {
      window.navigator.modelContext!.unregisterTool(toolName)
    })
    this.registeredTools.clear()
  }

  getRegisteredTools() {
    return Array.from(this.registeredTools)
  }
}

export function createUserConfirmation(message: string) {
  return async (agent: WebMCPAgent) => {
    return agent.requestUserInteraction(
      () =>
        new Promise<boolean>(resolve => {
          const result = window.confirm(message)
          resolve(result)
        }),
    )
  }
}
