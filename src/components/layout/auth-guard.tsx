"use client";

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { SplashScreen } from '@/components/layout/splash-screen';
import { useSeasonsStore } from '@/store/useSeasonsStore';
import { useAppStore } from '@/store/useAppStore';


export function AuthGuard({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const hasInitialized = useAppStore((s) => s.hasInitialized);
  const setHasInitialized = useAppStore((s) => s.setHasInitialized);

  // Pagine pubbliche (legali, landing e sondaggi giocatore via token): non richiedono autenticazione
  const isPublicLegal =
    pathname === '/termini' ||
    pathname === '/privacy' ||
    pathname === '/landing' ||
    pathname.startsWith('/sondaggio');

  const fetchSettings = useSettingsStore((s) => s.fetchSettings);
  const fetchSeasons = useSeasonsStore((s) => s.fetchAll);
  const resetSeasons = useSeasonsStore((s) => s.resetSeasons);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !isInitialized) return;

    if (!isAuthenticated || !user) {
      resetSeasons();
      return;
    }

    if (hasInitialized) return;

    let cancelled = false;
    // Garanzia hard-cap: lo splash screen non deve mai bloccarsi oltre 3s su reti lente
    const safetyTimer = setTimeout(() => {
      if (!cancelled) setHasInitialized(true);
    }, 3000);

    const initData = async () => {
      const seasonsState = useSeasonsStore.getState();
      const sameUserCachedSeason =
        seasonsState.ownerUserId === user.id && seasonsState.activeSeason !== null;

      if (seasonsState.ownerUserId && seasonsState.ownerUserId !== user.id) {
        resetSeasons();
      }

      if (sameUserCachedSeason) {
        // Ingresso immediato con stagione in cache; refresh in background
        setHasInitialized(true);
        void Promise.allSettled([fetchSettings(user.id), fetchSeasons()]);
        return;
      }

      try {
        await Promise.all([
          fetchSettings(user.id),
          fetchSeasons(),
        ]);
      } catch (error) {
        console.error("Global init error:", error);
      } finally {
        if (!cancelled) {
          setHasInitialized(true);
        }
      }
    };

    void initData();

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
    };
  }, [mounted, isInitialized, isAuthenticated, user, hasInitialized, fetchSettings, fetchSeasons, resetSeasons, setHasInitialized]);

  useEffect(() => {
    if (mounted && isInitialized && !isAuthenticated && pathname !== '/login' && !isPublicLegal) {
      router.push('/login');
    }
  }, [isAuthenticated, isInitialized, pathname, router, mounted, isPublicLegal]);

  const isLoginPage = pathname === '/login';

  // Se siamo in login o in una pagina pubblica, renderizziamo subito senza flash di SplashScreen
  if (isLoginPage || isPublicLegal) {
    return <>{children}</>;
  }

  // Hydration guard: show splash screen until mounted on client
  if (!mounted) {
    return <SplashScreen />;
  }

  // Aspettiamo che firebase e i dati globali siano pronti prima di entrare
  if (!isInitialized || (isAuthenticated && !hasInitialized)) {
    return <SplashScreen />;
  }

  // Se non autenticato, reindirizziamo ma mostriamo splash nel frattempo
  if (!isAuthenticated) {
    return <SplashScreen />;
  }

  return <>{children}</>;
}
