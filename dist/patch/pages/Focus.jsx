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
import { currentStreak, sessionMinutes } from '../lib/analytics.js';
import { nextCycleAfterFocus, plannedBreakMinutes, ROUTINE_PRESETS, normalizeNamedRoutine } from '../lib/focusCycle.js';
import { useNexo } from '../store/NexoContext.jsx';

const defaultGoals = [
  { name: 'Programação', color: '#f97316' },
  { name: 'Escrita', color: '#ec4899' },
  { name: 'Estudo', color: '#3b82f6' },
  { name: 'Design', color: '#8b5cf6' },
];
const modes = ['Foco profundo', 'Leve', 'Estudo', 'Novo'];

const modeDurations = { 'Foco profundo': 1500, Leve: 900, Estudo: 3000 };

function PendingRulePrompt({ pendingRules, goals, acknowledgeRule }) {
  const pendingRule = pendingRules[0];
  if (!pendingRule) return null;

  const ruleColor = goals.find((item) => item.name === pendingRule.category)?.color || '#ff7015';

  return (
    <section className="rule-prompt" role="status" aria-label="Lembrete de hábito">
      <span className="rule-prompt-kicker">
        AVISO 1 DE {pendingRules.length} · {pendingRule.category || 'OBJETIVO'}
      </span>
      <strong>{pendingRule.ruleName}</strong>
      <p>{pendingRule.message}</p>
      <div className="rule-prompt-actions">
        {pendingRule.action === 'checklist' && (
          <button
            type="button"
            className="primary"
            style={{ '--rule-action-color': ruleColor }}
            onClick={() => acknowledgeRule(pendingRule.id, true)}
          >
            Concluído
          </button>
        )}
        <button type="button" className="secondary" onClick={() => acknowledgeRule(pendingRule.id)}>
          Dispensar
        </button>
      </div>
    </section>
  );
}

export default function Focus({ onNotice }) {
  const {
    sessions,
    saveSession,
    focusTimer,
    cycle, configureCycle, beginBreak, endBreak, resetRoutineProgress, recordCycleEvent, customRoutines, saveCustomRoutine, deleteCustomRoutine, duplicateCustomRoutine,
    startFocusTimer,
    pauseFocusTimer,
    resetFocusTimer,
    setFocusTimerDuration,
    acknowledgeFocusTimerFinish,
    pendingRules,
    dispatchRuleEvent,
    acknowledgeRule,
  } = useNexo();
  const [goal, setGoal] = useState('Programação');
  const isBreak = cycle.phase === 'break';
  const completionHandled = useRef(false);
  const timerFocusRef = useRef(null);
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
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [routineError, setRoutineError] = useState('');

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

  const weeklyAttention = useMemo(() => {
    const weeklyCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const totalMinutes = sessions
      .filter((session) => session.timestamp >= weeklyCutoff)
      .reduce((total, session) => total + sessionMinutes(session), 0);
    const minutes = Math.floor(totalMinutes);
    if (minutes <= 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }, [sessions]);
  const streak = useMemo(() => currentStreak(sessions), [sessions]);
  const isSessionActive = focusTimer.running || focusTimer.paused || focusTimer.elapsed > 0;
  const sessionGoalColor = allGoals.find((item) => item.name === activeGoal)?.color || '#ff7015';

  useEffect(() => {
    if (!focusTimer.running || !timerFocusRef.current) return;
    timerFocusRef.current.focus({ preventScroll: true });
    timerFocusRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusTimer.running]);

  useEffect(() => {
    if (focusTimer.finished && !completionHandled.current) {
      completionHandled.current = true;
      if (isBreak) { endBreak('completed'); onNotice('Descanso concluído. Inicie o próximo foco quando quiser.'); return; }
      setModal('finish');
      const selection = focusTimer.selection;
      dispatchRuleEvent({
        id: `end:${focusTimer.endAt ?? focusTimer.totalDuration}:${selection?.focusId ?? selection?.focusName ?? 'focus'}`,
        type: 'focus_end',
        category: selection?.category || goal,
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
    if (isBreak) { focusTimer.running ? pauseFocusTimer() : startFocusTimer(); return; }
    if (focusTimer.running) {
      pauseFocusTimer();
    } else {
      if (!focusTimer.paused && !focusTimer.finished && focusTimer.elapsed === 0) {
        dispatchRuleEvent({
          id: `start:${Date.now()}`,
          type: 'focus_start',
          category: goal,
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

  const openFinishDialog = () => {
    if (isBreak) { endBreak(); return; }
    if (focusTimer.running) pauseFocusTimer();
    setModal('finish');
  };

  const restart = () => {
    if (isBreak) { endBreak(); return; }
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
    if (cycle.enabled && actualSeconds > 0) {
      recordCycleEvent({
        id: `focus:${session.id}`, type: 'focus', status: 'completed',
        actualSeconds, plannedSeconds: focusTimer.totalDuration,
        routineName: cycle.routine?.name || cycle.routine?.label || 'Rotina',
        routineId: cycle.preset || null,
      });
      configureCycle(nextCycleAfterFocus(cycle, actualSeconds));
    }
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
      <section className="cycle-controls" aria-label="Rotina de foco e descanso" style={{ padding: '12px 0' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={cycle.enabled} disabled={isSessionActive || isBreak}
            onChange={e => { configureCycle({ enabled: e.target.checked, ...(e.target.checked ? { routine: cycle.routine || ROUTINE_PRESETS.classic } : {}) }); if (e.target.checked) setFocusTimerDuration((cycle.routine?.focusMinutes || 25) * 60); }} />
          Rotina de foco e descanso
        </label>
        {cycle.enabled && !isBreak && (
          <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
            <label>Modelo de rotina
              <select disabled={isSessionActive || cycle.pendingBreak} value={cycle.preset || 'classic'} onChange={e => {
                const preset = e.target.value;
                const chosen = preset.startsWith('custom:') ? customRoutines.find(r => r.id === preset.slice(7)) : ROUTINE_PRESETS[preset];
                if (!chosen) return;
                configureCycle({ preset, routine: chosen, completedFocus: 0, pendingBreak: false });
                setFocusTimerDuration(chosen.focusMinutes * 60);
              }}>
                <option value="classic">Clássica · 25 / 5 / 15 (4 focos)</option>
                <option value="extended">Profunda · 50 / 10 / 20 (3 focos)</option>
                {customRoutines.map(r => <option key={r.id} value={`custom:${r.id}`}>{r.name} · {r.focusMinutes} / {r.shortBreakMinutes} / {r.longBreakMinutes} ({r.focusCount} focos)</option>)}
              </select>
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="secondary" disabled={isSessionActive || cycle.pendingBreak} onClick={() => { setRoutineError(''); setEditingRoutine({ name: '', focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, focusCount: 4 }); }}>Nova rotina</button>
              {cycle.preset?.startsWith('custom:') && <>
                <button type="button" className="secondary" disabled={isSessionActive || cycle.pendingBreak} onClick={() => { setRoutineError(''); setEditingRoutine(customRoutines.find(r => r.id === cycle.preset.slice(7))); }}>Editar rotina</button>
                <button type="button" className="secondary" disabled={isSessionActive || cycle.pendingBreak} onClick={() => { if (window.confirm('Excluir esta rotina personalizada?')) deleteCustomRoutine(cycle.preset.slice(7)); }}>Excluir rotina</button>
              </>}
            </div>
            <section aria-label="Biblioteca de rotinas" style={{ display: 'grid', gap: 8 }}>
              <strong>Biblioteca de rotinas</strong>
              {customRoutines.length === 0 && <p>Você ainda não criou rotinas personalizadas.</p>}
              {customRoutines.map(r => (
                <article key={r.id} style={{ padding: 12, border: '1px solid var(--border, #555)', borderRadius: 12 }}>
                  <strong>{r.name}</strong>
                  <p>{r.focusMinutes} min foco · {r.shortBreakMinutes} min pausa curta · {r.longBreakMinutes} min pausa longa · {r.focusCount} focos</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button type="button" className="secondary" disabled={isSessionActive || cycle.pendingBreak}
                      onClick={() => { configureCycle({ preset: `custom:${r.id}`, routine: r, completedFocus: 0, pendingBreak: false }); setFocusTimerDuration(r.focusMinutes * 60); }}>
                      Usar
                    </button>
                    <button type="button" className="secondary" disabled={isSessionActive || cycle.pendingBreak}
                      onClick={() => { setRoutineError(''); setEditingRoutine({ ...r }); }}>Editar</button>
                    <button type="button" className="secondary" disabled={isSessionActive || cycle.pendingBreak}
                      onClick={() => { try { duplicateCustomRoutine(r.id); setRoutineError(''); } catch (error) { setRoutineError(error.message); } }}>Duplicar</button>
                    <button type="button" className="secondary" disabled={isSessionActive || cycle.pendingBreak}
                      onClick={() => { if (window.confirm(`Excluir a rotina "${r.name}"?`)) deleteCustomRoutine(r.id); }}>Excluir</button>
                  </div>
                </article>
              ))}
              {routineError && !editingRoutine && <p role="alert">{routineError}</p>}
            </section>
            {editingRoutine && <form aria-label="Editor de rotina" onSubmit={e => {
              e.preventDefault();
              try {
                const normalized = normalizeNamedRoutine(editingRoutine);
                const saved = saveCustomRoutine({ ...normalized, id: editingRoutine.id });
                if (cycle.preset === `custom:${saved.id}`) {
                  configureCycle({ routine: saved, completedFocus: 0, pendingBreak: false });
                  setFocusTimerDuration(saved.focusMinutes * 60);
                } else if (!editingRoutine.id) {
                  configureCycle({ preset: `custom:${saved.id}`, routine: saved, completedFocus: 0, pendingBreak: false });
                  setFocusTimerDuration(saved.focusMinutes * 60);
                }
                setEditingRoutine(null); setRoutineError('');
              } catch (error) { setRoutineError(error.message); }
            }} style={{ display: 'grid', gap: 8, padding: 12, border: '1px solid var(--border, #555)', borderRadius: 12 }}>
              <label>Nome <input required maxLength={60} value={editingRoutine.name} onChange={e => setEditingRoutine(r => ({ ...r, name: e.target.value }))} /></label>
              {[
                ['focusMinutes','Foco (minutos)',480],
                ['shortBreakMinutes','Descanso curto (minutos)',60],
                ['longBreakMinutes','Descanso longo (minutos)',60],
                ['focusCount','Focos por sequência',12],
              ].map(([key,label,max]) => <label key={key}>{label} <input type="number" required min="1" max={max} step="1" value={editingRoutine[key]} onChange={e => setEditingRoutine(r => ({ ...r, [key]: e.target.value }))} /></label>)}
              {routineError && <p role="alert">{routineError}</p>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="primary">Salvar rotina</button>
                <button type="button" className="secondary" onClick={() => setEditingRoutine(null)}>Cancelar</button>
              </div>
            </form>}
            <p>Progresso: {cycle.completedFocus || 0} focos concluídos · {cycle.routine?.focusCount || 4} por sequência.</p>
            {cycle.pendingBreak && !isSessionActive && <p>Próximo descanso: {plannedBreakMinutes(cycle)} minutos.</p>}
            {!isSessionActive && !cycle.pendingBreak && (cycle.completedFocus || 0) > 0 && (
              <button type="button" className="secondary" onClick={resetRoutineProgress}>Reiniciar contagem da rotina</button>
            )}
          </div>
        )}
        {isBreak && <p>Descanso em andamento. Você decide quando iniciar o próximo foco.</p>}
      </section>
      {modal !== 'finish' && !isBreak && (
        <PendingRulePrompt
          pendingRules={pendingRules}
          goals={allGoals}
          acknowledgeRule={acknowledgeRule}
        />
      )}
      {cycle.enabled && !isBreak && !isSessionActive && cycle.pendingBreak && (
        <button type="button" className="secondary" onClick={() => { beginBreak(); }}>Iniciar descanso planejado</button>
      )}
      <div
        ref={timerFocusRef}
        className={`focus-timer-focus${isSessionActive ? ' is-active' : ''}`}
        tabIndex={-1}
        aria-label="Temporizador de foco"
      >
        <RadialFocusTimer
          seconds={focusTimer.seconds}
          totalDuration={focusTimer.totalDuration}
          elapsed={focusTimer.elapsed}
          endAt={focusTimer.endAt}
          running={focusTimer.running}
          paused={focusTimer.paused}
          completed={focusTimer.finished || (focusTimer.seconds === 0 && focusTimer.elapsed > 0)}
        />
      </div>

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
          {isBreak ? 'Encerrar descanso' : 'Registrar sessão'} <span className="start-icon"><NotePencil size={19} /></span>
        </button>
      )}

      {isSessionActive && (
        <button className="link-center" onClick={restart}>
          {isBreak ? 'Encerrar descanso' : 'Reiniciar sessão'}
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
          <StatCard label="Hoje" value={weeklyAttention} />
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
        <PendingRulePrompt
          pendingRules={pendingRules}
          goals={allGoals}
          acknowledgeRule={acknowledgeRule}
        />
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
