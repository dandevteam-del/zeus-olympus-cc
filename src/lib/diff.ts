export type DiffSummary = {
  added: string[]
  removed: string[]
  changed: string[]
}

export function computeDiff(params: {
  prev: Array<{ path: string; sha256: string }>
  next: Array<{ path: string; sha256: string }>
}): DiffSummary {
  const prevMap = new Map(params.prev.map(f => [f.path, f.sha256]))
  const nextMap = new Map(params.next.map(f => [f.path, f.sha256]))

  const added: string[] = []
  const removed: string[] = []
  const changed: string[] = []

  for (const [p, sha] of nextMap.entries()) {
    if (!prevMap.has(p)) added.push(p)
    else if (prevMap.get(p) !== sha) changed.push(p)
  }
  for (const p of prevMap.keys()) {
    if (!nextMap.has(p)) removed.push(p)
  }

  return { added: added.sort(), removed: removed.sort(), changed: changed.sort() }
}
