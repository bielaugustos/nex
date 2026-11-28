import React from 'react';
import { useStored } from '../hooks/useStored.js';
import {
  NATIVE_SETTINGS_KEY, nativeNotificationSupport, normalizeNativeSettings, notifyNativeOnDevice,
} from '../lib/nativeNotifications.js';

export default function NexoNativeSettings() {
  const [saved, setSaved] = useStored(NATIVE_SETTINGS_KEY, { enabled: false });
  const [feedback, setFeedback] = React.useState('');
  const [testing, setTesting] = React.useState(false);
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
    if (window.Notification?.permission !== 'granted') {
      setSaved({ enabled: false });
      setFeedback('Permissão de notificações revogada. Ative os avisos novamente.');
      return;
    }
    setTesting(true);
    const sent = await notifyNativeOnDevice({
      id: `test-${Date.now()}`,
      tag: 'settings-test',
      category: 'journal',
      title: 'Teste de notificação',
      message: 'Os avisos nativos do NEXO estão funcionando.',
      type: 'nexo-native-test',
      payload: {
        title: 'Teste de notificação',
        message: 'Os avisos nativos do NEXO estão funcionando.',
        category: 'journal',
      },
      actions: [
        { action: 'confirm', title: 'Confirmar' },
        { action: 'dismiss', title: 'Fechar' },
      ],
    });
    setTesting(false);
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
                className="nxa-btn"
                onClick={() => {
                  setSaved({ enabled: false });
                  setFeedback('Avisos nativos desativados no NEXO.');
                }}
              >
                <span>desativar</span>
              </button>
              <button type="button" className="nxa-btn is-primary" onClick={test} disabled={testing}>
                <span>enviar teste</span>
              </button>
            </>
          ) : (
            <button type="button" className="nxa-btn is-primary" onClick={enable}>
              <span>ativar avisos nativos</span>
            </button>
          )}
        </div>
      )}
      {feedback && <p role="status">{feedback}</p>}
    </div>
  );
}
