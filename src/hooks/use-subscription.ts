'use client';

import { useState, useEffect } from 'react';
import { UserProfile } from '@/context/auth-provider';

/**
 * Hook para calcular o status da assinatura em tempo real.
 * Evita erros de hidratação ao calcular datas apenas no lado do cliente.
 */
export function useSubscription(user: UserProfile | null) {
  const [status, setStatus] = useState({ isExpiringSoon: false, daysLeft: 0, expired: false });

  useEffect(() => {
    if (!user || user.role !== 'premium' || !user.expiresAt) {
      setStatus({ isExpiringSoon: false, daysLeft: 0, expired: false });
      return;
    }

    const now = Date.now();
    const expiresAt = user.expiresAt.toDate().getTime();
    const msIn24h = 24 * 60 * 60 * 1000;
    const diff = expiresAt - now;

    setStatus({
      isExpiringSoon: diff < msIn24h && diff > 0,
      daysLeft: Math.ceil(diff / (1000 * 60 * 60 * 24)),
      expired: diff <= 0
    });
  }, [user]);

  return status;
}
