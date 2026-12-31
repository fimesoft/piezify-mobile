import { useQuery } from '@tanstack/react-query';
import { onboardingApi } from './api';

const CATALOG_STALE_MS = 5 * 60_000;

export function useCountries() {
  return useQuery({
    queryKey: ['onboarding', 'countries'],
    queryFn: ({ signal }) => onboardingApi.countries(signal),
    staleTime: CATALOG_STALE_MS,
  });
}

export function useStoreTypes() {
  return useQuery({
    queryKey: ['onboarding', 'store-types'],
    queryFn: ({ signal }) => onboardingApi.storeTypes(signal),
    staleTime: CATALOG_STALE_MS,
  });
}
