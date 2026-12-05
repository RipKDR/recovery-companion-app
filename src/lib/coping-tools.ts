import type {
  CopingToolEffectiveness,
  CopingToolUsage,
  ToolBestContext,
  ToolContext,
  ToolRecommendation,
} from '@/store/types'

function averageOrUndefined(values: number[]): number | undefined {
  return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined
}

function rangeOrUndefined(values: number[]): [number, number] | undefined {
  return values.length > 0 ? [Math.min(...values), Math.max(...values)] : undefined
}

/** Context ranges in which a tool produced a "better" outcome. */
function findBestContext(usagesWithOutcome: CopingToolUsage[]): ToolBestContext {
  const moods: number[] = []
  const cravings: number[] = []
  const scenes: string[] = []
  const triggerTypes: string[] = []
  usagesWithOutcome
    .filter((usage) => usage.outcome?.result === 'better')
    .forEach((usage) => {
      const context = usage.context ?? {}
      if (context.mood !== undefined) moods.push(context.mood)
      if (context.craving !== undefined) cravings.push(context.craving)
      if (context.sceneId) scenes.push(context.sceneId)
      if (context.triggerType) triggerTypes.push(context.triggerType)
    })
  return {
    mood: rangeOrUndefined(moods),
    craving: rangeOrUndefined(cravings),
    scenes: scenes.length > 0 ? [...new Set(scenes)] : undefined,
    triggerTypes: triggerTypes.length > 0 ? [...new Set(triggerTypes)] : undefined,
  }
}

/** Effectiveness = (better*2 + same) / rated uses, range 0-2; confidence grows to 1 at 10 rated uses. */
export function calculateToolEffectiveness(usages: CopingToolUsage[]): CopingToolEffectiveness {
  const rated = usages.filter((usage) => usage.outcome)
  const toolName = usages[0]?.toolName || 'unknown'
  if (rated.length === 0) {
    return {
      toolName,
      totalUses: usages.length,
      betterCount: 0,
      sameCount: 0,
      worseCount: 0,
      effectivenessScore: 0,
      confidenceScore: 0,
      bestContext: {},
      lastUpdatedISO: new Date().toISOString(),
    }
  }
  const betterCount = rated.filter((usage) => usage.outcome?.result === 'better').length
  const sameCount = rated.filter((usage) => usage.outcome?.result === 'same').length
  const worseCount = rated.filter((usage) => usage.outcome?.result === 'worse').length
  const cravingChanges = rated
    .map((usage) => usage.outcome?.cravingChange)
    .filter((change): change is number => change !== undefined)
  const moodChanges = rated
    .map((usage) => usage.outcome?.moodChange)
    .filter((change): change is number => change !== undefined)
  return {
    toolName,
    totalUses: usages.length,
    betterCount,
    sameCount,
    worseCount,
    effectivenessScore: (betterCount * 2 + sameCount * 1) / rated.length,
    averageCravingChange: averageOrUndefined(cravingChanges),
    averageMoodChange: averageOrUndefined(moodChanges),
    bestContext: findBestContext(rated),
    confidenceScore: Math.min(1, rated.length / 10),
    lastUpdatedISO: new Date().toISOString(),
  }
}

export function getRecommendedTools(
  context: ToolContext,
  effectiveness: Record<string, CopingToolEffectiveness>,
): ToolRecommendation[] {
  const recommendations: ToolRecommendation[] = []
  Object.values(effectiveness).forEach((tool) => {
    if (tool.totalUses < 3 || tool.confidenceScore < 0.3) return
    let contextMatch = false
    const matches: string[] = []
    if (context.craving !== undefined && tool.bestContext.craving) {
      const [low, high] = tool.bestContext.craving
      if (context.craving >= low && context.craving <= high) {
        contextMatch = true
        matches.push(`cravings are ${low}-${high}`)
      }
    }
    if (context.mood !== undefined && tool.bestContext.mood) {
      const [low, high] = tool.bestContext.mood
      if (context.mood >= low && context.mood <= high) {
        contextMatch = true
        matches.push(`mood is ${low}-${high}`)
      }
    }
    if (context.sceneId && tool.bestContext.scenes?.includes(context.sceneId)) {
      contextMatch = true
      matches.push('similar situations')
    }

    let reason = ''
    if (matches.length === 1) reason = `This has helped you before when ${matches[0]}`
    else if (matches.length === 2) reason = `This has helped you before when ${matches[0]} and ${matches[1]}`
    else if (matches.length > 2) {
      const last = matches.pop()
      reason = `This has helped you before when ${matches.join(', ')}, and ${last}`
    } else if (tool.effectivenessScore >= 1.5) {
      reason = `This has helped you ${Math.round((tool.betterCount / tool.totalUses) * 100)}% of the time`
    }

    if (reason) {
      recommendations.push({
        toolName: tool.toolName,
        reason,
        confidence: tool.confidenceScore >= 0.7 ? 'high' : tool.confidenceScore >= 0.4 ? 'medium' : 'low',
        contextMatch,
      })
    }
  })
  return recommendations.sort((a, b) => {
    const toolA = effectiveness[a.toolName]
    const toolB = effectiveness[b.toolName]
    return !toolA || !toolB ? 0 : toolB.effectivenessScore - toolA.effectivenessScore
  })
}

/** Tool name to "When <context>, try <tool>" for tools that reliably help. */
export function getPersonalPlaybook(effectiveness: Record<string, CopingToolEffectiveness>): Record<string, string> {
  const playbook: Record<string, string> = {}
  Object.values(effectiveness).forEach((tool) => {
    if (tool.totalUses < 3 || tool.effectivenessScore < 1.5) return
    const conditions: string[] = []
    if (tool.bestContext.craving) {
      const [low, high] = tool.bestContext.craving
      conditions.push(`cravings ${low}-${high}`)
    }
    if (tool.bestContext.mood) {
      const [low, high] = tool.bestContext.mood
      conditions.push(`mood ${low}-${high}`)
    }
    if (tool.bestContext.triggerTypes && tool.bestContext.triggerTypes.length > 0) {
      conditions.push(tool.bestContext.triggerTypes.join(' or '))
    }
    if (conditions.length > 0) playbook[tool.toolName] = `When ${conditions.join(' or ')}, try ${tool.toolName}`
  })
  return playbook
}
