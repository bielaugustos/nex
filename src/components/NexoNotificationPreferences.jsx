import React from 'react';
import { useStored } from '../hooks/useStored.js';
import {
  NOTIFICATION_PREFERENCES_KEY,
  normalizeNotificationPreferences,
} from '../lib/notificationPreferences.js';

const LABELS = {
  focus: 'Foco',
  habits: 'Hábitos',
  journal: 'Diário',
  career: 'Carreira',
};

export default function NexoNotificationPreferences() {
  const [stored, setStored] = useStored(NOTIFICATION_PREFERENCES_KEY, {});
  const settings = normalizeNotificationPreferences(stored);
  const update = (patch) => {
    setStored((old) => ({ ...normalizeNotificationPreferences(old), ...patch }));
  };

  return (
    <section className="nexo-native-settings nexo-notification-preferences" aria-label="Preferências das notificações">
      <strong>Preferências de notificações deste dispositivo</strong>
      <p>
        Controle os avisos nativos gerados enquanto o NEXO está aberto. Os cartões
        da central continuam disponíveis.
      </p>
      <div className="nexo-notification-preference-list">
        {Object.entries(LABELS).map(([category, label]) => (
          <label key={category}>
            <input
              type="checkbox"
              checked={settings.categories[category]}
              onChange={(event) => update({
                categories: {
                  ...settings.categories,
                  [category]: event.target.checked,
                },
              })}
            />
            {label}
          </label>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={settings.journalReminder === true}
          onChange={(event) => update({ journalReminder: event.target.checked })}
        />
        Lembrete do Diário após as 18h
      </label>
      <label>
        <input
          type="checkbox"
          checked={settings.careerMatches === true}
          onChange={(event) => update({ careerMatches: event.target.checked })}
        />
        Correspondências de novas vagas externas
      </label>
      {settings.careerMatches && (
        <label>
          Relevância mínima das vagas
          <select
            value={settings.careerMinScore ?? 'high'}
            onChange={(event) => update({ careerMinScore: event.target.value })}
          >
            <option value="high">Maior relevância</option>
            <option value="any">Qualquer correspondência positiva</option>
          </select>
        </label>
      )}
      <label>
        Frequência dos avisos
        <select
          value={settings.frequency ?? 'instant'}
          onChange={(event) => update({ frequency: event.target.value })}
        >
          <option value="instant">Imediata</option>
          <option value="daily">No máximo uma por área/dia</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={settings.quietEnabled}
          onChange={(event) => update({ quietEnabled: event.target.checked })}
        />
        Horário de silêncio dos avisos nativos
      </label>
      {settings.quietEnabled && (
        <div className="nexo-notification-quiet">
          <label>
            Início
            <input
              type="time"
              value={settings.quietStart}
              onChange={(event) => update({ quietStart: event.target.value })}
            />
          </label>
          <label>
            Fim
            <input
              type="time"
              value={settings.quietEnd}
              onChange={(event) => update({ quietEnd: event.target.value })}
            />
          </label>
        </div>
      )}
      <p>
        Desativar aqui não revoga a permissão do navegador nem cancela uma
        inscrição Web Push. Use a seção Web Push para cancelar este dispositivo.
      </p>
    </section>
  );
}
