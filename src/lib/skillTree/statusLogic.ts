import type { Difficulty } from './progression'

export type SkillWeight = 'minor' | 'major' | 'keystone'
export type SkillCategory = string

export type SkillTreeNode = {
  id: string
  name: string
  category: SkillCategory
  difficulty: Difficulty
  description: string
  prerequisites: string[]
  weight: SkillWeight
  recommended_default?: boolean
}

export type NodeStatus = 'LOCKED' | 'AVAILABLE' | 'INSTALLED' | 'UPGRADE_AVAILABLE'

export function computeStatus(params: {
  node: SkillTreeNode
  installedKeys: Set<string>
  latestVersionByKey: Map<string, number>
  installedVersionByKey: Map<string, number>
  statusByKey?: Map<string, string>
  allNodesById: Map<string, SkillTreeNode>
}) {
  const { node, installedKeys, latestVersionByKey, installedVersionByKey, allNodesById } = params

  const prereqsMet = node.prerequisites.every(p => installedKeys.has(p))

  if (installedKeys.has(node.id)) {
    const installedV = installedVersionByKey.get(node.id) ?? null
    const latestV = latestVersionByKey.get(node.id) ?? null
    if (installedV != null && latestV != null && latestV > installedV) return 'UPGRADE_AVAILABLE'
    return 'INSTALLED'
  }

  if (!prereqsMet && node.prerequisites.length) return 'LOCKED'

  // If prereq nodes missing from config, treat as locked
  for (const p of node.prerequisites) {
    if (!allNodesById.has(p)) return 'LOCKED'
  }

  return 'AVAILABLE'
}
