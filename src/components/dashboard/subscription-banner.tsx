'use client';

import { useAuth } from '@/context/auth-provider';
import { useSubscription } from '@/hooks/use-subscription';
import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';

export function SubscriptionBanner() {
  const { user } = useAuth();
  const { isExpiringSoon } = useSubscription(user);

  // Admin Master nunca vê o banner de expiração
  if (!isExpiringSoon || user?.role === 'admin') return null;

  return (
    <div className="bg-amber-600 text-white px-4 py-2 text-center text-sm font-medium animate-pulse flex items-center justify-center gap-2 z-40 border-b border-amber-500/50 shadow-sm">
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>Sua assinatura vence em menos de 24h! Garanta a continuidade do seu progresso.</span>
      <Link 
        href="/dashboard/settings"
        className="ml-2 underline font-bold hover:text-amber-200 transition-colors whitespace-nowrap"
      >
        Renovar Agora
      </Link>
    </div>
  );
}
