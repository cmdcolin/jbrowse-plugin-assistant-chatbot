import BaseResult from '@jbrowse/core/TextSearch/BaseResults'
import { AbstractViewModel, AssemblyManager } from '@jbrowse/core/util'
import { z } from 'zod'

import { ToolEnvelope, err, needsInput, ok } from './ToolEnvelope'
import { createTool } from './base'

// JBrowse 5's TextSearchManager.search takes the assembly name where JBrowse 4
// took a SearchScope and a ranking function
export interface TextSearcher {
  search(
    args: { queryString: string; searchType?: 'exact' | 'prefix' },
    assemblyName: string,
  ): Promise<BaseResult[]>
}

export interface FindFeatureData {
  assembly?: string
  candidates: {
    label: string
    locString: string
    trackId?: string
  }[]
}

const schema = z.object({
  query: z.string().min(1),
  assembly: z.string().optional(),
  searchType: z.enum(['exact', 'prefix', 'fuzzy']).optional().default('exact'),
  maxResults: z.number().int().positive().max(50).optional().default(10),
  viewId: z.string().optional(),
})

export const findFeature =
  ({
    assemblyManager,
    textSearchManager,
    views,
  }: {
    assemblyManager: Pick<AssemblyManager, 'get' | 'assemblies'>
    textSearchManager?: TextSearcher
    views: AbstractViewModel[]
  }) =>
  async ({
    query,
    assembly,
    searchType,
    maxResults,
    viewId,
  }: z.output<typeof schema>): Promise<ToolEnvelope<FindFeatureData>> => {
    const lgviews = views.filter(
      view => view.type === 'LinearGenomeView',
    ) as (AbstractViewModel & { assemblyNames?: string[] })[]
    const view =
      (viewId ? lgviews.find(v => v.id === viewId) : lgviews[0]) ?? lgviews[0]

    if (!view) {
      return err('No Linear Genome View is open', { candidates: [] }, [
        'Open a LinearGenomeView and retry feature search',
      ])
    }

    const requested = assembly ? assemblyManager.get(assembly)?.name : undefined
    const assemblyName = requested ?? view.assemblyNames?.[0]
    if (!assemblyName) {
      const assemblyOptions = assemblyManager.assemblies
        .map(a => a.name)
        .filter(Boolean)
      return needsInput(
        'Assembly is required to search features',
        { candidates: [] },
        assemblyOptions.length
          ? [`Specify assembly, for example: ${assemblyOptions[0]}`]
          : ['Specify assembly by name'],
      )
    }

    if (!textSearchManager) {
      return err('Text search is unavailable', { candidates: [] })
    }
    const results = await textSearchManager.search(
      {
        queryString: query,
        searchType: searchType === 'fuzzy' ? undefined : searchType,
      },
      assemblyName,
    )

    const candidates = results
      .filter(r => r.getLocation())
      .slice(0, maxResults)
      .map(r => ({
        label: r.getDisplayString(),
        locString: r.getLocation()!,
        trackId: r.getTrackId(),
      }))
    const suggestions =
      assembly && !requested
        ? [`Assembly ${assembly} is not loaded; searched ${assemblyName}`]
        : []

    return candidates.length
      ? ok(
          'Feature candidates retrieved',
          { assembly: assemblyName, candidates },
          suggestions,
        )
      : ok('No feature matches found', { assembly: assemblyName, candidates }, [
          ...suggestions,
          'Try a different identifier or a coordinate range',
        ])
  }

export const FindFeatureTool = createTool({
  name: 'FindFeature',
  description:
    'Search indexed features and return ranked candidate locations without navigating',
  schema,
  factory_fn: findFeature,
})
