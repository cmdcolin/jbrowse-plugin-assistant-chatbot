import PluginManager from '@jbrowse/core/PluginManager'
import { AbstractSessionModel } from '@jbrowse/core/util'

import { IChatWidgetModel } from '../components/model/ChatbotWidgetModel'

import { ApiKeyVaultTool } from './ApiKeyVault'
import { DocsTool } from './DocsTool'
import { makeRunJavaScriptTool } from './RunJavaScriptTool'

export function getTools(
  pluginManager: PluginManager,
  session: AbstractSessionModel,
  model?: IChatWidgetModel,
) {
  const help = String((window as unknown as { jb?: { help?: unknown } }).jb?.help ?? '')
  return {
    runJavascript: makeRunJavaScriptTool(help)(session),
    docs: DocsTool(undefined),
    ...(model && {
      apiKeyVault: ApiKeyVaultTool({
        provider: model.settingsForm.settings.provider,
        getApiKey: model.apiKeyVault.get,
      }),
    }),
  }
}
