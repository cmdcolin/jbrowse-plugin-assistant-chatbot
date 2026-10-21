import { z } from 'zod'

import { agentDocs } from './agentDocs.generated'
import { ToolEnvelope, err, ok } from './ToolEnvelope'
import { createTool } from './base'

const SECTION_LIMIT = 7000

function headings(text: string) {
  return text
    .split('\n')
    .filter(line => /^#{1,3} /.test(line))
    .map(line => line.replace(/^#+ /, ''))
}

function section(text: string, wanted: string) {
  const lines = text.split('\n')
  const start = lines.findIndex(
    line => /^#{1,3} /.test(line) && line.toLowerCase().includes(wanted),
  )
  if (start === -1) {
    return undefined
  }
  const level = /^#+/.exec(lines[start])![0].length
  let end = lines.length
  for (let i = start + 1; i < lines.length; i++) {
    const match = /^(#+) /.exec(lines[i])
    if (match && match[1].length <= level) {
      end = i
      break
    }
  }
  return lines.slice(start, end).join('\n')
}

export const DocsTool = createTool({
  name: 'docs',
  description:
    'Read the JBrowse agent documentation. Call with no arguments to list the pages. Give a page to list its sections, and a page with a section name to read that section. Pages: orientation, live_model (the jb library and the live session), recipes (verified snippets for common tasks), hosted_data (hosted genomes and tracks).',
  schema: z.object({
    page: z.string().optional(),
    section: z.string().optional(),
  }),
  factory_fn:
    (_args: undefined) =>
    // eslint-disable-next-line @typescript-eslint/require-await
    async ({ page, section: wanted }): Promise<ToolEnvelope<unknown>> => {
      if (!page) {
        return ok('Documentation pages', Object.keys(agentDocs))
      }
      const text = agentDocs[page]
      if (text === undefined) {
        return err(`No page named ${page}`, Object.keys(agentDocs))
      }
      if (!wanted) {
        return ok(`Sections of ${page}`, headings(text))
      }
      const found = section(text, wanted.toLowerCase())
      if (found === undefined) {
        return err(`No section matching ${wanted} in ${page}`, headings(text))
      }
      return ok(
        `Section of ${page}`,
        found.length > SECTION_LIMIT
          ? `${found.slice(0, SECTION_LIMIT)}\n[truncated ${found.length - SECTION_LIMIT} characters; ask for a narrower section]`
          : found,
      )
    },
})
