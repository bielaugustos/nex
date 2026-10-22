import React from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { activateStorageScope } from '../lib/accountStorage32_3_3.js';
import { NexoProvider } from '../store/NexoContext.jsx';
import App from '../App.jsx';

/** Do not mount private app state until auth identity has been checked. */
export default function AccountWorkspace() {
  const [scope, setScope] = React.useState(null);

  React.useEffect(() => {
    let live = true;
    let ticket = 0;
    const verify = async () => {
      const current = ++ticket;
      setScope(null);
      if (!supabase) {
        if (live && current === ticket) setScope('guest');
        return;
      }
      try {
        const { data: cached, error: cacheError } = await supabase.auth.getSession();
        if (!live || current !== ticket) return;
        if (cacheError) {
          setScope(null);
          return;
        }
        if (!cached?.session) {
          setScope('guest');
          return;
        }
        const { data, error } = await supabase.auth.getUser();
        if (!live || current !== ticket) return;
        if (error) {
          setScope(null);
          return;
        }
        setScope(data?.user?.id ?? 'guest');
      } catch {
        if (live && current === ticket) setScope(null);
      }
    };

    void verify();
    if (!supabase) return () => { live = false; };
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      queueMicrotask(() => {
        if (live) void verify();
      });
    });
    return () => {
      live = false;
      ticket += 1;
      subscription.unsubscribe();
    };
  }, []);

  if (scope === null) {
    return <main role="status" aria-live="polite" className="content">Verificando sua sessão com segurança…</main>;
  }

  activateStorageScope(scope);
  return <NexoProvider key={scope}><App /></NexoProvider>;
}
