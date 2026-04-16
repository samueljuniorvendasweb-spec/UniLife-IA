'use client';

import { useAuth, UserProfile } from '@/context/auth-provider';
import { useToast } from './use-toast';
import { serverTimestamp, Timestamp, increment } from 'firebase/firestore';
import { isToday } from 'date-fns';
import { ADMIN_MASTER_EMAIL } from '@/lib/constants';

/**
 * Motor de Gerenciamento de Planos, Limites e Gamificação (XP).
 */
export function usePlan() {
  const { user, firebaseUser, updateUserProfile, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const MASTER_UID = "Af9Sukv2w7Yv3XzL9p6qR4mB1";

  const isMaster = (user?.id === MASTER_UID) || 
                   (user?.email?.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase()) || 
                   (firebaseUser?.uid === MASTER_UID);
  
  const isAdmin = isMaster || user?.role === 'admin';
  const isPro = isMaster || user?.plan === 'pro';
  const isPaid = isPro || user?.plan === 'weekly';
  
  const hasFullAccess = isMaster || isPaid || isAdmin;
  const effectiveLoading = isMaster ? false : authLoading;

  const canPerformAnalysis = () => {
    if (!user) return false;
    if (isMaster) return true; 
    if (user.plan === 'free' || !user.plan) return false;

    const lastAnalysisDate = user.lastAnalysisAt instanceof Timestamp ? user.lastAnalysisAt.toDate() : null;
    const isSameDayAnalysis = lastAnalysisDate ? isToday(lastAnalysisDate) : false;
    if (!isSameDayAnalysis) return true;

    const currentDailyCount = user.dailyAnalysisCount || 0;
    const limit = user.plan === 'pro' ? 3 : 1;
    return currentDailyCount < limit;
  };
  
  const recordAnalysis = async () => {
      if (!user || isMaster) return;
      const lastAnalysisDate = user.lastAnalysisAt instanceof Timestamp ? user.lastAnalysisAt.toDate() : null;
      const isSameDayAnalysis = lastAnalysisDate ? isToday(lastAnalysisDate) : false;
      const newCount = isSameDayAnalysis ? (user.dailyAnalysisCount || 0) + 1 : 1;

      await updateUserProfile({ 
          lastAnalysisAt: serverTimestamp(),
          dailyAnalysisCount: newCount
      });
      await addXp(50); // XP bônus por sincronização
  }
  
  const canAddEntry = (diaryType: string) => {
    if (!user) return false;
    if (isMaster) return true; 
    const lastEntryTimestamp = user.lastEntryAt?.[diaryType];
    if (lastEntryTimestamp && lastEntryTimestamp instanceof Timestamp) {
        return !isToday(lastEntryTimestamp.toDate());
    }
    return true;
  }
  
  const recordEntry = async (diaryType: string) => {
      if (user && !isMaster) {
          const currentEntries = user.lastEntryAt || {};
          await updateUserProfile({ 
              lastEntryAt: { ...currentEntries, [diaryType]: serverTimestamp() }
          });
          
          // Lógica de XP proposta
          let xpToGain = 10; // Check-in/Entrada básica
          if (diaryType === 'health-scan') xpToGain = 20; // Meta de hábito
          
          await addXp(xpToGain);
      }
  }

  const addXp = async (amount: number) => {
      if (!user) return;
      const currentXp = user.xp || 0;
      const newXp = currentXp + amount;
      
      // Cálculo de Nível Simplificado
      let newLevel = "Iniciante";
      if (newXp > 1000) newLevel = "Equilíbrio Pleno";
      else if (newXp > 500) newLevel = "Avançado";
      else if (newXp > 200) newLevel = "Intermediário";

      await updateUserProfile({ xp: newXp, level: newLevel });
  }

  const handleCheckout = async (plan: 'weekly' | 'pro') => {
      if (isMaster) {
          toast({ title: 'Acesso Master', description: 'Você já possui acesso total vitalício.' });
          return;
      }
      try {
          toast({ title: 'Aguarde...', description: 'Gerando link seguro de pagamento.' });
          const response = await fetch('/api/mercadopago/checkout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ plan, userId: user?.id })
          });
          const { url } = await response.json();
          if (url) window.location.href = url;
      } catch (e) {
          toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível iniciar o pagamento.' });
      }
  };

  return {
    plan: isMaster ? 'Admin Master' : (user?.plan || 'free'),
    loading: effectiveLoading,
    canPerformAnalysis,
    recordAnalysis,
    canAddEntry,
    recordEntry,
    addXp,
    upgradeToWeekly: () => handleCheckout('weekly'),
    upgradeToPro: () => handleCheckout('pro'),
    isPro,
    isAdmin,
    hasFullAccess,
    isMaster
  };
}
