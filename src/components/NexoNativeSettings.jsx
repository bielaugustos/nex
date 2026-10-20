import React from 'react';
import { useStored } from '../hooks/useStored.js';
import {
  NATIVE_SETTINGS_KEY, nativeNotificationSupport, normalizeNativeSettings, notifyNativeOnDevice,
} from '../lib/nativeNotifications.js';

export default function NexoNativeSettings() {
  const [saved, setSaved] = useStored(NATIVE_SETTINGS_KEY, { enabled: false });
  const [feedback, setFeedback] = React.useState('');
  const settings = normalizeNativeSettings(saved);
  const support = nativeNotificationSupport();

  async function enable() {
    if (!support.supported) {
      setFeedback(support.reason);
      return;
    }
    try {
      const permission = await window.Notification.requestPermission();
      if (permission !== 'granted') {
        setSaved({ enabled: false });
        setFeedback('Permissão não concedida. Você pode continuar usando a central interna.');
        return;
      }
      setSaved({ enabled: true });
      setFeedback('Avisos nativos ativados neste dispositivo.');
    } catch {
      setFeedback('Não foi possível solicitar permissão neste navegador.');
    }
  }

  async function test() {
    const sent = await notifyNativeOnDevice({
      id: `test-${Date.now()}`,
      category: 'focus',
      title: 'Teste de notificação',
      message: 'Os avisos nativos do NEXO estão funcionando.',
    });
    setFeedback(sent
      ? 'Notificação de teste enviada ao sistema.'
      : 'O sistema não permitiu mostrar a notificação.');
  }

  return (
    <div className="nexo-native-settings">
      <strong>Avisos do dispositivo</strong>
      <p>
        Receba avisos enquanto o NEXO estiver aberto. Quando disponível, o service worker
        exibe o aviso de forma compatível com dispositivos móveis.
      </p>
      {!support.supported ? (
        <p role="status">{support.reason}</p>
      ) : (
        <div className="nexo-native-actions">
          {settings.enabled && support.permission === 'granted' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setSaved({ enabled: false });
                  setFeedback('Avisos nativos desativados no NEXO.');
                }}
              >
                Desativar
              </button>
              <button type="button" onClick={test}>Enviar teste</button>
            </>
          ) : (
            <button type="button" onClick={enable}>Ativar avisos nativos</button>
          )}
        </div>
      )}
      {feedback && <p role="status">{feedback}</p>}
    </div>
  );
}
