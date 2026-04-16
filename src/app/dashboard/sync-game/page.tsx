'use client';

import { useAuth } from '@/context/auth-provider';
import { useAppConfig } from '@/hooks/use-app-config';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Briefcase,
  HeartPulse,
  Landmark,
  Smile,
  type LucideIcon,
  Loader2,
  Gamepad2,
  Zap,
} from 'lucide-react';
import { useFirestore, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { doc, setDoc, serverTimestamp, updateDoc, increment, writeBatch, query, collection, limit } from 'firebase/firestore';
import { useEffect, useState, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { GameArena } from '@/components/dashboard/sync-game/game-arena';
import type { GameData, DiaryEntry } from '@/lib/types';
import { AnimatePresence } from 'framer-motion';
import { usePlan } from '@/hooks/use-plan';
import { cn } from '@/lib/utils';
import { isToday } from 'date-fns';

type GameAreaKey = 'saude' | 'bem_estar' | 'carreira' | 'financas';

const gameAreas: {
  key: GameAreaKey;
  diaryType: string;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
}[] = [
  { key: 'saude', diaryType: 'health-scan', title: 'Saúde (O Ritmo)', description: 'Mantenha a vitalidade através do ritmo e decisões saudáveis.', icon: HeartPulse, color: 'bg-chart-1' },
  { key: 'bem_estar', diaryType: 'wellness-diary', title: 'Bem-estar (O Fluxo)', description: 'Puzzles e reflexões para equilibrar o humor sistêmico.', icon: Smile, color: 'bg-chart-2' },
  { key: 'carreira', diaryType: 'career-log', title: 'Carreira (O Foco)', description: 'Desafios de lógica e produtividade para impulsionar sua meta.', icon: Briefcase, color: 'bg-chart-3' },
  { key: 'financas', diaryType: 'finance-journal', title: 'Finanças (O Ativo)', description: 'Gestão de recursos e defesa contra juros e impulsos.', icon: Landmark, color: 'bg-chart-4' },
];

const StatusBar = ({ label, value, Icon, color }: { label: string; value: number; Icon: LucideIcon; color: string }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between text-sm">
      <div className="flex items-center gap-2 font-medium">
        <Icon className={cn(`h-4 w-4`, color.replace('bg-', 'text-'))} />
        <span className="dark:text-white text-primary">{label}</span>
      </div>
      <span className="font-semibold dark:text-white text-primary">{Math.round(value || 0)}%</span>
    </div>
    <Progress value={value || 0} indicatorClassName={color} />
  </div>
);

export default function SyncGamePage() {
  const { user, loading: authLoading } = useAuth();
  const { config: appConfig } = useAppConfig();
  const { hasFullAccess, isMaster, upgradeToWeekly, upgradeToPro, loading: planLoading } = usePlan();
  const db = useFirestore();
  const { toast } = useToast();
  
  const [gameState, setGameState] = useState<GameData | null>(null);
  const [activeGame, setActiveGame] = useState<{ topic: GameAreaKey; phase: number } | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const initializationInProgress = useRef(false);

  useEffect(() => { setIsMounted(true); }, []);

  const userId = user?.id;
  const canSeeHub = isMaster || hasFullAccess;

  const gameDataRef = useMemoFirebase(() => {
    if (!isMounted || !userId || !db || !canSeeHub) return null;
    return doc(db, 'users', userId, 'gameData', 'state');
  }, [userId, db, isMounted, canSeeHub]);

  const diaryQuery = useMemoFirebase(() => 
    (isMounted && !authLoading && userId) ? query(collection(db, 'users', userId, 'diaryEntries'), limit(100)) : null, 
    [userId, db, authLoading, isMounted]
  );

  const { data: rawGameData, isLoading: isDocLoading } = useDoc<GameData>(gameDataRef);
  const { data: diaryEntries } = useCollection<DiaryEntry>(diaryQuery);
  
  useEffect(() => {
    if (!canSeeHub || !isMounted || planLoading) return;

    if (rawGameData) {
      const now = Date.now();
      const lastUpdate = rawGameData.last_update?.seconds 
        ? rawGameData.last_update.toDate().getTime() 
        : Date.now();
      const hoursPassed = (now - lastUpdate) / (1000 * 60 * 60);
      
      const checkEntryToday = (type: string) => {
        return (diaryEntries || []).some(e => {
          const d = e.createdAt?.toDate ? e.createdAt.toDate() : new Date(e.createdAt);
          return isToday(d) && e.diaryType === type;
        });
      };

      // Protocolo Athena: Decaimento Progressivo
      const calculateDecay = (currentVal: number, diaryType: string) => {
        if (isMaster) return currentVal; 
        const hasEntry = checkEntryToday(diaryType);
        
        // Se preencheu o diário, o decaimento é mínimo.
        // Se não preencheu, cai 4.2% por hora (zera em ~24h).
        const hourlyRate = hasEntry ? 0.2 : 4.2;
        const decayAmount = hoursPassed * hourlyRate;
        return Math.max(0, (currentVal || 0) - decayAmount);
      };

      setGameState({
        ...rawGameData,
        saude: calculateDecay(rawGameData.saude, 'health-scan'),
        bem_estar: calculateDecay(rawGameData.bem_estar, 'wellness-diary'),
        carreira: calculateDecay(rawGameData.carreira, 'career-log'),
        financas: calculateDecay(rawGameData.financas, 'finance-journal'),
      });

    } else if (!isDocLoading && gameDataRef && !rawGameData && !initializationInProgress.current) {
        initializationInProgress.current = true;
        const initialState = {
            saude: 100, bem_estar: 100, carreira: 100, financas: 100,
            last_update: serverTimestamp(),
            saude_level: 1, bem_estar_level: 1, carreira_level: 1, financas_level: 1,
            completion_counts: { saude: 0, bem_estar: 0, carreira: 0, financas: 0 },
        };
        setGameState(initialState as any);
        setDoc(gameDataRef, initialState).finally(() => { initializationInProgress.current = false; });
    }
  }, [rawGameData, isDocLoading, gameDataRef, canSeeHub, isMaster, isMounted, planLoading, diaryEntries]);

  if (planLoading && !isMaster) {
    return <div className="flex h-screen items-center justify-center bg-background"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>;
  }

  if (!canSeeHub) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 text-center">
        <Card className="max-w-md w-full border-primary/20 shadow-2xl overflow-hidden bg-background/50 backdrop-blur-xl">
          <div className="bg-primary p-8 text-white">
            <Gamepad2 className="h-16 w-16 mx-auto mb-4" />
            <h3 className="font-headline text-2xl font-bold !text-white">Sincronia Vital</h3>
            <p className="text-sm opacity-90 mt-2 !text-white">Recurso exclusivo para assinantes UniLife.</p>
          </div>
          <CardContent className="p-8 space-y-6">
            <div className="space-y-4">
                <Button onClick={upgradeToWeekly} className="w-full h-12 text-lg font-bold bg-primary !text-white hover:bg-primary/90">Assinar Trial (R$ 4,90)</Button>
                <Button onClick={upgradeToPro} variant="outline" className="w-full h-12 text-lg font-bold border-primary text-primary hover:bg-primary/10">Assinar Plano Pro (R$ 14,90)</Button>
            </div>
            <p className="text-xs text-muted-foreground italic">Melhore o desempenho do seu assistente para obter diagnósticos mais profundos.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const assistantAvatar = user?.assistantGender === 'male' ? appConfig.assistantImageUrl : appConfig.assistantImageUrlFemale;
  const assistantName = user?.assistantName || 'Athena';
  
  const safeVal = (v: any) => (typeof v === 'number' && !isNaN(v)) ? v : 0;
  const syncLevel = gameState 
    ? (safeVal(gameState.saude) + safeVal(gameState.bem_estar) + safeVal(gameState.carreira) + safeVal(gameState.financas)) / 4 
    : 0;

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
       <AnimatePresence>
        {activeGame && (
          <GameArena 
            topic={activeGame.topic} 
            initialPhase={activeGame.phase} 
            onPhaseWin={async (t, l, p) => {
                if (gameDataRef) {
                    await updateDoc(gameDataRef, {
                        [`${t}_level`]: l,
                        [t]: Math.min(100, (gameState?.[t] || 0) + p),
                        last_update: serverTimestamp(),
                    });
                }
            }}
            onCycleComplete={async (t) => {
                if (gameDataRef && userId) {
                    const batch = writeBatch(db);
                    batch.set(gameDataRef, {
                        [t]: 100, 
                        [`${t}_level`]: 1, 
                        last_update: serverTimestamp(),
                        last_full_recharge: serverTimestamp(),
                        [`completion_counts.${t}`]: increment(1),
                    }, { merge: true });
                    
                    const badgeRef = doc(db, 'users', userId, 'user_badges', `${t}_mastery`);
                    batch.set(badgeRef, { earnedAt: serverTimestamp(), id: `${t}_mastery` });
                    
                    try {
                        await batch.commit();
                        toast({ title: 'Ciclo Dominado!', description: `Você restaurou 100% da sincronia em ${t.replace('_', ' ')}.` });
                    } catch (error: any) {
                        console.error("Erro ao salvar ciclo:", error);
                        toast({ variant: 'destructive', title: 'Falha de Sincronia', description: 'Não foi possível gravar sua conquista no servidor.' });
                    }
                }
            }}
            onLoss={async (t, p) => {
                if (gameDataRef) {
                    await updateDoc(gameDataRef, { [t]: Math.max(0, (gameState?.[t] || 0) + p), last_update: serverTimestamp() });
                }
            }}
            onQuit={() => setActiveGame(null)}
          />
        )}
      </AnimatePresence>
      
      <div className="text-center space-y-2">
        <h2 className="font-headline text-3xl font-bold tracking-tight text-primary">Hub de Sincronia</h2>
        <p className="mx-auto max-w-2xl text-muted-foreground">O estado do seu assistente reflete seu compromisso diário. Preencha seus diários para retardar o decaimento e jogue para restaurar o equilíbrio.</p>
      </div>

      <div className="space-y-8">
        <Card className="w-full border-primary/10 bg-background/50 backdrop-blur-xl">
          <CardHeader><CardTitle className="text-center font-headline text-xl text-primary flex items-center justify-center gap-2">
            <Zap className="h-5 w-5 text-primary animate-pulse" />
            Integridade de {assistantName}
          </CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center gap-6 p-6 md:flex-row md:gap-8">
            <div className="flex-shrink-0 flex flex-col items-center">
              <div className="relative">
                <div className="absolute -inset-2 rounded-full bg-primary/20 blur-lg animate-pulse" />
                <Avatar className="h-28 w-24 border-2 border-primary shadow-2xl relative z-10">
                    <AvatarImage src={assistantAvatar || undefined} className="object-cover" />
                    <AvatarFallback>{assistantName[0]}</AvatarFallback>
                </Avatar>
              </div>
              <p className="mt-4 font-headline text-lg font-bold text-primary">Sync Global: {Math.round(syncLevel || 0)}%</p>
            </div>
            <div className="w-full flex-grow space-y-6">
              <StatusBar label="Saúde" value={gameState?.saude ?? 0} Icon={HeartPulse} color="bg-chart-1" />
              <StatusBar label="Bem-estar" value={gameState?.bem_estar ?? 0} Icon={Smile} color="bg-chart-2" />
              <StatusBar label="Carreira" value={gameState?.carreira ?? 0} Icon={Briefcase} color="bg-chart-3" />
              <StatusBar label="Finanças" value={gameState?.financas ?? 0} Icon={Landmark} color="bg-chart-4" />
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {gameAreas.map((area) => (
            <Card key={area.key} className="flex flex-col border-white/5 hover:border-primary/30 transition-all h-full bg-card">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-2 mb-2">
                  <area.icon className={cn(`h-6 w-6`, area.color.replace('bg-', 'text-'))} />
                  <CardTitle className="text-lg dark:text-white text-primary">{area.title.split(' ')[0]}</CardTitle>
                </div>
                <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest dark:text-white text-primary">
                        <span>Integridade</span>
                        <span>{Math.round(gameState?.[area.key] || 0)}%</span>
                    </div>
                    <Progress value={gameState?.[area.key] || 0} className="h-1.5" indicatorClassName={area.color} />
                </div>
              </CardHeader>
              <CardContent className="flex-grow flex flex-col justify-between pt-0">
                <div className="min-h-[80px] mb-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {area.description}
                  </p>
                </div>
                <div className="flex items-center justify-between mt-auto">
                    <span className="text-[10px] font-bold uppercase dark:text-white text-primary">Fase Atual</span>
                    <div className="flex gap-1">
                        {[1, 2, 3, 4].map((step) => (
                            <div 
                                key={step} 
                                className={cn(
                                    "h-1 w-4 rounded-full",
                                    (gameState?.[`${area.key}_level`] || 1) >= step ? area.color : "bg-muted"
                                )} 
                            />
                        ))}
                    </div>
                </div>
              </CardContent>
              <div className="p-6 pt-0">
                <Button className={cn("w-full font-bold shadow-lg !text-white", area.color)} onClick={() => {
                  if ('vibrate' in navigator) navigator.vibrate(50);
                  const phase = (gameState as any)[`${area.key}_level`] || 1;
                  setActiveGame({ topic: area.key, phase });
                }} disabled={!gameState}>
                    <span className="!text-white font-bold uppercase tracking-wider">Sincronizar</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}