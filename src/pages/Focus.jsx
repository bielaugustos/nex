import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Pause, Play, NotePencil } from '@phosphor-icons/react';
import StatCard from '../components/StatCard';
import ModeSelector from '../components/ModeSelector';
import Timer from '../components/Timer';
import GoalSelector from '../components/GoalSelector';
import SoundSettings from '../components/SoundSettings';
import Modal from '../components/Modal';
import FinishSessionDialog from '../components/FinishSessionDialog';
import NewFocusDialog from '../components/NewFocusDialog';
import FocusSettingsDialog from '../components/FocusSettingsDialog';
import NewGoalDialog from '../components/NewGoalDialog';
import GoalSettingsDialog from '../components/GoalSettingsDialog';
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
  const { sessions, saveSession } = useNexo();
  const [goal, setGoal] = useState('Programação');
  const [mode, setMode] = useState('Foco profundo');
  const [seconds, setSeconds] = useState(1500);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [modal, setModal] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [rating, setRating] = useState(3);
  const [customModes, setCustomModes] = useStored('focus-modes', []);
  const [customGoals, setCustomGoals] = useStored('focus-goals', []);
  const [newFocusName, setNewFocusName] = useState('');
  const [newFocusDuration, setNewFocusDuration] = useState(25);
  const [newFocusColor, setNewFocusColor] = useState('#8b5cf6');
  const [newFocusIcon, setNewFocusIcon] = useState('target');
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalColor, setNewGoalColor] = useState('#06b6d4');

  const interval = useRef(null);
  const allModes = [...modes.slice(0, -1), ...customModes.map((item) => item.name), 'Novo'];
  const allGoals = [...defaultGoals, ...customGoals];
  const durations = { ...modeDurations, ...Object.fromEntries(customModes.map((item) => [item.name, item.duration])) };
  const colors = Object.fromEntries(customModes.map((item) => [item.name, item.color]));
  const icons = Object.fromEntries(customModes.map((item) => [item.name, item.icon]));

  const todayHours = useMemo(() => hoursToday(sessions), [sessions]);
  const streak = useMemo(() => currentStreak(sessions), [sessions]);

  useEffect(() => {
    if (!running) return;
    interval.current = setInterval(() => {
      setSeconds((s) => Math.max(0, s - 1));
      setElapsed((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval.current);
  }, [running]);

  useEffect(() => {
    if (seconds === 0 && running) {
      setRunning(false);
      setPaused(false);
      setModal('finish');
    }
  }, [seconds, running]);

  const handleModeChange = (m) => {
    setMode(m);
    if (!running) {
      setSeconds(durations[m] || 1500);
    }
  };

  const handleToggle = () => {
    if (running) {
      setRunning(false);
      setPaused(true);
    } else if (paused) {
      setRunning(true);
      setPaused(false);
    } else {
      setRunning(true);
      if (!mode) setMode('Foco profundo');
    }
  };

  const restart = () => {
    setRunning(false);
    setPaused(false);
    setElapsed(0);
    setSeconds(durations[mode] || 1500);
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
    setSeconds(duration * 60);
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
    const minutes = Math.max(1, Math.round(elapsed / 60));
    const session = createSession({
      timestamp: Date.now(),
      title: sessionTitle || (goal ? `Sessão de ${goal}` : 'Nova sessão'),
      category: goal || 'Programação',
      allowedCategories: customGoals.map((item) => item.name),
      note: notes || 'Sessão concluída.',
      minutes,
      rating,
    });
    saveSession(session);
    setRunning(false);
    setPaused(false);
    setSeconds(1500);
    setElapsed(0);
    setModal('');
    setNotes('');
    setSessionTitle('');
    setRating(3);
    onNotice('Sessão salva em Notas');
  };

  const discard = () => {
    setModal('');
    setRunning(false);
    setPaused(false);
    setElapsed(0);
    setSeconds(1500);
    setRating(3);
  };

  return (
    <>
      <div className="stats">
        <StatCard label="Hoje" value={todayHours.toFixed(1)} unit=" h" />
        <StatCard label="Sequência" value={streak} unit=" dias" />
      </div>

      <Timer seconds={seconds} mode={mode || 'Foco profundo'} duration={durations[mode]} color={colors[mode]} />

      <button
        className="primary start"
        onClick={handleToggle}
      >
        {running ? (
          <React.Fragment>
            <span className="start-icon"><Pause size={19} /></span> Pausar Sessão
          </React.Fragment>
        ) : paused ? (
          <React.Fragment>
            <span className="start-icon"><Play size={19} /></span> Retomar Sessão
          </React.Fragment>
        ) : (
          <React.Fragment>
            <span className="start-icon"><Play size={19} /></span> Iniciar Sessão
          </React.Fragment>
        )}
      </button>

      {paused && (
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

      <SoundSettings />

      {elapsed > 0 && !running && !paused && (
        <button className="link-center" onClick={() => setModal('finish')}>
          Finalizar e registrar sessão
        </button>
      )}

      <Modal open={modal === 'finish'} title="Registrar sessão" onClose={discard} variant="drawer">
        <FinishSessionDialog
          elapsed={elapsed}
          goal={goal}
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
              setSeconds(renamedMode.duration);
            } else if (mode && !updatedModes.some((item) => item.name === mode) && !modes.includes(mode)) {
              setMode('Foco profundo');
              setSeconds(modeDurations['Foco profundo']);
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
