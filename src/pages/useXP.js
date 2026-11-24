import { useCallback } from 'react'
import { useStored } from '../hooks/useStored.js'

export const XP_THRESHOLDS = [0, 100, 160, 240, 340, 480, 660, 900, 1200, 1600]
export const MAX_LEVEL = XP_THRESHOLDS.length
export const XP_PER_GEM = 2
export const XP_COMBO_BONUS = [0, 0, 10, 20, 35, 50]

export const LEVEL_REWARDS = [
  null,
  { gems: 50, label: '🔓 iniciante desbloqueado' },
  { gems: 75, label: '🔓 explorador desbloqueado' },
  { gems: 100, label: '🔓 desafiante desbloqueado' },
  { gems: 150, label: '🔓 especialista desbloqueado' },
  { gems: 200, label: '🔓 mestre desbloqueado' },
  { gems: 250, label: '🔓 grande mestre desbloqueado' },
  { gems: 300, label: '🔓 lendário desbloqueado' },
  { gems: 400, label: '🔓 campeão desbloqueado' },
  { gems: 500, label: '🔓 supremo desbloqueado' },
]

const LEVEL_NAMES = [
  '', 'iniciante', 'explorador', 'desafiante', 'especialista',
  'mestre', 'grande mestre', 'lendário', 'campeão', 'supremo', 'supremo+',
]

export function getLevelName(level) {
  return LEVEL_NAMES[Math.min(level, LEVEL_NAMES.length - 1)] || `nível ${level}`
}

export function computeLevel(totalXP) {
  let level = 1
  let remaining = Math.max(0, Number(totalXP) || 0)

  for (let index = 1; index < XP_THRESHOLDS.length; index++) {
    if (remaining < XP_THRESHOLDS[index]) break
    remaining -= XP_THRESHOLDS[index]
    level++
  }

  if (level >= MAX_LEVEL) {
    return { level: MAX_LEVEL, xpIntoLevel: remaining, xpNeeded: 0, isCapped: true }
  }

  return {
    level,
    xpIntoLevel: remaining,
    xpNeeded: XP_THRESHOLDS[level] || 0,
    isCapped: false,
  }
}

export function calcMatchXP(gemsRemoved, combo) {
  const base = Math.max(0, Number(gemsRemoved) || 0) * XP_PER_GEM
  const bonus = XP_COMBO_BONUS[Math.min(Math.max(0, combo), XP_COMBO_BONUS.length - 1)] || 0
  return base + bonus
}

export function useXP() {
  const [storedXP, setStoredXP] = useStored('gems-xp', 0)
  const totalXP = Math.max(0, Number.isFinite(Number(storedXP)) ? Number(storedXP) : 0)
  const levelState = computeLevel(totalXP)

  const addXP = useCallback((amount) => {
    const increment = Math.floor(Number(amount))
    if (!Number.isFinite(increment) || increment <= 0) return []

    const next = totalXP + increment
    const previousLevel = computeLevel(totalXP).level
    const nextLevel = computeLevel(next).level
    const levelUps = []

    for (let level = previousLevel + 1; level <= nextLevel; level++) {
      levelUps.push({ level, reward: LEVEL_REWARDS[level - 1] || null })
    }

    setStoredXP(next)
    return levelUps
  }, [setStoredXP, totalXP])

  const resetXP = useCallback(() => setStoredXP(0), [setStoredXP])

  return {
    totalXP,
    ...levelState,
    levelName: getLevelName(levelState.level),
    addXP,
    resetXP,
  }
}
