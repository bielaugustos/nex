import { useCallback, useRef } from 'react'
import { useStored } from '../hooks/useStored.js'

export const ACHIEVEMENTS = [
  { id: 'first_match', label: 'primeira combinação', desc: 'faça sua primeira combinação', icon: '✨', reward: { gems: 10, xp: 15 }, hidden: false, condition: (s) => s.totalMatches >= 1 },
  { id: 'first_power', label: 'poder descoberto', desc: 'ative um superpoder pela primeira vez', icon: '⚡', reward: { gems: 20, xp: 30 }, hidden: false, condition: (s) => s.totalPowers >= 1 },
  { id: 'first_combo', label: 'cascata!', desc: 'faça sua primeira cascata (combo x2)', icon: '🔥', reward: { gems: 25, xp: 35 }, hidden: false, condition: (s) => s.maxCombo >= 2 },
  { id: 'matches_50', label: 'metade do caminho', desc: 'faça 50 combinações', icon: '💫', reward: { gems: 50, xp: 60 }, hidden: false, condition: (s) => s.totalMatches >= 50 },
  { id: 'matches_200', label: 'veterano', desc: 'faça 200 combinações', icon: '🏅', reward: { gems: 100, xp: 120 }, hidden: false, condition: (s) => s.totalMatches >= 200 },
  { id: 'matches_1000', label: 'mestre das gems', desc: 'faça 1000 combinações', icon: '👑', reward: { gems: 300, xp: 400 }, hidden: false, condition: (s) => s.totalMatches >= 1000 },
  { id: 'remove_100', label: 'colecionador', desc: 'remova 100 gems', icon: '💎', reward: { gems: 30, xp: 40 }, hidden: false, condition: (s) => s.totalGemsRemoved >= 100 },
  { id: 'remove_500', label: 'destruidor', desc: 'remova 500 gems', icon: '💥', reward: { gems: 80, xp: 100 }, hidden: false, condition: (s) => s.totalGemsRemoved >= 500 },
  { id: 'remove_2000', label: 'aniquilador', desc: 'remova 2000 gems', icon: '☄️', reward: { gems: 200, xp: 250 }, hidden: false, condition: (s) => s.totalGemsRemoved >= 2000 },
  { id: 'combo_great', label: 'grande cascata', desc: 'alcance combo x3', icon: '🌊', reward: { gems: 50, xp: 70 }, hidden: false, condition: (s) => s.maxCombo >= 3 },
  { id: 'combo_amazing', label: 'cascata impressionante', desc: 'alcance combo x4', icon: '🌪️', reward: { gems: 100, xp: 130 }, hidden: false, condition: (s) => s.maxCombo >= 4 },
  { id: 'combo_legendary', label: 'lendário', desc: 'alcance combo x5', icon: '🌟', reward: { gems: 200, xp: 250 }, hidden: false, condition: (s) => s.maxCombo >= 5 },
  { id: 'all_powers', label: 'arsenal completo', desc: 'use todos os tipos de superpoder', icon: '🔮', reward: { gems: 75, xp: 100 }, hidden: false, condition: (s) => Object.keys(s.powerCounts).length >= 3 },
  { id: 'power_10', label: 'destrinchador', desc: 'ative 10 superpoderes no total', icon: '⚡', reward: { gems: 90, xp: 120 }, hidden: false, condition: (s) => s.totalPowers >= 10 },
  { id: 'lightning_master', label: 'senhor do raio', desc: 'use o raio 10 vezes', icon: '🌩️', reward: { gems: 60, xp: 80 }, hidden: false, condition: (s) => (s.powerCounts.lightning || 0) >= 10 },
  { id: 'explosion_master', label: 'senhor da explosão', desc: 'use a explosão 10 vezes', icon: '💣', reward: { gems: 60, xp: 80 }, hidden: false, condition: (s) => (s.powerCounts.red || 0) >= 10 },
  { id: 'match_6', label: 'grande combinação', desc: 'remova 6+ gems em uma combinação', icon: '🎯', reward: { gems: 40, xp: 55 }, hidden: false, condition: (s) => s.biggestMatch >= 6 },
  { id: 'match_10', label: 'combinação épica', desc: 'remova 10+ gems em uma combinação', icon: '🏆', reward: { gems: 150, xp: 200 }, hidden: true, condition: (s) => s.biggestMatch >= 10 },
  { id: 'level_5', label: 'metade do mestre', desc: 'alcance o nível 5', icon: '⭐', reward: { gems: 100, xp: 0 }, hidden: false, condition: (s) => s.maxLevel >= 5 },
  { id: 'level_max', label: 'supremo', desc: 'alcance o nível máximo', icon: '💜', reward: { gems: 500, xp: 0 }, hidden: false, condition: (s) => s.maxLevel >= 10 },
  { id: 'shuffle_5', label: 'misturador', desc: 'embaralhe o tabuleiro 5 vezes', icon: '🔀', reward: { gems: 30, xp: 40 }, hidden: true, condition: (s) => s.shuffleCount >= 5 },
  { id: 'gems_1000', label: 'rico em gems', desc: 'ganhe 1000 gems no total', icon: '💰', reward: { gems: 150, xp: 200 }, hidden: true, condition: (s) => s.totalGemsEarned >= 1000 },
  { id: 'daily_streak', label: 'dedicado', desc: 'complete missões diárias 3 dias seguidos', icon: '📅', reward: { gems: 200, xp: 250 }, hidden: true, condition: (s) => s.dailyStreak >= 3 },
]

const defaultStats = () => ({
  totalMatches: 0, totalGemsRemoved: 0, totalGemsEarned: 0, totalCombos: 0,
  maxCombo: 0, totalPowers: 0, powerCounts: {}, shuffleCount: 0,
  biggestMatch: 0, maxLevel: 1, dailyStreak: 0,
})

function normalizeStats(value) {
  const defaults = defaultStats()
  return {
    ...defaults,
    ...(value && typeof value === 'object' ? value : {}),
    powerCounts: { ...defaults.powerCounts, ...(value?.powerCounts || {}) },
  }
}

export function useAchievements() {
  const [storedUnlocked, setStoredUnlocked] = useStored('gems-achievements-v1', [])
  const [storedStats, setStoredStats] = useStored('gems-achiev-stats-v1', defaultStats())
  const unlockedRef = useRef(new Set(Array.isArray(storedUnlocked) ? storedUnlocked : []))
  const statsRef = useRef(normalizeStats(storedStats))

  const dispatchGameEvent = useCallback((event) => {
    const previous = statsRef.current
    const next = { ...previous, powerCounts: { ...previous.powerCounts } }

    if (event.type === 'match') {
      next.totalMatches += 1
      next.totalGemsRemoved += event.gemsRemoved || 0
      next.totalGemsEarned += event.gemsEarned || 0
      if ((event.combo || 1) >= 2) next.totalCombos += 1
      next.maxCombo = Math.max(next.maxCombo, event.combo || 1)
      next.biggestMatch = Math.max(next.biggestMatch, event.gemsRemoved || 0)
    } else if (event.type === 'power') {
      next.totalPowers += 1
      next.powerCounts[event.power] = (next.powerCounts[event.power] || 0) + 1
    } else if (event.type === 'shuffle') {
      next.shuffleCount += 1
    } else if (event.type === 'level') {
      next.maxLevel = Math.max(next.maxLevel, event.level || 1)
    } else if (event.type === 'daily_complete') {
      next.dailyStreak += 1
    }

    const nextUnlocked = new Set(unlockedRef.current)
    const rewards = []
    ACHIEVEMENTS.forEach((achievement) => {
      if (nextUnlocked.has(achievement.id) || !achievement.condition(next, event)) return
      nextUnlocked.add(achievement.id)
      rewards.push({ id: achievement.id, label: achievement.label, desc: achievement.desc, icon: achievement.icon, gems: achievement.reward.gems, xp: achievement.reward.xp })
    })

    statsRef.current = next
    unlockedRef.current = nextUnlocked
    setStoredStats(next)
    if (rewards.length) setStoredUnlocked([...nextUnlocked])
    return rewards
  }, [setStoredStats, setStoredUnlocked])

  const resetAchievements = useCallback(() => {
    const empty = new Set()
    const stats = defaultStats()
    unlockedRef.current = empty
    statsRef.current = stats
    setStoredUnlocked([])
    setStoredStats(stats)
  }, [setStoredStats, setStoredUnlocked])

  const achievements = ACHIEVEMENTS
    .map((achievement) => ({ ...achievement, isUnlocked: unlockedRef.current.has(achievement.id) }))

  return { achievements, unlocked: unlockedRef.current, stats: statsRef.current, dispatchGameEvent, resetAchievements }
}
