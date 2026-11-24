import { useCallback, useRef, useState } from 'react'

export const GAME_MODES = {
  zen: {
    id: 'zen',
    label: 'zen',
    icon: '🧘',
    description: 'sem timer, sem limites',
    color: '#34d399',
    timeLimit: null,
    moveLimit: null,
    moveBonus: null,
    timePerMatch: null,
    timePerCombo: null,
  },
  time: {
    id: 'time',
    label: 'contrarrelógio',
    icon: '⏱️',
    description: '60 segundos. cada match dá +2s',
    color: '#f97316',
    timeLimit: 60,
    moveLimit: null,
    moveBonus: null,
    timePerMatch: 2,
    timePerCombo: 5,
  },
  challenge: {
    id: 'challenge',
    label: 'desafio',
    icon: '⚔️',
    description: '20 movimentos. os restantes viram bônus',
    color: '#a78bfa',
    timeLimit: null,
    moveLimit: 20,
    moveBonus: 3,
    timePerMatch: null,
    timePerCombo: null,
  },
}

function buildModeState(mode) {
  const config = GAME_MODES[mode]
  return {
    mode,
    phase: 'playing',
    timeLeft: config.timeLimit,
    movesLeft: config.moveLimit,
    score: 0,
    maxCombo: 0,
    matches: 0,
  }
}

export function useGameMode(initialMode = 'zen') {
  const [mode, setMode] = useState(initialMode)
  const [modeState, setModeState] = useState(() => buildModeState(initialMode))
  const modeStateRef = useRef(modeState)

  const replaceState = useCallback((nextState) => {
    modeStateRef.current = nextState
    setModeState(nextState)
  }, [])

  const selectMode = useCallback((nextMode) => {
    if (!GAME_MODES[nextMode]) return
    setMode(nextMode)
    replaceState(buildModeState(nextMode))
  }, [replaceState])

  const startMode = useCallback((nextMode = mode) => {
    if (!GAME_MODES[nextMode]) return
    setMode(nextMode)
    replaceState(buildModeState(nextMode))
  }, [mode, replaceState])

  const tickTime = useCallback(() => {
    const current = modeStateRef.current
    if (current.mode !== 'time' || current.phase !== 'playing') {
      return { timeLeft: current.timeLeft ?? 0, over: current.phase === 'over' }
    }

    const timeLeft = Math.max(0, current.timeLeft - 1)
    const next = { ...current, timeLeft, phase: timeLeft === 0 ? 'over' : 'playing' }
    replaceState(next)
    return { timeLeft, over: timeLeft === 0 }
  }, [replaceState])

  const useMove = useCallback(() => {
    const current = modeStateRef.current
    if (current.mode !== 'challenge' || current.phase !== 'playing') {
      return { movesLeft: current.movesLeft ?? 0, over: current.phase === 'over' }
    }

    const movesLeft = Math.max(0, current.movesLeft - 1)
    replaceState({ ...current, movesLeft, phase: movesLeft === 0 ? 'over' : 'playing' })
    return { movesLeft, over: movesLeft === 0 }
  }, [replaceState])

  const addTimeBonus = useCallback((combo) => {
    const current = modeStateRef.current
    if (current.mode !== 'time' || current.phase !== 'playing') return 0
    const config = GAME_MODES.time
    const bonus = combo >= 2 ? config.timePerCombo : config.timePerMatch
    replaceState({ ...current, timeLeft: current.timeLeft + bonus })
    return bonus
  }, [replaceState])

  const recordMatch = useCallback((gems, combo) => {
    const current = modeStateRef.current
    if (current.phase !== 'playing') return
    replaceState({
      ...current,
      score: current.score + gems,
      maxCombo: Math.max(current.maxCombo, combo),
      matches: current.matches + 1,
    })
  }, [replaceState])

  const endMode = useCallback(() => {
    const current = modeStateRef.current
    const config = GAME_MODES[current.mode]
    const bonusGems = current.mode === 'challenge' && current.movesLeft > 0
      ? current.movesLeft * config.moveBonus
      : 0
    const reason = current.mode === 'time'
      ? 'tempo esgotado'
      : current.mode === 'challenge'
        ? `+${current.movesLeft} movimentos × ${config.moveBonus}💎`
        : 'sessão encerrada'

    replaceState({ ...current, phase: 'over' })
    return {
      bonusGems,
      reason,
      score: current.score,
      maxCombo: current.maxCombo,
      matches: current.matches,
    }
  }, [replaceState])

  return {
    mode,
    modeState,
    isOver: modeState.phase === 'over',
    selectMode,
    startMode,
    tickTime,
    useMove,
    addTimeBonus,
    recordMatch,
    endMode,
  }
}
