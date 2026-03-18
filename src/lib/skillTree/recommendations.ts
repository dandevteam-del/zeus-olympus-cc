import type { SkillTreeNode } from './statusLogic'

export function recommendNodes(params: {
  nodes: SkillTreeNode[]
  installedKeys: Set<string>
  max?: number
}) {
  const { nodes, installedKeys, max = 10 } = params

  // Heuristic: nodes adjacent (distance 1-2) to installed cluster + recommended_default.
  const byId = new Map(nodes.map(n => [n.id, n]))

  function distanceToInstalled(start: SkillTreeNode) {
    if (installedKeys.has(start.id)) return 0
    const seen = new Set<string>()
    let frontier = [start.id]
    let d = 0
    while (frontier.length && d <= 3) {
      const next: string[] = []
      for (const id of frontier) {
        if (seen.has(id)) continue
        seen.add(id)
        const n = byId.get(id)
        if (!n) continue
        if (installedKeys.has(id)) return d
        for (const p of n.prerequisites) next.push(p)
      }
      frontier = next
      d++
    }
    return 999
  }

  const candidates = nodes
    .filter(n => !installedKeys.has(n.id))
    .map(n => ({
      node: n,
      dist: distanceToInstalled(n),
      base: n.recommended_default ? 0 : 1
    }))
    .sort((a, b) => (a.base - b.base) || (a.dist - b.dist))

  return candidates.slice(0, max).map(c => c.node.id)
}
