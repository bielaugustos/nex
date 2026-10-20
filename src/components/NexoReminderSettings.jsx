import React from 'react';
import { useStored } from '../hooks/useStored.js';
import { addNotification } from '../lib/notificationCenter.js';
import {
  dueReminders, normalizeReminderSettings, REMINDER_SETTINGS_KEY,
} from '../lib/localReminderSchedule.js';

const defaultGoals = [
  { name: 'Programação', color: '#f97316' },
  { name: 'Escrita', color: '#ec4899' },
  { name: 'Estudo', color: '#3b82f6' },
  { name: 'Design', color: '#8b5cf6' },
];

export default function NexoReminderSettings({ onReminders }) {
  const [saved, setSaved] = useStored(REMINDER_SETTINGS_KEY, {});
  const [lastFocusSelection] = useStored('focus-last-selection', {
    mode: 'Foco profundo',
    goal: 'Programação',
    focusColor: '#ff7015',
    focusIcon: null,
  });
  const [customGoals] = useStored('focus-goals', []);
  const settings = normalizeReminderSettings(saved);
  const [feedback, setFeedback] = React.useState('');
  const focusGoal = [...defaultGoals, ...(Array.isArray(customGoals) ? customGoals : [])]
    .find((item) => item.name === lastFocusSelection?.goal);

  const update = (patch) => {
    setSaved((old) => ({ ...normalizeReminderSettings(old), ...patch }));
  };

  React.useEffect(() => {
    if (!settings.enabled || (!settings.focus && !settings.habits)) return undefined;

    const check = () => {
      onReminders((old) => {
        let next = old;
        for (const item of dueReminders(settings, new Date(), old, {
          focusName: lastFocusSelection?.mode || 'Foco profundo',
          goal: lastFocusSelection?.goal || 'Programação',
          focusColor: lastFocusSelection?.focusColor || '#ff7015',
          focusIcon: lastFocusSelection?.focusIcon || null,
          goalColor: focusGoal?.color || '#f97316',
        })) {
          next = addNotification(next, item);
        }
        return next;
      });
    };

    check();
    const interval = setInterval(check, 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [
    settings.enabled,
    settings.focus,
    settings.habits,
    settings.focusTime,
    settings.habitTime,
    settings.quietEnabled,
    settings.quietStart,
    settings.quietEnd,
    lastFocusSelection,
    focusGoal,
    onReminders,
  ]);

  return (
    <section className="nexo-reminder-settings" aria-label="Lembretes locais">
      <strong>Lembretes de foco e hábitos</strong>
      <p>
        O NEXO verifica os horários apenas enquanto está aberto. Lembretes não são
        agendados no sistema e não funcionam com a aplicação suspensa ou fechada.
      </p>
      <label>
        <input
          type="checkbox"
          checked={settings.enabled}
          onChange={(event) => update({ enabled: event.target.checked })}
        />
        Ativar lembretes locais
      </label>
      {settings.enabled && (
        <div className="nexo-reminder-fields">
          <label>
            <input
              type="checkbox"
              checked={settings.focus}
              onChange={(event) => update({ focus: event.target.checked })}
            />
            Foco
          </label>
          <label>
            Horário do foco
            <input
              type="time"
              value={settings.focusTime}
              onChange={(event) => update({ focusTime: event.target.value })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={settings.habits}
              onChange={(event) => update({ habits: event.target.checked })}
            />
            Hábitos
          </label>
          <label>
            Horário dos hábitos
            <input
              type="time"
              value={settings.habitTime}
              onChange={(event) => update({ habitTime: event.target.value })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={settings.quietEnabled}
              onChange={(event) => update({ quietEnabled: event.target.checked })}
            />
            Respeitar horário de silêncio
          </label>
          {settings.quietEnabled && (
            <div className="nexo-reminder-quiet">
              <label>
                Das
                <input
                  type="time"
                  value={settings.quietStart}
                  onChange={(event) => update({ quietStart: event.target.value })}
                />
              </label>
              <label>
                Até
                <input
                  type="time"
                  value={settings.quietEnd}
                  onChange={(event) => update({ quietEnd: event.target.value })}
                />
              </label>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              update({ enabled: false });
              setFeedback('Lembretes pausados.');
            }}
          >
            Pausar lembretes
          </button>
        </div>
      )}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  );
}
