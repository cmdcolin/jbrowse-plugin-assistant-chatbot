import BaseResult from '@jbrowse/core/TextSearch/BaseResults'
import { AbstractViewModel } from '@jbrowse/core/util'

import { TextSearcher, findFeature } from './FindFeatureTool'

jest.mock('./base', () => ({ createTool: jest.fn() }))

function hit(label: string, locString?: string) {
  return {
    getDisplayString: () => label,
    getLocation: () => locString,
    getTrackId: () => 'genes',
  } as BaseResult
}

function setup() {
  const search = jest.fn<
    ReturnType<TextSearcher['search']>,
    Parameters<TextSearcher['search']>
  >(() => Promise.resolve([hit('ctgA'), hit('EDEN', 'ctgA:1050..9000')]))
  const assemblies = [{ name: 'volvox', aliases: ['vvx'] }]
  const run = findFeature({
    assemblyManager: {
      assemblies,
      get: (name: string) =>
        assemblies.find(a => a.name === name || a.aliases.includes(name)),
    } as never,
    textSearchManager: { search },
    views: [
      { id: 'v1', type: 'LinearGenomeView', assemblyNames: ['volvox'] },
    ] as unknown as AbstractViewModel[],
  })
  return { search, run }
}

const args = { query: 'EDEN', searchType: 'exact', maxResults: 10 } as const

test('searches the view assembly by name and keeps located hits', async () => {
  const { search, run } = setup()
  const result = await run(args)
  expect(search).toHaveBeenCalledWith(
    { queryString: 'EDEN', searchType: 'exact' },
    'volvox',
  )
  expect(result.status).toBe('ok')
  expect(result.data).toEqual({
    assembly: 'volvox',
    candidates: [
      { label: 'EDEN', locString: 'ctgA:1050..9000', trackId: 'genes' },
    ],
  })
})

test('resolves an alias to the assembly name', async () => {
  const { search, run } = setup()
  const result = await run({ ...args, assembly: 'vvx' })
  expect(search.mock.calls[0][1]).toBe('volvox')
  expect(result.suggestions).toEqual([])
})

test('falls back to the view assembly when given an unknown one', async () => {
  const { search, run } = setup()
  const result = await run({ ...args, assembly: 'hg38' })
  expect(search.mock.calls[0][1]).toBe('volvox')
  expect(result.data?.assembly).toBe('volvox')
  expect(result.suggestions).toEqual([
    'Assembly hg38 is not loaded; searched volvox',
  ])
})
