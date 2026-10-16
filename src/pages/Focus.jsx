import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Pause, Play, NotePencil } from '@phosphor-icons/react';
import StatCard from '../components/StatCard';
import ModeSelector from '../components/ModeSelector';
import RadialFocusTimer from '../components/RadialFocusTimer';
import GoalSelector from '../components/GoalSelector';
import SoundSettings from '../components/SoundSettings';
import Modal from '../components/Modal';
import FinishSessionDialog from '../components/FinishSessionDialog';
import NewFocusDialog from '../components/NewFocusDialog';
import FocusSettingsDialog from '../components/FocusSettingsDialog';
import NewGoalDialog from '../components/NewGoalDialog';
import GoalSettingsDialog from '../components/GoalSettingsDialog';
import SessionHistorySummary from '../components/SessionHistorySummary';
import { useStored } from '../hooks/useStored';
import { createSession } from '../models/session.js';
import { hoursToday, currentStreak } from '../lib/analytics.js';
import { useNexo } from '../store/NexoContext.jsx';

const defaultGoals = [
  { name: 'Programação', color: '#f97316' },
  { name: 'Escrita', color: '#ec4899' },
  { name: 'Estudo', color: '#3b82f6' },
  { name: 'Design', color: '#8b5cf6' },
];
const modes = ['Foco profundo', 'Leve', 'Estudo', 'Novo'];

const modeDurations = { 'Foco profundo': 1500, Leve: 900, Estudo: 3000 };

export default function Focus({ onNotice }) {
  const {
    sessions,
    saveSession,
    focusTimer,
    startFocusTimer,
    pauseFocusTimer,
    resetFocusTimer,
    setFocusTimerDuration,
    acknowledgeFocusTimerFinish,
  } = useNexo();
  const [goal, setGoal] = useState('Programação');
  const completionHandled = useRef(false);
  const [mode, setMode] = useState('Foco profundo');
  const [modal, setModal] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [rating, setRating] = useState(null);
  const [customModes, setCustomModes] = useStored('focus-modes', []);
  const [customGoals, setCustomGoals] = useStored('focus-goals', []);
  const [newFocusName, setNewFocusName] = useState('');
  const [newFocusDuration, setNewFocusDuration] = useState(25);
  const [newFocusColor, setNewFocusColor] = useState('#8b5cf6');
  const [newFocusIcon, setNewFocusIcon] = useState('target');
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalColor, setNewGoalColor] = useState('#06b6d4');

  const allModes = [...modes.slice(0, -1), ...customModes.map((item) => item.name), 'Novo'];
  const allGoals = [...defaultGoals, ...customGoals];
  const durations = { ...modeDurations, ...Object.fromEntries(customModes.map((item) => [item.name, item.duration])) };
  const colors = Object.fromEntries(customModes.map((item) => [item.name, item.color]));
  const icons = Object.fromEntries(customModes.map((item) => [item.name, item.icon]));
  const sessionSelection = focusTimer.selection;
  const activeMode = sessionSelection?.focusName || mode;
  const activeGoal = sessionSelection?.category || goal;
  const focusActionColor = activeMode === 'Leve'
    ? '#22c55e'
    : activeMode === 'Estudo'
      ? '#3b82f6'
      : colors[activeMode] || '#ff7015';

  const todayHours = useMemo(() => hoursToday(sessions), [sessions]);
  const streak = useMemo(() => currentStreak(sessions), [sessions]);
  const isSessionActive = focusTimer.running || focusTimer.paused || focusTimer.elapsed > 0;
  const sessionGoalColor = allGoals.find((item) => item.name === activeGoal)?.color || '#ff7015';

  useEffect(() => {
    if (focusTimer.finished && !completionHandled.current) {
      completionHandled.current = true;
      setModal('finish');
      acknowledgeFocusTimerFinish();
    }
    if (!focusTimer.finished && focusTimer.elapsed === 0) completionHandled.current = false;
  }, [focusTimer.finished, acknowledgeFocusTimerFinish]);

  const handleModeChange = (m) => {
    if (focusTimer.running || focusTimer.paused || focusTimer.finished || focusTimer.elapsed > 0) return;
    setMode(m);
    if (!focusTimer.running) {
      setFocusTimerDuration(durations[m] || 1500);
    }
  };

  const handleToggle = () => {
    if (focusTimer.running) {
      pauseFocusTimer();
    } else {
      startFocusTimer({
        focusName: mode,
        focusId: customModes.find((item) => item.name === mode)?.id ?? null,
        category: goal || 'Programação',
      });
      if (!mode) setMode('Foco profundo');
    }
  };

  const openFinishDialog = () => {
    if (focusTimer.running) pauseFocusTimer();
    setModal('finish');
  };

  const restart = () => {
    resetFocusTimer(durations[mode] || 1500);
  };

  const createFocus = () => {
    const trimmedName = newFocusName.trim();
    const duration = Number(newFocusDuration);
    if (!trimmedName || duration < 1) return;
    const customMode = {
      id: Date.now(), name: trimmedName, duration: duration * 60, color: newFocusColor, icon: newFocusIcon,
    };
    setCustomModes((items) => [...items, customMode]);
    setMode(trimmedName);
    setFocusTimerDuration(duration * 60);
    setNewFocusName('');
    setNewFocusDuration(25);
    setNewFocusColor('#8b5cf6');
    setNewFocusIcon('target');
    setModal('');
  };

  const createGoal = () => {
    const trimmedName = newGoalName.trim();
    if (!trimmedName) return;
    const newGoal = { id: Date.now(), name: trimmedName, color: newGoalColor };
    setCustomGoals((items) => [...items, newGoal]);
    setGoal(trimmedName);
    setNewGoalName('');
    setNewGoalColor('#06b6d4');
    setModal('');
  };

  const complete = () => {
    const actualSeconds = Math.max(0, Math.min(focusTimer.totalDuration, focusTimer.elapsed));
    const selection = focusTimer.selection;
    const session = createSession({
      timestamp: Date.now(),
      title: sessionTitle || (activeGoal ? `Sessão de ${activeGoal}` : 'Nova sessão'),
      category: activeGoal || 'Programação',
      focusName: selection?.focusName || activeMode,
      focusId: selection?.focusId ?? null,
      actualSeconds,
      allowedCategories: customGoals.map((item) => item.name),
      note: notes || '',
      rating,
    });
    saveSession(session);
    resetFocusTimer(durations[mode] || 1500);
    setModal('');
    setNotes('');
    setSessionTitle('');
    setRating(null);
    onNotice('Sessão salva em Notas');
  };

  const discard = () => {
    setModal('');
    resetFocusTimer(durations[mode] || 1500);
    setRating(null);
  };

  return (
    <>
      <RadialFocusTimer
        seconds={focusTimer.seconds}
        totalDuration={focusTimer.totalDuration}
        elapsed={focusTimer.elapsed}
        endAt={focusTimer.endAt}
        running={focusTimer.running}
        paused={focusTimer.paused}
        completed={focusTimer.finished || (focusTimer.seconds === 0 && focusTimer.elapsed > 0)}
      />

      <button
        className="primary start"
        style={{ '--focus-action-color': focusActionColor, '--focus-action-icon-color': focusActionColor }}
        onClick={handleToggle}
      >
        {focusTimer.running ? (
          <React.Fragment>
            Pausar Sessão <span className="start-icon"><Pause size={19} /></span>
          </React.Fragment>
        ) : focusTimer.paused ? (
          <React.Fragment>
            Retomar Sessão <span className="start-icon"><Play size={19} /></span>
          </React.Fragment>
        ) : (
          <React.Fragment>
            Iniciar Sessão <span className="start-icon"><Play size={19} /></span>
          </React.Fragment>
        )}
      </button>

      {(focusTimer.running || focusTimer.paused) && (
        <button
          className="primary start register-session"
          style={{ '--focus-action-color': focusActionColor, '--focus-action-icon-color': focusActionColor }}
          onClick={openFinishDialog}
        >
          Registrar sessão <span className="start-icon"><NotePencil size={19} /></span>
        </button>
      )}

      {isSessionActive && (
        <button className="link-center" onClick={restart}>
          Reiniciar sessão
        </button>
      )}

      <div
        className={`focus-immersive-content${isSessionActive ? ' is-immersive' : ''}`}
        aria-hidden={isSessionActive}
      >
        <div className="focus-modes">
          <ModeSelector
            modes={allModes}
            mode={activeMode}
            onModeChange={handleModeChange}
            onNewMode={() => setModal('new-focus')}
            onManageModes={() => setModal('focus-settings')}
            modeColors={colors}
            modeIcons={icons}
          />
        </div>

        <GoalSelector
          goals={allGoals}
          goal={activeGoal}
          onSelect={setGoal}
          onNewGoal={() => setModal('new-goal')}
          onManageGoals={() => setModal('goal-settings')}
        />

        <SessionHistorySummary sessions={sessions} goals={allGoals} />

        <div className="stats">
          <StatCard label="Hoje" value={todayHours.toFixed(1)} unit=" h" />
          <StatCard label="Sequência" value={streak} unit=" dias" />
        </div>

        <SoundSettings />

        {focusTimer.elapsed > 0 && !focusTimer.running && !focusTimer.paused && (
          <button className="link-center" onClick={() => setModal('finish')}>
            Finalizar e registrar sessão
          </button>
        )}
      </div>

      <Modal open={modal === 'finish'} title="Registrar sessão" onClose={discard} variant="drawer">
        <FinishSessionDialog
          elapsed={focusTimer.elapsed}
          goal={activeGoal}
          goalColor={sessionGoalColor}
          mode={activeMode || 'Foco profundo'}
          title={sessionTitle}
          onTitleChange={setSessionTitle}
          notes={notes}
          onNotesChange={setNotes}
          rating={rating}
          onRatingChange={setRating}
          onSave={complete}
          onDiscard={discard}
        />
      </Modal>
      <Modal open={modal === 'new-focus'} onClose={() => setModal('')} variant="drawer">
        <NewFocusDialog
          name={newFocusName}
          duration={newFocusDuration}
          color={newFocusColor}
          icon={newFocusIcon}
          onNameChange={setNewFocusName}
          onDurationChange={setNewFocusDuration}
          onColorChange={setNewFocusColor}
          onIconChange={setNewFocusIcon}
          onSave={createFocus}
        />
      </Modal>
      <Modal open={modal === 'focus-settings'} onClose={() => setModal('')} variant="drawer">
        <FocusSettingsDialog
          modes={customModes}
          onSave={(updatedModes) => {
            const previousMode = customModes.find((item) => item.name === mode);
            setCustomModes(updatedModes);
            const renamedMode = previousMode && updatedModes.find((item) => item.id === previousMode.id);
            if (renamedMode && renamedMode.name !== mode) {
              setMode(renamedMode.name);
              setFocusTimerDuration(renamedMode.duration);
            } else if (mode && !updatedModes.some((item) => item.name === mode) && !modes.includes(mode)) {
              setMode('Foco profundo');
              setFocusTimerDuration(modeDurations['Foco profundo']);
            }
          }}
          onClose={() => setModal('')}
        />
      </Modal>
      <Modal open={modal === 'new-goal'} onClose={() => setModal('')} variant="drawer">
        <NewGoalDialog
          name={newGoalName}
          color={newGoalColor}
          onNameChange={setNewGoalName}
          onColorChange={setNewGoalColor}
          onSave={createGoal}
        />
      </Modal>
      <Modal open={modal === 'goal-settings'} onClose={() => setModal('')} variant="drawer">
        <GoalSettingsDialog
          goals={customGoals}
          onSave={(updatedGoals) => {
            setCustomGoals(updatedGoals);
            if (goal && !defaultGoals.some((item) => item.name === goal) && !updatedGoals.some((item) => item.name === goal)) {
              setGoal(null);
            }
          }}
          onClose={() => setModal('')}
        />
      </Modal>
    </>
  );
}
