import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';

// The UI state is only a hint; every remote read/write revalidates via getUser().
export function useCloudReviewIdentity() {
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    let mounted = true;
    if (!supabase) return undefined;
    const refresh = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (mounted) setUserId(error ? null : data?.user?.id ?? null);
      } catch {
        if (mounted) setUserId(null);
      }
    };
    void refresh();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      if (mounted) setUserId(null);
      // Avoid nested auth calls inside onAuthStateChange's callback.
      queueMicrotask(refresh);
    });
    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  return userId;
}
