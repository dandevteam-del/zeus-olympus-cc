import type { SkillTreeNode } from './statusLogic'

type RFNode = {
  id: string
  type: string
  position: { x: number; y: number }
  data: any
}

type RFEdge = {
  id: string
  source: string
  target: string
  type: string
  animated?: boolean
  data?: any
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function buildReactFlowGraph(params: {
  nodes: SkillTreeNode[]
  statusByKey: Map<string, string>
}): { rfNodes: RFNode[]; rfEdges: RFEdge[] } {
  const { nodes, statusByKey } = params

  const byId = new Map(nodes.map(n => [n.id, n]))

  // Topological sort by prerequisites depth
  const depthMap = new Map<string, number>()
  function getDepth(id: string): number {
    if (depthMap.has(id)) return depthMap.get(id)!
    const n = byId.get(id)
    if (!n || n.prerequisites.length === 0) {
      depthMap.set(id, 0)
      return 0
    }
    const d = 1 + Math.max(...n.prerequisites.map(p => getDepth(p)))
    depthMap.set(id, d)
    return d
  }
  for (const n of nodes) getDepth(n.id)

  // Group by depth
  const byDepth = new Map<number, SkillTreeNode[]>()
  for (const n of nodes) {
    const d = depthMap.get(n.id) ?? 0
    if (!byDepth.has(d)) byDepth.set(d, [])
    byDepth.get(d)!.push(n)
  }

  const rng = mulberry32(42)
  const rfNodes: RFNode[] = []
  const rfEdges: RFEdge[] = []

  const xGap = 300
  const yGap = 150

  for (const [depth, group] of byDepth.entries()) {
    const yOffset = -(group.length - 1) * yGap / 2
    group.forEach((n, i) => {
      const status = statusByKey.get(n.id) ?? 'LOCKED'
      rfNodes.push({
        id: n.id,
        type: 'skillNode',
        position: { x: depth * xGap + (rng() - 0.5) * 20, y: yOffset + i * yGap + (rng() - 0.5) * 20 },
        data: { ...n, status }
      })

      for (const prereq of n.prerequisites) {
        rfEdges.push({
          id: `${prereq}->${n.id}`,
          source: prereq,
          target: n.id,
          type: 'smoothstep',
          animated: status === 'AVAILABLE'
        })
      }
    })
  }

  return { rfNodes, rfEdges }
}
