import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { addNetworkStateListener } from 'expo-network';
import { AppState, type AppStateStatus } from 'react-native';
import { ApiError } from './errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.kind === 'http' && error.status < 500) return false;
        return failureCount < 2;
      },
    },
    // Las escrituras no se reintentan solas: la API no tiene idempotencia en todos los endpoints.
    mutations: { retry: false },
  },
});

/** Revalida al volver a primer plano y pausa/reanuda según la conectividad. */
export function bindQueryLifecycle() {
  const appState = AppState.addEventListener('change', (status: AppStateStatus) => {
    focusManager.setFocused(status === 'active');
  });
  onlineManager.setEventListener((setOnline) => {
    const network = addNetworkStateListener((state) => setOnline(state.isConnected !== false));
    return () => network.remove();
  });
  return () => appState.remove();
}
