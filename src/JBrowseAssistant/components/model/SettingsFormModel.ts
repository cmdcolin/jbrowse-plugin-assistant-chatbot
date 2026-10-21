import { localStorageGetItem, localStorageSetItem } from '@jbrowse/core/util'
import { Instance, types } from '@jbrowse/mobx-state-tree'
import { z } from 'zod'

import {
  ChatModelProvider,
  ChatModelProviders,
} from '@/JBrowseAssistant/agent/ChatModel'

const settingsLocalStorageKey = 'chatbot-settings'

const ProviderSettingsSchema = z
  .object({
    baseUrl: z.string().optional(),
    model: z.string().min(1, 'Model name is required'),
    systemPrompt: z.string().optional(),
    temperature: z.number().min(0).max(100).optional(),
  })
  .optional()

export const SettingsFormSchema = z.object({
  provider: z.enum(ChatModelProviders),
  providerSettings: z.object({
    openai: ProviderSettingsSchema,
    anthropic: ProviderSettingsSchema,
    google: ProviderSettingsSchema,
    ollama: ProviderSettingsSchema,
  }),
  defaultSystemPrompt: z.string(),
  useProviderSystemPrompt: z.boolean(),
})
export type Settings = z.infer<typeof SettingsFormSchema>

const settingsFormDefaults: Settings = {
  provider: 'openai',
  defaultSystemPrompt: `
You control the user's running JBrowse 2 session with the run_javascript tool, which runs an async function body with \`jb\` and \`session\` in scope. Read the tool description for the jb contract and call the docs tool for details and verified recipes. Check the result by reading state back before saying a task is done. Keep answers short.
`,
  useProviderSystemPrompt: false,
  providerSettings: {
    openai: {
      model: 'gpt-4o-mini',
    },
    anthropic: {
      model: 'claude-3-5-haiku-latest',
    },
    google: {
      model: 'gemini-2.5-flash-lite',
    },
    ollama: {
      baseUrl: 'http://localhost:11434',
      model: 'qwen3:0.6b',
    },
  },
}

export const SettingsFormModel = types
  .model({
    settings: types.optional(types.frozen<Settings>(), () => {
      const settingsStr = localStorageGetItem(settingsLocalStorageKey)
      if (!settingsStr) return settingsFormDefaults
      const parsed = SettingsFormSchema.safeParse(JSON.parse(settingsStr))
      return parsed.success ? parsed.data : settingsFormDefaults
    }),
  })
  .actions(self => ({
    set(settings: Settings) {
      localStorageSetItem(settingsLocalStorageKey, JSON.stringify(settings))
      self.settings = settings
    },
    setProvider(provider: ChatModelProvider) {
      self.settings = {
        ...self.settings,
        provider,
      }
      localStorageSetItem(
        settingsLocalStorageKey,
        JSON.stringify(self.settings),
      )
    },
    clear() {
      localStorageSetItem(settingsLocalStorageKey, '')
    },
  }))
export interface ISettingsFormModel
  extends Instance<typeof SettingsFormModel> {}
