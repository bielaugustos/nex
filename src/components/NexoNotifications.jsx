import React from 'react';
import {
  ArrowRight, CaretDown, CaretUp, Check, ClockCounterClockwise, X,
} from '@phosphor-icons/react';
import { focusIcons } from './focusIcons.js';
import { selectVisibleToasts } from '../lib/notificationPriority.js';
import { shouldDeferDuringFocus, releaseDeferredNotices } from '../lib/focusInterruptionPolicy.js';
import { useStored } from '../hooks/useStored.js';
import { useNexo } from '../store/NexoContext.jsx';
import {
  normalizeNotifications, unreadNotifications, updateNotification,
  inboxNotifications, historyNotifications,
} from '../lib/notificationCenter.js';
import '../styles/nexoNotifications.css';
import NexoNativeSettings from './NexoNativeSettings.jsx';
import {
  normalizeNativeSettings, notifyNativeOnDevice, shouldPresentLocalNative,
} from '../lib/nativeNotifications.js';
import NexoReminderSettings from './NexoReminderSettings.jsx';
import NexoWebPushSettings from './NexoWebPushSettings.jsx';
import NexoNotificationPreferences from './NexoNotificationPreferences.jsx';
import {
  canDisplayNativeNotice, NOTIFICATION_PREFERENCES_KEY,
} from '../lib/notificationPreferences.js';

const TARGETS = { focus: 'Foco', habits: 'Regras', journal: 'Notas', career: 'Vagas' };
const LABELS = { focus: 'FOCO', habits: 'HÁBITOS', journal: 'NOTAS', career: 'VAGAS' };

const formatNotificationTime = (stamp) => {
  const minutes = Math.max(0, Math.floor((Date.now() - stamp) / 60000));
  return minutes < 1
    ? 'AGORA'
    : minutes < 60
      ? `HÁ ${minutes} MIN`
      : minutes < 1440
        ? `HÁ ${Math.floor(minutes / 60)} H`
        : new Date(stamp).toLocaleDateString('pt-BR');
};

export default function NexoNotifications({ navigate, currentTab }) {
  const {
    notifications: stored,
    setNotifications: setStored,
    acknowledgeRule,
    sessions,
    focusTimer,
  } = useNexo();
  const [nativeSettings] = useStored('native-notification-settings', { enabled: false });
  const [notificationPreferences] = useStored(NOTIFICATION_PREFERENCES_KEY, {});
  const [open, setOpen] = React.useState(false);
  const [expanded, setExpanded] = React.useState(null);
  const [section, setSection] = React.useState('inbox');
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [now, setNow] = React.useState(() => Date.now());
  const [toasts, setToasts] = React.useState([]);
  const [deferredToastIds, setDeferredToastIds] = React.useState([]);
  const [expandedToastId, setExpandedToastId] = React.useState(null);
  const [completedToastIds, setCompletedToastIds] = React.useState(() => new Set());

  // Toasts are transient while the notification inbox remains persistent.
  // Expanding a toast pauses its dismissal so actions are accessible.
  React.useEffect(() => {
    if (toasts.length === 0) return undefined;
    const pending = toasts.filter((item) => item.id !== expandedToastId);
    if (pending.length === 0) return undefined;
    const timer = window.setTimeout(() => {
      const ids = new Set(pending.map((item) => item.id));
      setToasts((current) => current.filter((item) => !ids.has(item.id)));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [toasts, expandedToastId]);

  React.useEffect(() => {
    if (!open) return undefined;
    const interval = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(interval);
  }, [open]);
  const items = React.useMemo(() => {
    const sessionColors = new Map(
      (Array.isArray(sessions) ? sessions : [])
        .filter((session) => session?.focusColor)
        .map((session) => [`focus:${session.id}`, session.focusColor]),
    );
    return normalizeNotifications(stored).map((item) => (
      item.category === 'focus' && !item.accentColor && sessionColors.has(item.id)
        ? { ...item, accentColor: sessionColors.get(item.id) }
        : item
    ));
  }, [stored, sessions]);
  const sourceItems = section === 'history'
    ? historyNotifications(items, now)
    : inboxNotifications(items, now);
  const visibleItems = sourceItems.filter(
    (item) => categoryFilter === 'all' || item.category === categoryFilter,
  );
  const count = unreadNotifications(inboxNotifications(items, now));
  const nativeEnabled = normalizeNativeSettings(nativeSettings).enabled;
  const seenNativeIds = React.useRef(null);

  const goTo = (item) => {
    setStored((old) => updateNotification(old, item.id, { read: true }));
    navigate(TARGETS[item.category] || 'Foco');
    setOpen(false);
    setToasts((current) => current.filter((toast) => toast.id !== item.id));
    setExpandedToastId((current) => (current === item.id ? null : current));
  };

  const removeToast = (id) => {
    setToasts((current) => current.filter((item) => item.id !== id));
    setExpandedToastId((current) => (current === id ? null : current));
  };

  const confirmToast = (item) => {
    if (item.category !== 'habits' || item.action !== 'checklist' || !item.ruleEventId) return;
    acknowledgeRule(item.ruleEventId, true);
    setCompletedToastIds((current) => new Set(current).add(item.id));
    setStored((old) => updateNotification(old, item.id, {
      read: true,
      dismissed: false,
    }));
  };

  const toggleFocusCompletion = (item) => {
    if (item.category !== 'focus') return;
    setCompletedToastIds((current) => {
      const next = new Set(current);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  };

  const dismissToastAfterDelay = (id) => {
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
      setExpandedToastId((current) => (current === id ? null : current));
      setCompletedToastIds((current) => {
        if (!current.has(id)) return current;
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }, 2000);
  };

  React.useEffect(() => {
    if (focusTimer?.running || deferredToastIds.length === 0) return;
    const released = releaseDeferredNotices(items, deferredToastIds);
    if (released.length) {
      setToasts((current) => selectVisibleToasts([...current, ...released], 3));
    }
    setDeferredToastIds([]);
  }, [focusTimer?.running, items, deferredToastIds]);

  React.useEffect(() => {
    if (!focusTimer?.running) return;
    const postponed = toasts.filter((notice) => shouldDeferDuringFocus(notice, focusTimer));
    if (!postponed.length) return;
    setDeferredToastIds((queued) => [...new Set([...queued, ...postponed.map((notice) => notice.id)])]);
    setToasts((current) => current.filter((notice) => !shouldDeferDuringFocus(notice, focusTimer)));
  }, [focusTimer?.running, toasts]);

  React.useEffect(() => {
    const currentIds = new Set(items.map((item) => item.id));
    if (seenNativeIds.current === null) {
      seenNativeIds.current = currentIds;
      return;
    }
    const newItems = items.filter((item) => (
      !seenNativeIds.current.has(item.id)
      && !item.read
      && !item.dismissed
    ));
    const deferred = newItems.filter((item) => shouldDeferDuringFocus(item, focusTimer));
    const immediate = newItems.filter((item) => !shouldDeferDuringFocus(item, focusTimer));
    if (deferred.length) {
      setDeferredToastIds((queued) => [...new Set([...queued, ...deferred.map((item) => item.id)])]);
    }
    if (immediate.length) {
      setToasts((current) => {
        const existing = new Set(current.map((item) => item.id));
        return selectVisibleToasts([...current, ...immediate.filter((item) => !existing.has(item.id))], 3);
      });
    }
    for (const item of immediate) {
      if (
        nativeEnabled
        && shouldPresentLocalNative(window)
        && canDisplayNativeNotice(notificationPreferences, item.category)
      ) {
        void notifyNativeOnDevice(item, (target) => navigate(TARGETS[target.category] || 'Foco'));
      }
    }
    seenNativeIds.current = currentIds;
  }, [items, nativeEnabled, navigate, notificationPreferences, focusTimer?.running, focusTimer?.finished]);

  const visibleToasts = currentTab === 'Foco' 
    ? toasts.filter((toast) => toast.category !== 'habits')
    : toasts;

  return (
    <div className={`nexo-notifications-root${open ? ' is-open' : ''}`}>
      {visibleToasts.length > 0 && (
        <div className="nexo-event-toasts" aria-live="polite">
          {visibleToasts.map((toast) => (
            <div className="nexo-event-toast" role="status" key={toast.id}>
              <div className="nexo-event-toast-copy">
                {(toast.focusName || toast.goal) && (
                  <div className="nexo-event-toast-title-row">
                    <span className="nexo-event-toast-context">
                    {toast.focusName && (
                      <span
                        className="nexo-event-toast-focus"
                        style={toast.accentColor ? { color: toast.accentColor } : undefined}
                      >
                        {toast.focusName}
                      </span>
                    )}
                    {toast.focusName && toast.goal && <span aria-hidden="true"> · </span>}
                    {toast.goal && (
                      <span
                        className="nexo-event-toast-goal"
                        style={toast.goalColor ? { color: toast.goalColor } : undefined}
                      >
                        {toast.goal}
                      </span>
                    )}
                    </span>
                    <ArrowRight className="nexo-event-toast-title-arrow" size={14} aria-hidden="true" />
                    <strong>{toast.title}</strong>
                  </div>
                )}
                {!toast.focusName && !toast.goal && <strong>{toast.title}</strong>}
                <span>{toast.message}</span>
              </div>
              <div className="nexo-event-toast-actions">
                {expandedToastId === toast.id && (
                  <div className="nexo-event-toast-primary-actions">
                    <button type="button" onClick={() => goTo(toast)}>
                      <ArrowRight size={14} aria-hidden="true" />
                      Abrir
                    </button>
                    {(toast.category === 'focus' || (toast.category === 'habits' && toast.action === 'checklist')) && (
                      <button
                        className={`nexo-event-toast-complete${completedToastIds.has(toast.id) ? ' is-on' : ''}`}
                        type="button"
                        aria-pressed={completedToastIds.has(toast.id)}
                        style={toast.goalColor ? { '--toast-goal-color': toast.goalColor } : undefined}
                        onClick={() => {
                          if (toast.category === 'focus') toggleFocusCompletion(toast);
                          else confirmToast(toast);
                          dismissToastAfterDelay(toast.id);
                        }}
                      >
                        <Check size={14} aria-hidden="true" />
                        Concluído
                      </button>
                    )}
                  </div>
                )}
                <div className="nexo-event-toast-secondary-actions">
                  {toast.focusIcon && focusIcons[toast.focusIcon] && (() => {
                    const FocusIcon = focusIcons[toast.focusIcon];
                    return <FocusIcon className="nexo-event-toast-action-focus-icon" size={20} aria-hidden="true" />;
                  })()}
                  <button
                    className="nexo-event-toast-details-toggle"
                    type="button"
                    aria-label={expandedToastId === toast.id ? 'Recolher detalhes' : 'Expandir detalhes'}
                    aria-expanded={expandedToastId === toast.id}
                    title={expandedToastId === toast.id ? 'Recolher detalhes' : 'Expandir detalhes'}
                    onClick={() => setExpandedToastId((current) => (
                      current === toast.id ? null : toast.id
                    ))}
                  >
                    {expandedToastId === toast.id
                      ? <CaretUp size={16} weight="bold" aria-hidden="true" />
                      : <CaretDown size={16} weight="bold" aria-hidden="true" />}
                  </button>
                  <button
                    className="nexo-event-toast-close"
                    type="button"
                    aria-label={`Fechar: ${toast.title}`}
                    onClick={() => {
                      setToasts((current) => current.filter((item) => item.id !== toast.id));
                      setExpandedToastId((current) => (current === toast.id ? null : current));
                    }}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {open && (
        <section
          id="nexo-notifications-panel"
          className="nexo-notifications-panel"
          aria-label="Central de notificações"
        >
          <header className="nexo-notifications-heading">
            <div>
              <strong>Notificações</strong>
              <p>{count ? `${count} não lida${count === 1 ? '' : 's'}` : 'Tudo em dia'}</p>
            </div>
            <button type="button" aria-label="Fechar central" onClick={() => setOpen(false)}>
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <nav className="nexo-notification-tabs" aria-label="Seções de notificações">
            {[
              ['inbox', 'Caixa de entrada'],
              ['history', 'Histórico'],
              ['settings', 'Configurações'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={section === id}
                className={section === id ? 'is-active' : ''}
                onClick={() => {
                  setSection(id);
                  setExpanded(null);
                }}
              >
                {label}
              </button>
            ))}
          </nav>
          {section !== 'settings' && (
            <label className="nexo-notification-filter">
              <span>Mostrar</span>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option value="all">Todas as áreas</option>
                <option value="focus">Foco</option>
                <option value="habits">Hábitos</option>
                <option value="journal">Diário</option>
                <option value="career">Carreira</option>
              </select>
            </label>
          )}
          {section !== 'settings' && (visibleItems.length === 0 ? (
            <p className="nexo-notifications-empty">
              {section === 'history'
                ? 'Nenhum aviso arquivado ou adiado.'
                : 'Nenhum aviso pendente nesta categoria.'}
            </p>
          ) : (
            <div className="nexo-notifications-list">
              {visibleItems.map((item) => (
                <article
                  key={item.id}
                  className={`nexo-notification-card nexo-notification-${item.category}${expanded === item.id ? ' is-expanded' : ''}`}
                >
                  <div className="nexo-notification-top">
                    <span className="nexo-notification-kicker">
                      ● NEXO · {LABELS[item.category] || 'ATIVIDADE'}{!item.read ? ' · NOVA' : ''}
                    </span>
                    <span className="nexo-notification-time">{formatNotificationTime(item.createdAt)}</span>
                  </div>
                  <strong className="nexo-notification-title">{item.title}</strong>
                  <p>{item.message}</p>
                  {expanded === item.id && (
                    <div className="nexo-notification-detail">
                      Abra a área correspondente para continuar sua atividade. O NEXO não executará
                      nenhuma ação sem sua confirmação.
                    </div>
                  )}
                  <div className="nexo-notification-actions">
                    <button className="primary" type="button" onClick={() => goTo(item)}>
                      <ArrowRight size={15} aria-hidden="true" /> Abrir {LABELS[item.category]?.toLowerCase()}
                    </button>
                    {section === 'history' ? (
                      <button
                        type="button"
                        onClick={() => setStored((old) => updateNotification(old, item.id, {
                          dismissed: false,
                          snoozedUntil: 0,
                        }))}
                      >
                        Restaurar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStored((old) => updateNotification(old, item.id, {
                          snoozedUntil: Date.now() + 60 * 60 * 1000,
                        }))}
                      >
                        Adiar 1 h
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setExpanded(expanded === item.id ? null : item.id);
                        setStored((old) => updateNotification(old, item.id, { read: true }));
                      }}
                    >
                      {expanded === item.id ? 'Recolher' : 'Detalhes'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Dispensar: ${item.title}`}
                      onClick={() => setStored((old) => updateNotification(old, item.id, {
                        dismissed: true,
                        read: true,
                      }))}
                    >
                      <Check size={16} aria-hidden="true" /> Dispensar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ))}
          {section === 'settings' && (
            <>
              <NexoReminderSettings onReminders={setStored} />
              <NexoNativeSettings />
              <NexoNotificationPreferences />
              <NexoWebPushSettings />
            </>
          )}
          <footer>
            <span>Os avisos ficam apenas neste dispositivo.</span>
            <button
              type="button"
              onClick={() => setStored((old) => normalizeNotifications(old).map((item) => ({
                ...item,
                read: true,
              })))}
            >
              <ClockCounterClockwise size={15} aria-hidden="true" /> Marcar lidas
            </button>
          </footer>
        </section>
      )}
    </div>
  );
}
