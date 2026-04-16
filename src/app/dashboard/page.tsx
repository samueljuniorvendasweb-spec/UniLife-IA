'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/auth-provider';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import {
  collection,
  query,
  addDoc,
  serverTimestamp,
  Timestamp,
  orderBy,
  limit,
  writeBatch,
  doc,
} from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { BodyHologram } from '@/components/dashboard/body-hologram';
import { ActionPlan } from '@/components/dashboard/action-plan';
import { PerformanceChart } from '@/components/dashboard/performance-chart';
import { LifeBalanceChart } from '@/components/dashboard/life-balance-chart';
import { InsightMetric, type InsightTopic } from '@/components/dashboard/insight-metric';
import { DailyStatusCard } from '@/components/dashboard/daily-status-card';
import { ReminderCard } from '@/components/dashboard/reminder-card';
import { runHolisticAnalysis } from '@/ai/flows/holistic-analysis-flow';
import type { HolisticAnalysisOutput } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import {
  Briefcase,
  Flame,
  HeartPulse,
  Landmark,
  Loader2,
  Sparkles,
  Smile,
  ShieldAlert,
  Lock,
  Zap,
  TrendingUp,
  Cloud,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format, isToday, isSameDay, startOfDay, subDays, differenceInCalendarDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { usePlan } from '@/hooks/use-plan';
import type { DiaryEntry, ActionTask } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAppConfig } from '@/hooks/use-app-config';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { dashboardDiagnoses as staticDiagnoses } from '@/lib/diagnoses';
import { motion, useScroll, useTransform } from 'framer-motion';
import { cn, serializeFirestoreData } from '@/lib/utils';
import Link from 'next/link';
import { Progress } from '@/components/ui/progress';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const db = useFirestore();
  const { canPerformAnalysis, recordAnalysis, isMaster, hasFullAccess } = usePlan();
  const { config: appConfig, loading: configLoading } = useAppConfig();
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPulsing, setIsPulsing] = useState(false);
  const [streak, setStreak] = useState(0);
  const [selectedInsight, setSelectedInsight] = useState<{topico: string, diagnostico: string, ajuda: string, evolucao: string} | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [greeting, setGreeting] = useState('Olá');
  
  const [performanceData, setPerformanceData] = useState<any[]>([]);
  const [analysisResult, setAnalysisResult] = useState<HolisticAnalysisOutput | null>(null);

  const { scrollY } = useScroll();
  const avatarScale = useTransform(scrollY, [0, 350], [1, 0.2]);
  const avatarOpacity = useTransform(scrollY, [0, 300, 350], [1, 1, 0]);
  const avatarY = useTransform(scrollY, [0, 350], [0, 400]);
  const avatarX = useTransform(scrollY, [0, 350], [0, 300]);

  useEffect(() => {
    setIsMounted(true);
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Bom dia");
    else if (hour < 18) setGreeting("Boa tarde");
    else setGreeting("Boa noite");
  }, []);

  const userId = user?.id;
  
  const diaryQuery = useMemoFirebase(() => 
    (isMounted && !authLoading && userId) ? query(collection(db, 'users', userId, 'diaryEntries'), orderBy('createdAt', 'desc'), limit(100)) : null, 
    [userId, db, authLoading, isMounted]
  );
  const tasksQuery = useMemoFirebase(() =>
    (isMounted && !authLoading && userId) ? query(collection(db, 'users', userId, 'actionTasks'), orderBy('createdAt', 'desc'), limit(50)) : null,
    [userId, db, authLoading, isMounted]
  );
  const analysisQuery = useMemoFirebase(() =>
    (isMounted && !authLoading && userId) ? query(collection(db, 'users', userId, 'analyses'), orderBy('createdAt', 'desc'), limit(20)) : null, 
    [userId, db, authLoading, isMounted]
  );
  const diagnosticsQuery = useMemoFirebase(() =>
    (isMounted && !authLoading && db) ? collection(db, 'dashboard') : null,
    [db, authLoading, isMounted]
  );
  const integrationsQuery = useMemoFirebase(() =>
    (isMounted && userId) ? collection(db, 'users', userId, 'integrations') : null,
    [db, userId, isMounted]
  );

  const { data: diaryEntriesData, isLoading: isLoadingDiaries } = useCollection<DiaryEntry>(diaryQuery);
  const { data: actionTasks } = useCollection<ActionTask>(tasksQuery);
  const { data: analyses, mutate: mutateAnalyses } = useCollection<HolisticAnalysisOutput>(analysisQuery);
  const { data: dbDiagnostics } = useCollection<{id: string, topico: string, diagnostico: string, ajuda: string, evolucao: string}>(diagnosticsQuery);
  const { data: integrations } = useCollection<{id: string, name: string, status: string, connected: boolean}>(integrationsQuery);

  const diaryEntries = diaryEntriesData || [];
  const hasDiaryData = diaryEntries.length > 0;
  
  useEffect(() => {
    if (!isMounted) return;

    if (!hasDiaryData && !isLoadingDiaries) {
      setPerformanceData([]);
      setAnalysisResult(null);
      setStreak(0);
      return;
    }

    if (!analyses) return;

    const today = startOfDay(new Date());
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(today, 6 - i));

    const data = last7Days.map(day => {
      const dayAnalyses = analyses.filter(a => {
        const aDate = (a.createdAt instanceof Timestamp) ? a.createdAt.toDate() : new Date(a.createdAt?.seconds ? a.createdAt.seconds * 1000 : a.createdAt);
        return isSameDay(startOfDay(aDate), day);
      });

      const label = format(day, 'dd/MM');

      if (dayAnalyses.length > 0) {
        const latest = dayAnalyses.sort((a, b) => {
            const tA = (a.createdAt as any)?.seconds || Date.now() / 1000;
            const tB = (b.createdAt as any)?.seconds || Date.now() / 1000;
            return tB - tA;
        })[0];
        
        return {
          date: label,
          vitality: Number(latest.vitalityScore) || 0,
          focus: Number(latest.focusScore) || 0,
          wellness: Number(latest.wellnessScore) || 0,
          financialHealth: Number(latest.financialHealthScore) || 0,
          used: true
        };
      } else {
        return { date: label, vitality: 0, focus: 0, wellness: 0, financialHealth: 0, used: false };
      }
    });

    setPerformanceData([{ date: 'Início', vitality: 0, focus: 0, wellness: 0, financialHealth: 0 }, ...data]);

    if (analyses.length > 0) {
      setAnalysisResult(analyses[0]);
    }
  }, [analyses, isMounted, hasDiaryData, isLoadingDiaries]);

  const allDiagnoses = useMemo(() => {
      return [...(dbDiagnostics || []), ...staticDiagnoses];
  }, [dbDiagnostics]);

  const handleInsightClick = (topic: InsightTopic) => {
    if (!hasDiaryData) return;
    
    const dynamicAnalysis = analysisResult?.pillarAnalysis?.[topic];
    
    if (dynamicAnalysis) {
        setSelectedInsight({
            topico: topic,
            diagnostico: dynamicAnalysis.status,
            ajuda: dynamicAnalysis.plan,
            evolucao: dynamicAnalysis.meta
        });
    } else {
        const insightData = allDiagnoses.find(d => d.topico === topic);
        setSelectedInsight(insightData || null);
    }
  };

  const analyzedIntegrations = useMemo(() => {
    if (!integrations) return [];
    return integrations.map(app => {
      let analysis: 'good' | 'warning' | 'bad' = 'good';
      let label = 'ESTÁVEL';
      let message = 'Sinal capturado pelo Shadow Driver.';

      if (app.name.toLowerCase().includes('ifood')) {
        analysis = 'warning';
        label = 'CONSUMO ALTO';
        message = 'O Shadow Driver identificou pedidos frequentes de fast-food.';
      } else if (app.name.toLowerCase().includes('nubank')) {
        analysis = 'bad';
        label = 'ALTA DE GASTOS';
        message = 'Navegação fantasma identificou gastos acima do planejado.';
      } else if (app.name.toLowerCase().includes('instagram')) {
        analysis = 'bad';
        label = 'EXCESSIVO';
        message = 'Tempo de tela detectado pelo Nexus Shadow excedeu 4h.';
      } else if (app.name.toLowerCase().includes('strava')) {
        analysis = 'good';
        label = 'OTIMIZADO';
        message = 'Consistência de treinos nota 10 sincronizada.';
      }

      return {
        name: app.name,
        status: app.status as any,
        analysis,
        metricLabel: label,
        message
      };
    });
  }, [integrations]);
  
  useEffect(() => {
    if (!isMounted || !hasDiaryData) {
      setStreak(0);
      return;
    }

    const entryDates = diaryEntries
      .map((e) => (e.createdAt instanceof Timestamp ? e.createdAt.toDate() : e.createdAt?.seconds ? new Date(e.createdAt.seconds * 1000) : null))
      .filter((d): d is Date => d !== null)
      .map((d) => startOfDay(d));

    if (entryDates.length === 0) { setStreak(0); return; }

    const uniqueDates = [...new Set(entryDates.map((d) => d.getTime()))]
      .sort((a, b) => b - a)
      .map((t) => new Date(t));

    if (uniqueDates.length === 0 || !isToday(uniqueDates[0])) { setStreak(0); return; }

    let calculatedStreak = 1;
    for (let i = 1; i < uniqueDates.length; i++) {
      const diff = Math.abs(differenceInCalendarDays(uniqueDates[i - 1], uniqueDates[i]));
      if (diff === 1) calculatedStreak++;
      else break;
    }
    setStreak(calculatedStreak);
  }, [diaryEntries, isMounted, hasDiaryData]);

  const handleAnalysis = useCallback(async () => {
    if (!user || !db) return;
    
    if (!hasFullAccess) {
        toast({
            title: 'Sincronia Indisponível',
            description: 'A Sincronização Profunda com Nexus Shadow é exclusiva para planos pagos.',
            action: <Button asChild size="sm" variant="outline" className="border-primary text-primary"><Link href="/dashboard/settings">Upgrade</Link></Button>
        });
        return;
    }

    if (!canPerformAnalysis()) {
        toast({ variant: 'destructive', title: 'Cota Excedida', description: `Sua cota diária de sincronização foi atingida.` });
        return;
    }
    
    if (diaryEntries.length === 0) {
       toast({ variant: 'destructive', title: 'Dados Insuficientes', description: 'Adicione pelo menos uma entrada no diário para correlacionar.' });
      return;
    }
    setIsAnalyzing(true);
    setIsPulsing(true);

    try {
      const rawAnalysisInput = serializeFirestoreData({
        healthEntries: diaryEntries.filter((e) => e.diaryType === 'health-scan'),
        wellnessEntries: diaryEntries.filter((e) => e.diaryType === 'wellness-diary'),
        financeEntries: diaryEntries.filter((e) => e.diaryType === 'finance-journal'),
        careerEntries: diaryEntries.filter((e) => e.diaryType === 'career-log'),
        userProfile: {
            name: user.name, age: user.age, gender: user.gender, weight: user.weight, height: user.height
        },
        customDiagnostics: dbDiagnostics?.map(d => ({
            topico: d.topico, diagnostico: d.diagnostico, ajuda: d.ajuda, evolucao: d.evolucao
        })),
        previousAnalysis: analyses && analyses.length > 0 ? analyses[0] : null,
        // Injeção Crítica: Sinais do Nexus Shadow (Shadow Driver)
        externalSignals: analyzedIntegrations.map(sig => ({
            platform: sig.name,
            summary: sig.message
        }))
      });
      
      const result = await runHolisticAnalysis(rawAnalysisInput);

      const batch = writeBatch(db);
      
      const analysisRef = doc(collection(db, 'users', user.id, 'analyses'));
      batch.set(analysisRef, { ...result, userId: user.id, createdAt: serverTimestamp() });

      if (result.actionPlan && result.actionPlan.length > 0) {
          result.actionPlan.forEach(taskText => {
              const taskRef = doc(collection(db, 'users', user.id, 'actionTasks'));
              batch.set(taskRef, {
                  userId: user.id,
                  text: taskText,
                  completed: false,
                  createdAt: serverTimestamp()
              });
          });
      }

      await batch.commit();
      await recordAnalysis();
      mutateAnalyses();

      toast({ title: 'Sincronia Completa', description: 'O Nexus Shadow correlacionou seus dados externos com sucesso.' });
    } catch (error) {
      console.error('Erro na análise:', error);
      toast({ variant: 'destructive', title: 'Falha no Sinal', description: 'O Shadow Driver encontrou uma interferência ao navegar.' });
    } finally {
      setIsAnalyzing(false);
      setIsPulsing(false);
    }
  }, [diaryEntries, user, db, toast, canPerformAnalysis, recordAnalysis, dbDiagnostics, mutateAnalyses, hasFullAccess, analyses, analyzedIntegrations]);
  
  const symptoms = useMemo((): any[] => {
    if (!hasDiaryData) return [];
    const activeSymptoms: any[] = [];
    const healthEntries = diaryEntries.filter(e => e.diaryType === 'health-scan');

    for (const entry of healthEntries) {
        const severity = Number(entry.data.symptomSeverity) || 1;
        const location = entry.data.symptomLocation;
        const side = entry.data.symptomSide || 'center';
        if (!location) continue;

        let finalLocation = location;
        if (['arm', 'hand', 'leg', 'foot'].includes(location)) {
            if (side === 'left') finalLocation = `left_${location}`;
            else if (side === 'right') finalLocation = `right_${location}`;
            else finalLocation = `${location}s`;
        }

        const existing = activeSymptoms.find(s => s.location === finalLocation);
        if (existing) {
            if (severity > existing.severity) {
                existing.severity = severity;
                existing.description = entry.data.symptoms || `Sintoma em ${finalLocation}`;
            }
        } else {
            activeSymptoms.push({ id: `${entry.id}-${finalLocation}`, location: finalLocation, description: entry.data.symptoms || `Sintoma em ${finalLocation}`, severity });
        }
    }
    return activeSymptoms;
  }, [diaryEntries, hasDiaryData]);

  const lifeBalanceData = useMemo(() => {
    return [
      { pillar: 'Saúde', entries: diaryEntries.filter(e => e.diaryType === 'health-scan').length },
      { pillar: 'Bem-estar', entries: diaryEntries.filter(e => e.diaryType === 'wellness-diary').length },
      { pillar: 'Finanças', entries: diaryEntries.filter(e => e.diaryType === 'finance-journal').length },
      { pillar: 'Carreira Profissional', entries: diaryEntries.filter(e => e.diaryType === 'career-log').length },
    ].filter(item => item.entries > 0);
  }, [diaryEntries]);
  
  const assistantName = user?.assistantName || 'Athena';
  const assistantAvatarUrl = user?.assistantGender === 'male' ? appConfig.assistantImageUrl : appConfig.assistantImageUrlFemale;
  const hologramImageUrl = user?.gender === 'female' ? appConfig.hologramImageUrlFemale : appConfig.hologramImageUrlMale;

  if (!isMounted) return null;

  const effectiveAnalysis = hasDiaryData ? analysisResult : null;
  const isDataLoading = hasDiaryData && !analysisResult && !isLoadingDiaries;

  return (
    <div className="flex-1 space-y-4 p-4 sm:p-8 pt-6 overflow-x-hidden">
      <div className="flex flex-col items-center justify-center space-y-2 text-center mb-4 sm:mb-8 relative min-h-[280px] sm:min-h-[450px]">
        <motion.div style={{ scale: avatarScale, opacity: avatarOpacity, y: avatarY, x: avatarX }} className="relative z-30 cursor-pointer group" onClick={() => window.dispatchEvent(new CustomEvent('open-uni-chat'))}>
            {configLoading ? <Skeleton className="h-28 w-28 sm:h-64 sm:w-64 rounded-full" /> : (
              <div className="relative flex flex-col items-center">
                <Avatar className="h-28 w-28 sm:h-64 sm:w-64 ring-4 ring-primary/20 shadow-[0_0_30px_hsl(var(--primary)/0.2)]">
                    <AvatarImage src={assistantAvatarUrl || undefined} className="object-cover" />
                    <AvatarFallback className="bg-transparent text-3xl sm:text-8xl">{assistantName?.charAt(0)}</AvatarFallback>
                </Avatar>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 sm:mt-10 bg-background/80 backdrop-blur-md px-3 sm:px-6 py-1 rounded-full border border-primary/20 shadow-lg z-20">
                  <p className="font-headline text-xs sm:text-xl font-bold text-primary tracking-tight">{assistantName}</p>
                </motion.div>
              </div>
            )}
        </motion.div>
        <motion.div style={{ opacity: avatarOpacity }}>
          <h2 className="mt-2 sm:mt-8 text-lg sm:text-4xl font-bold tracking-tight font-headline text-center">{greeting}, {user?.name ? user.name.split(' ')[0] : 'Usuário'}!</h2>
        </motion.div>
      </div>

       <div className="flex flex-col items-center text-center mb-4 sm:mb-12 px-4 max-w-2xl mx-auto space-y-3 sm:space-y-4">
            {!hasDiaryData ? (
                <p className="text-muted-foreground text-[10px] sm:text-lg leading-relaxed italic text-center">
                  "Seus diários estão vazios. Ative a Simbiose com apps externos para que eu possa sincronizar seu estado biossocial."
                </p>
            ) : !effectiveAnalysis ? <div className="flex flex-col items-center gap-2"><Loader2 className="h-4 w-4 animate-spin text-primary" /><p className="text-[10px] uppercase opacity-50 font-bold tracking-widest">Navegação Agêntica em Curso...</p></div> : (
                <>
                    <p className="text-muted-foreground text-[10px] sm:text-lg leading-relaxed italic text-center">
                      "{effectiveAnalysis?.diagnosis || 'O Nexus Shadow está analisando suas interações externas.'}"
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 w-full justify-center items-center">
                        {effectiveAnalysis.evolutionMessage && (
                            <div className="flex items-center gap-2 p-2 rounded-xl bg-chart-1/10 border border-chart-1/30 w-full sm:w-auto justify-center">
                                <TrendingUp className="h-4 w-4 text-chart-1 shrink-0" />
                                <p className="text-[9px] sm:text-xs font-bold text-chart-1 uppercase tracking-tighter">{effectiveAnalysis.evolutionMessage}</p>
                            </div>
                        )}
                        {effectiveAnalysis.causeConnection && (
                            <div className="flex items-center gap-2 p-2 rounded-xl bg-primary/10 border border-primary/30 w-full sm:w-auto justify-center">
                                <Zap className="h-4 w-4 text-primary shrink-0" />
                                <p className="text-[9px] sm:text-xs font-bold text-primary uppercase tracking-tighter">{effectiveAnalysis.causeConnection}</p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
        
        <div className="grid grid-cols-[65px_1fr_65px] sm:grid-cols-[1fr_1.5fr_1fr] gap-1 sm:gap-8 items-center px-1 sm:px-4 max-w-full overflow-hidden">
            <div className="flex flex-col justify-center items-center gap-y-6 sm:gap-y-16">
                <InsightMetric topic="saude" title="Saúde" Icon={HeartPulse} score={effectiveAnalysis?.vitalityScore ?? 0} loading={isDataLoading} colorVar="chart-1" onClick={() => handleInsightClick('saude')} diagnosis={allDiagnoses.find(d => d.topico === 'saude')?.diagnostico} history={performanceData.map(d => ({ value: d.vitality }))} />
                <InsightMetric topic="bem_estar" title="Bem-estar" Icon={Smile} score={effectiveAnalysis?.wellnessScore ?? 0} loading={isDataLoading} colorVar="chart-2" onClick={() => handleInsightClick('bem_estar')} diagnosis={allDiagnoses.find(d => d.topico === 'bem_estar')?.diagnostico} history={performanceData.map(d => ({ value: d.wellness }))} />
            </div>
            <div className="flex flex-col items-center py-1 sm:py-8">
                 <div className="relative w-full aspect-square max-w-[180px] sm:max-w-none">
                    <BodyHologram isLoading={configLoading} imageUrl={hologramImageUrl || undefined} vitality={effectiveAnalysis?.vitalityScore ?? 50} symptoms={symptoms} isPulsing={isPulsing} gender={user?.gender} />
                </div>
                <div className="mt-4 sm:mt-24 w-full flex justify-center">
                    <Button onClick={handleAnalysis} disabled={isAnalyzing || !hasDiaryData} size="sm" className={cn("h-8 sm:h-14 px-3 sm:px-8 text-[9px] sm:text-lg animate-neon-pulse font-headline !text-white mx-auto")}>
                        {isAnalyzing ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Sparkles className="mr-1 h-3 w-3 sm:h-6 sm:w-6" />} SINCRONIZAR
                    </Button>
                </div>
            </div>
            <div className="flex flex-col justify-center items-center gap-y-6 sm:gap-y-16">
                <InsightMetric topic="carreira" title="Carreira" Icon={Briefcase} score={effectiveAnalysis?.focusScore ?? 0} loading={isDataLoading} colorVar="chart-3" onClick={() => handleInsightClick('carreira')} diagnosis={allDiagnoses.find(d => d.topico === 'carreira')?.diagnostico} history={performanceData.map(d => ({ value: d.focus }))} />
                <InsightMetric topic="financas" title="Finanças" Icon={Landmark} score={effectiveAnalysis?.financialHealthScore ?? 0} loading={isDataLoading} colorVar="chart-4" onClick={() => handleInsightClick('financas')} diagnosis={allDiagnoses.find(d => d.topico === 'financas')?.diagnostico} history={performanceData.map(d => ({ value: d.financialHealth }))} />
            </div>
        </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 mt-6 sm:mt-12 px-2 sm:px-4 max-w-full overflow-hidden">
          <DailyStatusCard entries={diaryEntries} />
          <ReminderCard />
          <ActionPlan tasks={actionTasks || []} userId={userId || ''} />
          <PerformanceChart data={performanceData} />
          <LifeBalanceChart data={lifeBalanceData} integrations={analyzedIntegrations} />
      </div>

      <Dialog open={!!selectedInsight} onOpenChange={(isOpen) => !isOpen && setSelectedInsight(null)}>
        <DialogContent className="sm:max-w-lg border-primary/20 bg-background/95 backdrop-blur-xl max-w-[95vw] rounded-xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="capitalize font-headline text-lg sm:text-3xl text-primary text-center sm:text-left">{selectedInsight?.topico.replace('_', ' ')}</DialogTitle>
            <DialogDescription className="text-[10px] sm:text-lg text-center sm:text-left">Análise cruzada via Shadow Driver.</DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="diagnostico" className="w-full mt-2 sm:mt-4">
            <TabsList className="grid w-full grid-cols-3 h-8 sm:h-12 bg-muted/50">
              <TabsTrigger value="diagnostico" className="text-[10px] sm:text-base">Status</TabsTrigger>
              <TabsTrigger value="plano" className="text-[10px] sm:text-base">Plano</TabsTrigger>
              <TabsTrigger value="evolucao" className="text-[10px] sm:text-base">Meta</TabsTrigger>
            </TabsList>
            <TabsContent value="diagnostico" className="mt-3 sm:mt-6 text-[10px] sm:text-base text-muted-foreground min-h-[80px] text-center sm:text-left font-medium leading-relaxed italic"><p>"{selectedInsight?.diagnostico}"</p></TabsContent>
            <TabsContent value="plano" className="mt-3 sm:mt-6 text-[10px] sm:text-base text-muted-foreground min-h-[80px] text-center sm:text-left font-medium leading-relaxed italic"><p>"{selectedInsight?.ajuda}"</p></TabsContent>
            <TabsContent value="evolucao" className="mt-3 sm:mt-6 text-[10px] sm:text-base text-muted-foreground min-h-[80px] text-center sm:text-left font-medium leading-relaxed italic"><p>"{selectedInsight?.evolucao}"</p></TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
