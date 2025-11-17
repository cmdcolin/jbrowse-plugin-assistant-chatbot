import {
  AbstractViewModel,
  AssemblyManager,
  IAnyStateTreeNode,
  TextSearchManager,
} from '@jbrowse/core/util'
import { LinearGenomeViewModel } from '@jbrowse/plugin-linear-genome-view'
import {
  checkRef,
  fetchResults,
  navToOption,
} from '@jbrowse/plugin-linear-genome-view/dist/searchUtils'
import { z } from 'zod'

import { createWebMCPTool, WebMCPToolDefinition } from './bridge'
import { WebMCPAgent, WebMCPTool } from './types'

export function createJBrowseWebMCPTools({
  jbrowse,
  views,
  assemblyManager,
  textSearchManager,
}: {
  jbrowse: IAnyStateTreeNode
  views: AbstractViewModel[]
  assemblyManager: AssemblyManager
  textSearchManager?: TextSearchManager
}): WebMCPTool[] {
  return [
    createToggleTracksWebMCPTool(views),
    createNavigateLinearGenomeViewWebMCPTool(views),
    createSearchAndNavigateLGVWebMCPTool({
      assemblyManager,
      textSearchManager,
      views,
    }),
    createViewsWebMCPTool(views),
    createJBrowseConfigWebMCPTool(jbrowse),
  ]
}

function createToggleTracksWebMCPTool(
  views: AbstractViewModel[],
): WebMCPTool {
  return createWebMCPTool({
    name: 'ToggleTracks',
    description: 'Show a track in the first linear genome view',
    schema: z.object({
      trackId: z.string().describe('The ID of the track to show'),
    }),
    async execute({ trackId }, _agent) {
      const lgviews: LinearGenomeViewModel[] = views.filter(
        view => view.type === 'LinearGenomeView',
      ) as LinearGenomeViewModel[]

      if (lgviews.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: 'No Linear Genome View found in the current session',
            },
          ],
        }
      }

      lgviews[0].showTrack(trackId)
      return {
        content: [
          {
            type: 'text',
            text: `Successfully displayed track "${trackId}" in Linear Genome View`,
          },
        ],
      }
    },
  })
}

function createNavigateLinearGenomeViewWebMCPTool(
  views: AbstractViewModel[],
): WebMCPTool {
  return createWebMCPTool({
    name: 'NavigateLinearGenomeView',
    description: 'Moves and zooms a linear genome view to a specific location',
    schema: z.object({
      locString: z
        .string()
        .describe(
          'Location string - e.g. "chr1:1-100", "chr1:1-100 chr2:1-100", "chr 1 100"',
        ),
    }),
    async execute({ locString }, _agent) {
      const lgviews: LinearGenomeViewModel[] = views.filter(
        view => view.type === 'LinearGenomeView',
      ) as LinearGenomeViewModel[]

      if (lgviews.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: 'No Linear Genome View found in the current session',
            },
          ],
        }
      }

      await Promise.all(
        lgviews.map(lgview =>
          lgview.navToLocString(locString, lgview.assemblyNames[0]),
        ),
      )

      return {
        content: [
          {
            type: 'text',
            text: `Successfully navigated to ${locString} in ${lgviews.length} view(s)`,
          },
        ],
      }
    },
  })
}

function createSearchAndNavigateLGVWebMCPTool({
  assemblyManager,
  textSearchManager,
  views,
}: {
  assemblyManager: AssemblyManager
  textSearchManager?: TextSearchManager
  views: AbstractViewModel[]
}): WebMCPTool {
  return createWebMCPTool({
    name: 'SearchAndNavigateLGV',
    description:
      'Search indexed features and navigate to the first result in all linear genome views',
    schema: z.object({
      query: z
        .string()
        .describe(
          'Feature search string, for example a gene name, protein, or transcript ID',
        ),
    }),
    async execute({ query }, agent) {
      const lgviews: LinearGenomeViewModel[] = views.filter(
        view => view.type === 'LinearGenomeView',
      ) as LinearGenomeViewModel[]

      if (lgviews.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: 'No Linear Genome View found in the current session',
            },
          ],
        }
      }

      const results: Array<{ view: string; result: string | null }> = []

      for (const lgview of lgviews) {
        const assembly = await assemblyManager.waitForAssembly(
          lgview.assemblyNames[0],
        )

        if (!assembly) {
          results.push({
            view: lgview.id,
            result: 'Assembly not found',
          })
          continue
        }

        const allRefs = assembly?.allRefNamesWithLowerCase ?? []

        if (query.split(' ').every(entry => checkRef(entry, allRefs))) {
          await lgview.navToLocString(query, assembly.name)
          results.push({
            view: lgview.id,
            result: `Navigated to location: ${query}`,
          })
        } else {
          const searchScope = lgview.searchScope(assembly.name)
          const searchResults = await fetchResults({
            queryString: query,
            searchType: 'exact',
            searchScope,
            rankSearchResults: lgview.rankSearchResults.bind(lgview),
            textSearchManager,
            assembly,
          })

          if (searchResults.length > 1) {
            const shouldNavigate = await agent.requestUserInteraction(
              () =>
                new Promise<boolean>(resolve => {
                  const confirmed = window.confirm(
                    `Found ${searchResults.length} results for "${query}". Navigate to the first result?`,
                  )
                  resolve(confirmed)
                }),
            )

            if (shouldNavigate && searchResults.length > 0) {
              await navToOption({
                option: searchResults[0],
                model: lgview,
                assemblyName: assembly.name,
              })
              results.push({
                view: lgview.id,
                result: `Navigated to first of ${searchResults.length} results`,
              })
            } else {
              results.push({
                view: lgview.id,
                result: `Found ${searchResults.length} results (navigation cancelled)`,
              })
            }
          } else if (searchResults.length === 1) {
            await navToOption({
              option: searchResults[0],
              model: lgview,
              assemblyName: assembly.name,
            })
            results.push({
              view: lgview.id,
              result: 'Navigated to search result',
            })
          } else {
            await lgview.navToLocString(query, assembly.name)
            results.push({
              view: lgview.id,
              result: `No search results found, attempted navigation to: ${query}`,
            })
          }
        }
      }

      return {
        content: [
          {
            type: 'text',
            text: results.map(r => `${r.view}: ${r.result}`).join('\n'),
          },
        ],
      }
    },
  })
}

function createViewsWebMCPTool(views: AbstractViewModel[]): WebMCPTool {
  return createWebMCPTool({
    name: 'Views',
    description: 'Display info about all views in the JBrowse session',
    schema: z.object({}),
    async execute({}, _agent) {
      const viewInfo = views.map(view => ({
        id: view.id,
        type: view.type,
        displayName: view.displayName,
      }))

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(viewInfo, null, 2),
          },
        ],
      }
    },
  })
}

function createJBrowseConfigWebMCPTool(
  jbrowse: IAnyStateTreeNode,
): WebMCPTool {
  return createWebMCPTool({
    name: 'JBrowseConfig',
    description: "Get the current config.json of the user's JBrowse session",
    schema: z.object({}),
    async execute({}, _agent) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(jbrowse, null, 2),
          },
        ],
      }
    },
  })
}
