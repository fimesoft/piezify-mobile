import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { configureApiSession } from '@/shared/api/client';
import { ApiError } from '@/shared/api/errors';
import { secureStorage } from '@/shared/storage/secure';
import { authApi, type SessionUser } from './api';

const TOKEN_KEY = 'piezify.session.token';
export const SESSION_QUERY_KEY = ['auth', 'me'] as const;

let currentToken: string | null = null;

type SessionStatus = 'restoring' | 'signedOut' | 'signedIn';

interface SessionValue {
  status: SessionStatus;
  user: SessionUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  /** Toma la sesión que la API ya abrió (cookie y, si llega, token), p. ej. tras el alta. */
  adoptSession: (token?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [tokenLoaded, setTokenLoaded] = useState(false);

  const clearLocalSession = useCallback(() => {
    currentToken = null;
    void secureStorage.remove(TOKEN_KEY);
    queryClient.cancelQueries();
    // La query de sesión no se elimina: su observador debe recibir el `null`.
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'storefront' && q.queryKey[0] !== 'auth' });
    queryClient.setQueryData(SESSION_QUERY_KEY, null);
  }, [queryClient]);

  useEffect(() => {
    configureApiSession(() => currentToken, clearLocalSession);
    secureStorage
      .get(TOKEN_KEY)
      .then((token) => {
        currentToken = token;
      })
      .finally(() => setTokenLoaded(true));
  }, [clearLocalSession]);

  // La cookie de la API (o el token guardado) decide si la sesión sigue viva al reabrir la app.
  const me = useQuery<SessionUser | null>({
    queryKey: SESSION_QUERY_KEY,
    enabled: tokenLoaded,
    staleTime: 60_000,
    queryFn: async ({ signal }) => {
      try {
        return await authApi.me(signal);
      } catch (error) {
        if (error instanceof ApiError && error.isUnauthorized) return null;
        throw error;
      }
    },
  });

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => authApi.login(email, password),
  });

  const adoptSession = useCallback(
    async (token?: string) => {
      if (token) {
        currentToken = token;
        await secureStorage.set(TOKEN_KEY, token);
      }
      // `login` y el alta devuelven el usuario sin los datos del tenant; `info` es la fuente completa.
      await queryClient.fetchQuery({
        queryKey: SESSION_QUERY_KEY,
        queryFn: ({ signal }) => authApi.me(signal),
        staleTime: 0,
      });
    },
    [queryClient],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await loginMutation.mutateAsync({ email, password });
      await adoptSession(result.token);
    },
    [loginMutation, adoptSession],
  );

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearLocalSession();
    }
  }, [clearLocalSession]);

  const value = useMemo<SessionValue>(() => {
    const user = me.data ?? null;
    let status: SessionStatus = 'restoring';
    if (tokenLoaded && !me.isPending) status = user ? 'signedIn' : 'signedOut';
    // Sin red al restaurar: no hay usuario confirmado, se trata como sin sesión.
    if (tokenLoaded && me.isError && !user) status = 'signedOut';
    return { status, user, signIn, adoptSession, signOut };
  }, [me.data, me.isPending, me.isError, tokenLoaded, signIn, adoptSession, signOut]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de SessionProvider');
  return ctx;
}
