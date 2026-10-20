import React from 'react';
import { pushSupport } from '../lib/webPushClient.js';
import { pushReadiness } from '../lib/pushReadiness.js';
import {
  connectInvite, currentSession, endSession, registerDevice,
  listRemoteReminders, removeDevice, saveRemoteReminder, sendDeviceTest,
  updateDevicePreferences,
} from '../lib/authenticatedPushClient.js';

const REMINDER_CATEGORIES = [
  ['focus', 'Foco'],
  ['habits', 'Hábitos'],
  ['journal', 'Diário'],
  ['career', 'Carreira'],
];

export default function NexoWebPushSettings() {
  const [invite, setInvite] = React.useState('');
  const [session, setSession] = React.useState(null);
  const [devices, setDevices] = React.useState([]);
  const [reminders, setReminders] = React.useState([]);
  const [drafts, setDrafts] = React.useState({});
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [readiness, setReadiness] = React.useState(null);
  const support = typeof window !== 'undefined' ? pushSupport() : null;

  const refresh = React.useCallback(async () => {
    try {
      const info = await currentSession();
      setSession(info.authenticated);
      setDevices(info.devices || []);
      if (info.authenticated) {
        const result = await listRemoteReminders();
        setReminders(result.reminders || []);
      } else {
        setReminders([]);
      }
    } catch {
      setSession(false);
      setDevices([]);
      setReminders([]);
    }
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const perform = async (action) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      await refresh();
      setMessage('Operação concluída.');
    } catch (error) {
      setMessage(error?.message || 'Falha no servidor.');
    } finally {
      setBusy(false);
    }
  };

  const reminderFor = (deviceId, category) => reminders.find(
    (item) => item.deviceId === deviceId && item.category === category,
  );

  const draftFor = (deviceId, category) => drafts[`${deviceId}:${category}`] || {};

  const updateDraft = (deviceId, category, patch) => {
    setDrafts((current) => ({
      ...current,
      [`${deviceId}:${category}`]: {
        ...draftFor(deviceId, category),
        ...patch,
      },
    }));
  };

  return (
    <section className="nexo-native-settings nexo-web-push-settings" aria-label="Web Push autenticado">
      <strong>Notificações com o aplicativo fechado (experimental)</strong>
      <p>
        Conecte uma sessão de desenvolvimento para gerenciar os dispositivos
        vinculados. O token administrativo não é usado no aplicativo.
      </p>
      {!support?.ok && <p role="status">{support?.reason || 'Web Push não disponível.'}</p>}
      <button
        type="button"
        onClick={() => setReadiness(pushReadiness())}
      >
        Verificar navegador e PWA
      </button>
      {readiness && (
        <div className="nexo-push-readiness" role="status" aria-live="polite">
          <strong>{readiness.reason}</strong>
          <span>Navegador seguro: {readiness.secureContext ? 'sim' : 'não'}</span>
          <span>Service Worker: {readiness.serviceWorker ? 'disponível' : 'indisponível'}</span>
          <span>Push Manager: {readiness.pushManager ? 'disponível' : 'indisponível'}</span>
          <span>Notification API: {readiness.notifications ? 'disponível' : 'indisponível'}</span>
          <span>Permissão atual: {readiness.permission}</span>
          <span>PWA instalada/aberta: {readiness.pwa ? 'sim' : 'não'}</span>
        </div>
      )}
      {session ? (
        <>
          <p>Sessão ativa · {devices.length} dispositivo(s) registrado(s)</p>
          <button
            type="button"
            disabled={busy || !support?.ok}
            onClick={() => perform(registerDevice)}
          >
            Registrar este dispositivo
          </button>
          {devices.map((device) => (
            <div key={device.deviceId} className="nexo-push-device">
              <small>Dispositivo {device.deviceId.slice(0, 8)}…</small>
              <button
                type="button"
                disabled={busy}
                onClick={() => perform(() => updateDevicePreferences(device.deviceId))}
              >
                Sincronizar preferências
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => perform(() => sendDeviceTest(device.deviceId))}
              >
                Enviar teste neste dispositivo
              </button>
              <details className="nexo-push-reminders">
                <summary>Lembretes diários deste dispositivo</summary>
                <p>
                  O horário usa o fuso sincronizado deste dispositivo. O servidor
                  precisa permanecer ligado para realizar os envios.
                </p>
                {REMINDER_CATEGORIES.map(([category, label]) => {
                  const saved = reminderFor(device.deviceId, category);
                  const draft = draftFor(device.deviceId, category);
                  const time = draft.time ?? saved?.time ?? '09:00';
                  const enabled = draft.enabled ?? saved?.enabled ?? false;
                  return (
                    <div key={category} className="nexo-push-reminder-row">
                      <label htmlFor={`nexo-push-${device.deviceId}-${category}`}>
                        {label}
                      </label>
                      <input
                        id={`nexo-push-${device.deviceId}-${category}`}
                        type="time"
                        value={time}
                        disabled={busy}
                        onChange={(event) => updateDraft(
                          device.deviceId,
                          category,
                          { time: event.target.value },
                        )}
                      />
                      <label className="nexo-push-reminder-toggle">
                        <input
                          type="checkbox"
                          checked={enabled}
                          disabled={busy}
                          onChange={(event) => updateDraft(
                            device.deviceId,
                            category,
                            { enabled: event.target.checked },
                          )}
                        />
                        Ativo
                      </label>
                      <button
                        type="button"
                        disabled={busy || !time}
                        onClick={() => perform(() => saveRemoteReminder({
                          deviceId: device.deviceId,
                          category,
                          time,
                          enabled,
                        }))}
                      >
                        Salvar
                      </button>
                      {saved && (
                        <small role="status">
                          {saved.enabled ? `Programado: ${saved.time}` : 'Pausado'}
                        </small>
                      )}
                    </div>
                  );
                })}
              </details>
              <button
                type="button"
                disabled={busy}
                onClick={() => perform(() => removeDevice(device.deviceId))}
              >
                Remover
              </button>
            </div>
          ))}
          <button type="button" disabled={busy} onClick={() => perform(endSession)}>
            Encerrar sessão
          </button>
        </>
      ) : (
        <div className="nexo-push-invite">
          <label htmlFor="nexo-dev-invite">Convite temporário de desenvolvimento</label>
          <input
            id="nexo-dev-invite"
            type="password"
            autoComplete="off"
            value={invite}
            onChange={(event) => setInvite(event.target.value)}
          />
          <button
            type="button"
            disabled={busy || !invite.trim()}
            onClick={() => perform(async () => {
              await connectInvite(invite.trim());
              setInvite('');
            })}
          >
            Conectar dispositivo
          </button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
