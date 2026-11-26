import { useCallback, useRef, useState } from 'react'
import { storage, useStored } from '../hooks/useStored.js'

const LEADERBOARD_KEY = 'gems-leaderboard-v1'
const HIGH_SCORE_KEY = 'gems-highscore-v1'
const MAX_ENTRIES = 10

const EMPTY_SESSION = {
  gems: 0,
  matches: 0,
  maxCombo: 0,
  gemsRemoved: 0,
  missions: 0,
}

const EMPTY_HIGH_SCORE = { gems: 0, combo: 0, date: null }

function todayLabel() {
  const date = new Date()
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`
}

function formatDuration(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000)
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}min`
  return `${Math.floor(seconds / 3600)}h${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}min`
}

function normalizeSession(value) {
  return {
    ...EMPTY_SESSION,
    ...(value && typeof value === 'object' ? value : {}),
  }
}

function normalizeHighScore(value) {
  return {
    ...EMPTY_HIGH_SCORE,
    ...(value && typeof value === 'object' ? value : {}),
  }
}

function insertEntry(entries, entry) {
  const nextEntries = [...entries, entry]
    .sort((a, b) => b.gems - a.gems)
    .slice(0, MAX_ENTRIES)
  const position = nextEntries.findIndex((item) => item.id === entry.id)
  return { entries: nextEntries, rank: position >= 0 ? position + 1 : null }
}

export function useHighScore() {
  const [storedLeaderboard, setStoredLeaderboard] = useStored(LEADERBOARD_KEY, [])
  const [storedHighScore, setStoredHighScore] = useStored(HIGH_SCORE_KEY, EMPTY_HIGH_SCORE)
  const [session, setSession] = useState(EMPTY_SESSION)
  const [leaderboard, setLeaderboard] = useState(() => (
    Array.isArray(storedLeaderboard) ? storedLeaderboard : []
  ))
  const [highScore, setHighScore] = useState(() => normalizeHighScore(storedHighScore))
  const sessionRef = useRef(EMPTY_SESSION)
  const leaderboardRef = useRef(Array.isArray(storedLeaderboard) ? storedLeaderboard : [])
  const highScoreRef = useRef(normalizeHighScore(storedHighScore))
  const startTimeRef = useRef(Date.now())

  const addSessionGems = useCallback((gemsEarned, { combo = 0, gemsRemoved = 0 } = {}) => {
    const nextSession = {
      ...sessionRef.current,
      gems: sessionRef.current.gems + Math.max(0, Number(gemsEarned) || 0),
      matches: sessionRef.current.matches + 1,
      maxCombo: Math.max(sessionRef.current.maxCombo, combo),
      gemsRemoved: sessionRef.current.gemsRemoved + Math.max(0, gemsRemoved),
    }
    sessionRef.current = nextSession
    setSession(nextSession)

    const previousHighScore = highScoreRef.current
    const hasNewGemRecord = nextSession.gems > previousHighScore.gems
    const hasNewComboRecord = combo > previousHighScore.combo
    const nextHighScore = {
      ...previousHighScore,
      gems: Math.max(previousHighScore.gems, nextSession.gems),
      combo: Math.max(previousHighScore.combo, combo),
      date: hasNewGemRecord ? todayLabel() : previousHighScore.date,
    }
    if (hasNewGemRecord || hasNewComboRecord) {
      highScoreRef.current = nextHighScore
      setHighScore(nextHighScore)
      setStoredHighScore(nextHighScore)
    }

    return { isNewHighScore: hasNewGemRecord }
  }, [setStoredHighScore])

  const addSessionMission = useCallback(() => {
    const nextSession = { ...sessionRef.current, missions: sessionRef.current.missions + 1 }
    sessionRef.current = nextSession
    setSession(nextSession)
  }, [])

  const endSession = useCallback(({ level = 1, mode = 'zen' } = {}) => {
    const currentSession = sessionRef.current
    if (currentSession.gems === 0) return { rank: null, entry: null }

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode,
      gems: currentSession.gems,
      level,
      maxCombo: currentSession.maxCombo,
      missions: currentSession.missions,
      matches: currentSession.matches,
      date: todayLabel(),
      duration: formatDuration(Date.now() - startTimeRef.current),
      timestamp: Date.now(),
    }
    const { entries, rank } = insertEntry(leaderboardRef.current, entry)
    leaderboardRef.current = entries
    setLeaderboard(entries)
    setStoredLeaderboard(entries)
    // Ao desmontar (sair da aba) o efeito do useStored não roda mais, então grava direto
    storage.set(LEADERBOARD_KEY, entries)
    return { rank, entry }
  }, [setStoredLeaderboard])

  const resetLeaderboard = useCallback(() => {
    const empty = []
    const highScoreReset = { ...EMPTY_HIGH_SCORE }
    leaderboardRef.current = empty
    highScoreRef.current = highScoreReset
    setLeaderboard(empty)
    setStoredLeaderboard(empty)
    setHighScore(highScoreReset)
    setStoredHighScore(highScoreReset)
  }, [setStoredHighScore, setStoredLeaderboard])

  const resetSession = useCallback(() => {
    startTimeRef.current = Date.now()
    sessionRef.current = EMPTY_SESSION
    setSession(EMPTY_SESSION)
  }, [])

  return {
    session,
    highScore,
    leaderboard,
    addSessionGems,
    addSessionMission,
    endSession,
    resetLeaderboard,
    resetSession,
  }
}
