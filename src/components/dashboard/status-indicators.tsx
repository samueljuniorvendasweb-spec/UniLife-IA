
'use client';

import { useAuth } from '@/context/auth-provider';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { HeartPulse, Smile, Rocket, Coins, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { HolisticAnalysisOutput } from '@/lib/schemas';

/**
 * Componente de Bio-Monitoramento da barra superior.
 * Reflete o estado real baseado na existência de diários.
 */
export function StatusIndicators() {
  const { user, loading: authLoading } = useAuth();
  const db = useFirestore();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => { setIsMounted(true); }, []);

  const userId = user?.id;

  // Busca a última análise gerada
  const analysisQuery = useMemoFirebase(() => 
    (isMounted && !authLoading && userId) ? query(collection(db, 'users', userId, 'analyses'), orderBy('createdAt', 'desc'), limit(1)) : null, 
    [userId, db, authLoading, isMounted]
  );

  // Busca se existe pelo menos um diário para validar o sinal
  const diaryCheckQuery = useMemoFirebase(() => 
    (isMounted && !authLoading && userId) ? query(collection(db, 'users', userId, 'diaryEntries'), limit(1)) : null, 
    [userId, db, authLoading, isMounted]
  );

  const { data: analyses, isLoading: isLoadingAnalysis } = useCollection<HolisticAnalysisOutput>(analysisQuery);
  const { data: diaryEntries, isLoading: isLoadingDiaries } = useCollection(diaryCheckQuery);
  
  if ((isLoadingAnalysis || isLoadingDiaries) && isMounted) {
      return (
          <div className="flex flex-1 items-center justify-around opacity-50">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
      );
  }

  const hasDiaryData = diaryEntries && diaryEntries.length > 0;
  const hasAnalysis = analyses && analyses.length > 0;
  
  // Só mostramos dados se houver diários e uma análise correspondente
  const latest = (hasDiaryData && hasAnalysis) ? analyses[0] : null;

  const renderValue = (val: number | undefined) => {
      if (!hasDiaryData || val === undefined) return '--';
      return `${Math.round(val)}%`;
  };

  return (
    <div className="flex flex-1 items-center justify-between sm:justify-center px-0 gap-0 sm:gap-12 max-w-4xl mx-auto h-full overflow-hidden">
      <TooltipProvider delayDuration={300}>
        {/* Saúde */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center justify-center gap-0.5 transition-all hover:scale-105 shrink-0 min-w-[42px] sm:min-w-[80px] h-12">
              <div className="flex items-center justify-center h-4 sm:h-6">
                <HeartPulse 
                  className={cn("h-3.5 w-3.5 sm:h-5 sm:w-5", hasDiaryData && "animate-heartbeat")}
                  style={{ 
                    color: hasDiaryData ? 'hsl(var(--chart-1))' : 'hsl(var(--muted-foreground))', 
                    filter: hasDiaryData ? 'drop-shadow(0 0 8px hsl(var(--chart-1)/0.5))' : 'none' 
                  }} 
                />
              </div>
              <div className="flex flex-col items-center leading-none">
                <span className="text-[5px] sm:text-[9px] font-bold font-code tracking-tighter uppercase opacity-70 dark:text-white text-primary">Saúde</span>
                <span className="text-[8px] sm:text-[12px] font-bold font-code dark:text-white text-primary">
                    { renderValue(latest?.vitalityScore) }
                </span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent className="border-chart-1/20 bg-background/95 backdrop-blur-md">
            <p className="font-bold text-chart-1">Status de Saúde</p>
          </TooltipContent>
        </Tooltip>

        {/* Bem-estar */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center justify-center gap-0.5 transition-all hover:scale-105 shrink-0 min-w-[42px] sm:min-w-[80px] h-12">
              <div className="flex items-center justify-center h-4 sm:h-6">
                <Smile 
                  className={cn("h-3.5 w-3.5 sm:h-5 sm:w-5", hasDiaryData && "animate-pulse")}
                  style={{ 
                    color: hasDiaryData ? 'hsl(var(--chart-2))' : 'hsl(var(--muted-foreground))', 
                    filter: hasDiaryData ? 'drop-shadow(0 0 8px hsl(var(--chart-2)/0.5))' : 'none' 
                  }} 
                />
              </div>
              <div className="flex flex-col items-center leading-none">
                <span className="text-[5px] sm:text-[9px] font-bold font-code tracking-tighter uppercase opacity-70 dark:text-white text-primary">Energia</span>
                <span className="text-[8px] sm:text-[12px] font-bold font-code dark:text-white text-primary">
                    { renderValue(latest?.wellnessScore) }
                </span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent className="border-chart-2/20 bg-background/95 backdrop-blur-md">
            <p className="font-bold text-chart-2">Bem-estar Mental</p>
          </TooltipContent>
        </Tooltip>

        {/* Carreira */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center justify-center gap-0.5 transition-all hover:scale-105 shrink-0 min-w-[42px] sm:min-w-[80px] h-12">
              <div className="flex items-center justify-center h-4 sm:h-6">
                <Rocket 
                  className={cn("h-3.5 w-3.5 sm:h-5 sm:w-5", hasDiaryData && "animate-micro-float")}
                  style={{ 
                    color: hasDiaryData ? 'hsl(var(--chart-3))' : 'hsl(var(--muted-foreground))', 
                    filter: hasDiaryData ? 'drop-shadow(0 0 8px hsl(var(--chart-3)/0.5))' : 'none' 
                  }} 
                />
              </div>
              <div className="flex flex-col items-center leading-none">
                <span className="text-[5px] sm:text-[9px] font-bold font-code tracking-tighter uppercase opacity-70 dark:text-white text-primary">Foco</span>
                <span className="text-[8px] sm:text-[12px] font-bold font-code dark:text-white text-primary">
                    { renderValue(latest?.focusScore) }
                </span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent className="border-chart-3/20 bg-background/95 backdrop-blur-md">
            <p className="font-bold text-chart-3">Performance Profissional</p>
          </TooltipContent>
        </Tooltip>

        {/* Finanças */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center justify-center gap-0.5 transition-all hover:scale-105 shrink-0 min-w-[42px] sm:min-w-[80px] h-12">
              <div className="flex items-center justify-center h-4 sm:h-6">
                <Coins 
                  className={cn("h-3.5 w-3.5 sm:h-5 sm:w-5", hasDiaryData && "animate-micro-bounce")}
                  style={{ 
                    color: hasDiaryData ? 'hsl(var(--chart-4))' : 'hsl(var(--muted-foreground))', 
                    filter: hasDiaryData ? 'drop-shadow(0 0 8px hsl(var(--chart-4)/0.5))' : 'none' 
                  }} 
                />
              </div>
              <div className="flex flex-col items-center leading-none">
                <span className="text-[5px] sm:text-[9px] font-bold font-code tracking-tighter uppercase opacity-70 dark:text-white text-primary">Ativos</span>
                <span className="text-[8px] sm:text-[12px] font-bold font-code dark:text-white text-primary">
                    { renderValue(latest?.financialHealthScore) }
                </span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent className="border-chart-4/20 bg-background/95 backdrop-blur-md">
            <p className="font-bold text-chart-4">Fluxo de Caixa</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
