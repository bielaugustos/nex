import { useCallback, useRef, useState } from 'react'
import { useStored } from '../hooks/useStored.js'

export const ALL_MISSIONS_BONUS = { gems: 150, xp: 200, label: '🎉 todas as missões completas!' }

export const MISSION_POOL = [
  { id: 'match_3', label: 'faça 3 combinações', goal: 3, unit: 'combinações', reward: { gems: 20, xp: 30 }, type: 'basic', condition: (ev) => ev.type === 'match' ? 1 : 0 },
  { id: 'match_10', label: 'faça 10 combinações', goal: 10, unit: 'combinações', reward: { gems: 50, xp: 70 }, type: 'basic', condition: (ev) => ev.type === 'match' ? 1 : 0 },
  { id: 'remove_30', label: 'remova 30 gems', goal: 30, unit: 'gems', reward: { gems: 40, xp: 50 }, type: 'basic', condition: (ev) => ev.type === 'match' ? ev.gemsRemoved || 0 : 0 },
  { id: 'remove_80', label: 'remova 80 gems', goal: 80, unit: 'gems', reward: { gems: 80, xp: 100 }, type: 'basic', condition: (ev) => ev.type === 'match' ? ev.gemsRemoved || 0 : 0 },
  { id: 'combo_2', label: 'faça um combo x2', goal: 1, unit: 'combo', reward: { gems: 30, xp: 40 }, type: 'combo', condition: (ev) => ev.type === 'match' && ev.combo >= 2 ? 1 : 0 },
  { id: 'combo_3', label: 'faça um combo x3', goal: 1, unit: 'combo', reward: { gems: 60, xp: 80 }, type: 'combo', condition: (ev) => ev.type === 'match' && ev.combo >= 3 ? 1 : 0 },
  { id: 'combo_5x', label: 'faça 5 combos no dia', goal: 5, unit: 'combos', reward: { gems: 90, xp: 120 }, type: 'combo', condition: (ev) => ev.type === 'match' && ev.combo >= 2 ? 1 : 0 },
  { id: 'power_any', label: 'ative 1 superpoder', goal: 1, unit: 'superpoder', reward: { gems: 35, xp: 50 }, type: 'power', condition: (ev) => ev.type === 'power' ? 1 : 0 },
  { id: 'power_3', label: 'ative 3 superpoderes', goal: 3, unit: 'superpoderes', reward: { gems: 80, xp: 110 }, type: 'power', condition: (ev) => ev.type === 'power' ? 1 : 0 },
  { id: 'power_lightning', label: 'use o raio 2 vezes', goal: 2, unit: 'usos', reward: { gems: 50, xp: 70 }, type: 'power', condition: (ev) => ev.type === 'power' && ev.power === 'lightning' ? 1 : 0 },
  { id: 'power_red', label: 'use a explosão 2 vezes', goal: 2, unit: 'usos', reward: { gems: 50, xp: 70 }, type: 'power', condition: (ev) => ev.type === 'power' && ev.power === 'red' ? 1 : 0 },
  { id: 'score_200', label: 'ganhe 200 gems em partidas', goal: 200, unit: 'gems ganhos', reward: { gems: 60, xp: 80 }, type: 'score', condition: (ev) => ev.type === 'match' ? ev.gemsEarned || 0 : 0 },
  { id: 'score_500', label: 'ganhe 500 gems em partidas', goal: 500, unit: 'gems ganhos', reward: { gems: 120, xp: 160 }, type: 'score', condition: (ev) => ev.type === 'match' ? ev.gemsEarned || 0 : 0 },
  { id: 'match_5_plus', label: 'faça 1 combinação de 5+ gems', goal: 1, unit: 'combinação', reward: { gems: 45, xp: 60 }, type: 'special', condition: (ev) => ev.type === 'match' && ev.gemsRemoved >= 5 ? 1 : 0 },
  { id: 'cascade', label: 'faça uma cascata (combo 3+)', goal: 1, unit: 'cascata', reward: { gems: 55, xp: 75 }, type: 'special', condition: (ev) => ev.type === 'match' && ev.combo >= 3 ? 1 : 0 },
  { id: 'shuffle', label: 'use o embaralhar 1 vez', goal: 1, unit: 'uso', reward: { gems: 20, xp: 25 }, type: 'special', condition: (ev) => ev.type === 'shuffle' ? 1 : 0 },
]

function todayKey() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function pickDailyMissions(date) {
  let seed = date.split('-').reduce((total, value) => total * 31 + Number(value), 0)
  const random = () => {
    seed = (seed * 1664525 + 1013904223) & 0xffffffff
    return Math.abs(seed) / 0x7fffffff
  }
  const pool = [...MISSION_POOL]
  const picked = []
  const types = new Set()
  while (picked.length < 3 && pool.length) {
    const item = pool.splice(Math.floor(random() * pool.length), 1)[0]
    if (!types.has(item.type) || picked.length === 2) {
      picked.push(item)
      types.add(item.type)
    } else {
      pool.push(item)
    }
  }
  return picked.map((mission) => ({
    id: mission.id, label: mission.label, goal: mission.goal, unit: mission.unit,
    reward: mission.reward, type: mission.type, progress: 0, done: false,
  }))
}

function initialState() {
  return { date: todayKey(), missions: pickDailyMissions(todayKey()), bonusClaimed: false }
}

function freshStateIfNeeded(state) {
  return state?.date === todayKey() ? state : initialState()
}

export function useMissions() {
  const [stored, setStored] = useStored('gems-missions-v1', initialState())
  const initialRef = useRef(freshStateIfNeeded(stored))
  const [state, setState] = useState(initialRef.current)
  const stateRef = useRef(initialRef.current)

  const dispatchGameEvent = useCallback((event) => {
    const current = freshStateIfNeeded(stateRef.current)
    const normalizedEvent = { type: 'match', ...event }
    const rewards = []
    const missions = current.missions.map((mission) => {
      if (mission.done) return mission
      const definition = MISSION_POOL.find((item) => item.id === mission.id)
      const delta = definition?.condition(normalizedEvent) || 0
      if (delta <= 0) return mission
      const progress = Math.min(mission.goal, mission.progress + delta)
      const done = progress >= mission.goal
      if (done) rewards.push({ missionId: mission.id, label: mission.label, gems: mission.reward.gems, xp: mission.reward.xp })
      return { ...mission, progress, done }
    })
    const next = { ...current, missions }
    stateRef.current = next
    setState(next)
    setStored(next)
    return rewards
  }, [setStored])

  const claimBonus = useCallback(() => {
    const current = freshStateIfNeeded(stateRef.current)
    if (current.bonusClaimed || !current.missions.every((mission) => mission.done)) return null
    const next = { ...current, bonusClaimed: true }
    stateRef.current = next
    setState(next)
    setStored(next)
    return ALL_MISSIONS_BONUS
  }, [setStored])

  const resetDay = useCallback(() => {
    const next = initialState()
    stateRef.current = next
    setState(next)
    setStored(next)
  }, [setStored])

  return {
    missions: state.missions,
    allDone: state.missions.every((mission) => mission.done),
    bonusClaimed: state.bonusClaimed,
    dispatchGameEvent,
    claimBonus,
    resetDay,
  }
}
