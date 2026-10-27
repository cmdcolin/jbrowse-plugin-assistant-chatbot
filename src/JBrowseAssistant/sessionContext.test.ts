import { describeSession } from './sessionContext'

test('names the loaded assemblies and open views', () => {
  expect(
    describeSession({
      assemblyManager: {
        assemblies: [{ name: 'volvox', aliases: ['vvx'] }, { name: 'yeast' }],
      },
      views: [
        { id: 'v1', type: 'LinearGenomeView', assemblyNames: ['volvox'] },
        { id: 'v2', type: 'CircularView' },
      ],
    }),
  ).toBe(
    [
      "Loaded assemblies: volvox (aliases: vvx); yeast. Pass one of these names as any tool's assembly argument.",
      'Open views:',
      '- LinearGenomeView id=v1 assembly=volvox',
      '- CircularView id=v2',
    ].join('\n'),
  )
})

test('says when nothing is loaded or open', () => {
  expect(
    describeSession({ assemblyManager: { assemblies: [] }, views: [] }),
  ).toBe('No assemblies are loaded.\nNo views are open.')
})
