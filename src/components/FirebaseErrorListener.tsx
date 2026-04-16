'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/auth-provider';

/**
 * Ouvinte de Erros de Segurança.
 * Centraliza o diagnóstico de bloqueios do Firestore para o Administrador Master.
 */
export function FirebaseErrorListener() {
  const { toast } = useToast();
  const auth = useAuth(); 

  useEffect(() => {
    if (!auth || !auth.user) return;

    const handleError = (error: FirestorePermissionError) => {
      const user = auth.user;
      const MASTER_UID = "Af9Sukv2w7Yv3XzL9p6qR4mB1";
      const MASTER_EMAIL = "samueljunior.vendasweb@gmail.com";
      
      const isMaster = user?.id === MASTER_UID || 
                       user?.email?.toLowerCase() === MASTER_EMAIL.toLowerCase() ||
                       (auth as any).isAdmin;
      
      const path = error?.request?.path || 'unknown path';
      const method = error?.request?.method || 'unknown method';

      console.warn(`[Firebase Security] Bloqueio Detectado:`, { path, method, isMaster });

      if (isMaster) {
          toast({
            variant: 'destructive',
            title: 'Diagnóstico Master',
            description: `Bloqueio de ${method.toUpperCase()} em ${path.split('/').pop()}. Verifique as regras de segurança ou se o token Master foi sincronizado corretamente no login.`,
          });
      } else {
          toast({
            variant: 'destructive',
            title: 'Acesso Restrito',
            description: 'Seu protocolo de acesso não permite esta operação no momento.',
          });
      }
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, [toast, auth]);

  return null;
}
