interface SessionLike {
  assemblyManager: { assemblies: { name: string; aliases?: string[] }[] }
  views: { id: string; type: string; assemblyNames?: string[] }[]
}

export function describeSession({ assemblyManager, views }: SessionLike) {
  const assemblies = assemblyManager.assemblies.map(({ name, aliases }) =>
    aliases?.length ? `${name} (aliases: ${aliases.join(', ')})` : name,
  )
  const lines = [
    assemblies.length
      ? `Loaded assemblies: ${assemblies.join('; ')}. Pass one of these names as any tool's assembly argument.`
      : 'No assemblies are loaded.',
    views.length ? 'Open views:' : 'No views are open.',
    ...views.map(
      ({ id, type, assemblyNames }) =>
        `- ${type} id=${id}${assemblyNames?.length ? ` assembly=${assemblyNames.join(',')}` : ''}`,
    ),
  ]
  return lines.join('\n')
}
