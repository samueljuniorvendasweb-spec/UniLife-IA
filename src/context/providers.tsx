'use client';

import { AuthProvider } from '@/context/auth-provider';
import { FirebaseClientProvider } from '@/firebase';
import { Toaster } from '@/components/ui/toaster';
import { SWRConfig } from 'swr';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button } from '@/components/ui/button';
import { ShieldAlert } from 'lucide-react';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary
      fallback={
        <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-background p-4 text-center text-foreground">
          <ShieldAlert className="h-12 w-12 text-destructive" />
          <h2 className="text-2xl font-bold text-destructive">Erro Crítico na Aplicação</h2>
          <p className="text-muted-foreground max-w-md">
            Ocorreu um erro inesperado que impediu o carregamento do aplicativo. Por favor, tente recarregar a página.
          </p>
          <Button onClick={() => window.location.reload()}>
            Recarregar Página
          </Button>
        </div>
      }
    >
      <SWRConfig
        value={{
          revalidateOnFocus: false,
          revalidateOnReconnect: true,
          shouldRetryOnError: true,
          errorRetryInterval: 5000,
          errorRetryCount: 3,
        }}
      >
        <FirebaseClientProvider>
          <AuthProvider>
            <FirebaseErrorListener />
            {children}
            <Toaster />
          </AuthProvider>
        </FirebaseClientProvider>
      </SWRConfig>
    </ErrorBoundary>
  );
}
