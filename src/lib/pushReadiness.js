const isStandalone = (environment) => (
  environment?.navigator?.standalone === true
  || environment?.matchMedia?.('(display-mode: standalone)')?.matches === true
);

export function pushReadiness(environment = globalThis) {
  const secureContext = environment?.isSecureContext === true;
  const serviceWorker = Boolean(environment?.navigator?.serviceWorker);
  const pushManager = 'PushManager' in (environment || {});
  const notifications = 'Notification' in (environment || {});
  const permission = notifications
    ? environment.Notification.permission || 'unknown'
    : 'unavailable';
  const pwa = isStandalone(environment);
  const supported = secureContext && serviceWorker && pushManager && notifications;

  return {
    ok: supported,
    secureContext,
    serviceWorker,
    pushManager,
    notifications,
    permission,
    pwa,
    reason: supported
      ? (pwa
        ? 'Navegador e PWA estão prontos para validação.'
        : 'Navegador compatível. Instale a PWA para validar o recebimento com o aplicativo fechado.')
      : 'Este ambiente não reúne todos os requisitos básicos de Web Push.',
  };
}
