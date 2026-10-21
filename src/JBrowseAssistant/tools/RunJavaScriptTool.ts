import { AbstractSessionModel } from '@jbrowse/core/util'
import { z } from 'zod'

import { ToolEnvelope, err, ok } from './ToolEnvelope'
import { createTool } from './base'

const RESULT_LIMIT = 8000
const approvalKey = 'chatbot-jb-approval'

const BASE_DESCRIPTION = `Run JavaScript against the live JBrowse session. The code is the body of an async function with \`jb\` (the helper library) and \`session\` in scope; return a value to read it back. Keep results small: use jb.listTracks(search, limit) and jb.sessionSummary(), and never dump the whole catalog. After changing state, read it back before you say it worked. The jb contract follows.`

function stringify(value: unknown) {
  const seen = new WeakSet<object>()
  const text = JSON.stringify(
    value,
    (_key, v) => {
      if (typeof v === 'object' && v !== null) {
        if (seen.has(v)) {
          return '[circular]'
        }
        seen.add(v)
      }
      return typeof v === 'function' ? '[function]' : v
    },
    1,
  )
  if (text === undefined) {
    return 'undefined'
  }
  return text.length > RESULT_LIMIT
    ? `${text.slice(0, RESULT_LIMIT)}\n[truncated ${text.length - RESULT_LIMIT} characters; return less]`
    : text
}

export function makeRunJavaScriptTool(help: string) {
  return createTool({
    name: 'run_javascript',
    description: `${BASE_DESCRIPTION}\n\n${help}`,
    schema: z.object({ code: z.string() }),
    factory_fn:
      (session: AbstractSessionModel) =>
      async ({ code }): Promise<ToolEnvelope<unknown>> => {
        const jb = (window as unknown as { jb?: unknown }).jb
        if (!jb) {
          return err('window.jb is not available in this page')
        }
        const approve = localStorage.getItem(approvalKey) !== 'off'
        if (approve && !window.confirm(`Run this code?\n\n${code}`)) {
          return err('The user declined to run this code')
        }
        try {
          const AsyncFunction = Object.getPrototypeOf(async () => {})
            .constructor as new (...args: string[]) => (
            ...values: unknown[]
          ) => Promise<unknown>
          const value = await new AsyncFunction('jb', 'session', code)(
            jb,
            session,
          )
          return ok('Ran', stringify(value))
        } catch (e) {
          return err(e instanceof Error ? e.message : String(e))
        }
      },
  })
}
