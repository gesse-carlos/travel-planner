import { useCallback, useEffect, useRef, useState } from 'react';
import { cloudConfigured } from '../../../lib/supabase.js';
import { readSession, signOut as endSession, subscribeToAuth } from '../services/auth.js';

export function useSession() {
  const mounted = useRef(true);
  const current = useRef({ scopeId: 0, userId: null });
  const [session, setSession] = useState({ authReady: !cloudConfigured, authSession: null, scopeId: 0 });
  const [guestMode, setGuestMode] = useState(false);

  // Invalide respostas antigas imediatamente, inclusive em uma sequência A → B → A.
  const applySession = useCallback((next) => {
    const userId = next?.user?.id || null;
    if (current.current.userId !== userId) {
      current.current = { userId, scopeId: current.current.scopeId + 1 };
    }
    if (userId) setGuestMode(false);
    setSession({ authReady: true, authSession: userId ? next : null, scopeId: current.current.scopeId });
  }, []);

  useEffect(() => {
    if (!cloudConfigured) return undefined;
    mounted.current = true;
    let active = true;
    let receivedEvent = false;
    const unsubscribe = subscribeToAuth((event, next) => {
      if (!active || (event === 'INITIAL_SESSION' && receivedEvent)) return;
      receivedEvent = true;
      applySession(event === 'SIGNED_OUT' ? null : next);
    });
    const load = async () => {
      try {
        const initial = await readSession();
        if (active && !receivedEvent) applySession(initial);
      } catch {
        if (active && !receivedEvent) applySession(null);
      }
    };
    load();
    return () => {
      active = false;
      mounted.current = false;
      unsubscribe();
    };
  }, [applySession]);

  const isCurrentSession = useCallback(() => mounted.current && current.current.scopeId === session.scopeId, [session.scopeId]);
  const signOut = async () => {
    if (!isCurrentSession()) return;
    await endSession();
    if (isCurrentSession()) applySession(null);
  };

  return { ...session, guestMode, setGuestMode, isCurrentSession, signOut };
}
