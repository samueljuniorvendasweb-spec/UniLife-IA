'use client';

import React, { Component, ReactNode } from 'react';
import { Button } from './ui/button';
import { ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    // Atualiza o estado para que a próxima renderização mostre a UI de fallback.
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Você também pode registrar o erro em um serviço de relatórios de erro
    console.error('ErrorBoundary pegou um erro:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // Você pode renderizar qualquer UI de fallback personalizada
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-destructive bg-destructive/10 p-8 text-center">
            <ShieldAlert className="h-10 w-10 text-destructive" />
            <h2 className="text-xl font-bold text-destructive">Algo deu errado</h2>
            <p className="text-sm text-muted-foreground">
                Ocorreu um erro nesta parte do aplicativo.
            </p>
            <Button
                variant="destructive"
                onClick={() => this.setState({ hasError: false, error: undefined })}
            >
                Tentar novamente
            </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
