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
    acknowledgeFocusTimerFinish,\n    pendingRule, dispatchRuleEvent, acknowledgeRule,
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

  const todayHours = useMemo(() => hoursToday(sessions), [sessions]);
  const streak = useMemo(() => currentStreak(sessions), [sessions]);

  useEffect(() => {
    if (focusTimer.finished && !completionHandled.current) {
      completionHandled.current = true;
      setModal('finish');
      const selection = focusTimer.selection;
      dispatchRuleEvent({
        id: `end:${focusTimer.endAt ?? focusTimer.totalDuration}:${selection?.focusId ?? selection?.focusName ?? 'focus'}`,
        type: 'focus_end', category: selection?.category || goal,
      });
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
      if (!focusTimer.paused && !focusTimer.finished && focusTimer.elapsed === 0) {
        dispatchRuleEvent({
          id: `start:${Date.now()}`,
          type: 'focus_start', category: goal,
        });
      }
      startFocusTimer({
        focusName: mode,
        focusId: customModes.find((item) => item.name === mode)?.id ?? null,
        category: goal || 'Programação',
      });
      if (!mode) setMode('Foco profundo');
    }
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
      title: sessionTitle || (goal ? `Sessão de ${goal}` : 'Nova sessão'),
      category: selection?.category || goal || 'Programação',
      focusName: selection?.focusName || mode,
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
      {pendingRule && (
        <section className="rule-prompt" role="status" aria-label="Lembrete de hábito">
          <strong>{pendingRule.ruleName}</strong>
          <p>{pendingRule.message}</p>
          <div className="rule-prompt-actions">
            {pendingRule.action === 'checklist' && (
              <button type="button" className="primary" onClick={() => acknowledgeRule(pendingRule.id, true)}>
                Concluído
              </button>
            )}
            <button type="button" className="secondary" onClick={() => acknowledgeRule(pendingRule.id)}>
              Dispensar
            </button>
          </div>
        </section>
      )}
      <div className="stats">
        <StatCard label="Hoje" value={todayHours.toFixed(1)} unit=" h" />
        <StatCard label="Sequência" value={streak} unit=" dias" />
      </div>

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
        onClick={handleToggle}
      >
        {focusTimer.running ? (
          <React.Fragment>
            <span className="start-icon"><Pause size={19} /></span> Pausar Sessão
          </React.Fragment>
        ) : focusTimer.paused ? (
          <React.Fragment>
            <span className="start-icon"><Play size={19} /></span> Retomar Sessão
          </React.Fragment>
        ) : (
          <React.Fragment>
            <span className="start-icon"><Play size={19} /></span> Iniciar Sessão
          </React.Fragment>
        )}
      </button>

      {focusTimer.paused && (
        <>
          <button className="primary start register-session" onClick={() => setModal('finish')}>
            <span className="start-icon"><NotePencil size={19} /></span>
            Registrar sessão
          </button>
          <button className="link-center" onClick={restart}>
            Reiniciar sessão
          </button>
        </>
      )}

      <div className="focus-modes">
        <ModeSelector
          modes={allModes}
          mode={mode}
          onModeChange={handleModeChange}
          onNewMode={() => setModal('new-focus')}
          onManageModes={() => setModal('focus-settings')}
          modeColors={colors}
          modeIcons={icons}
        />
      </div>

      <GoalSelector
        goals={allGoals}
        goal={goal}
        onSelect={setGoal}
        onNewGoal={() => setModal('new-goal')}
        onManageGoals={() => setModal('goal-settings')}
      />

      <SessionHistorySummary sessions={sessions} goals={allGoals} />

      <SoundSettings />

      {focusTimer.elapsed > 0 && !focusTimer.running && !focusTimer.paused && !focusTimer.finished && (
        <button className="link-center" onClick={() => setModal('finish')}>
          Finalizar e registrar sessão
        </button>
      )}

      <Modal open={modal === 'finish'} title="Registrar sessão" onClose={discard} variant="drawer">
        <FinishSessionDialog
          elapsed={focusTimer.elapsed}
          goal={focusTimer.selection?.category || goal}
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
