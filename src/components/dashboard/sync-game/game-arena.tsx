'use client';

import { useState, lazy, Suspense, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Star, Trophy, RefreshCw, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

type GameArenaProps = {
  topic: 'saude' | 'bem_estar' | 'carreira' | 'financas';
  initialPhase: number;
  onPhaseWin: (topic: 'saude' | 'bem_estar' | 'carreira' | 'financas', newLevel: number, points: number) => Promise<void>;
  onCycleComplete: (topic: 'saude' | 'bem_estar' | 'carreira' | 'financas') => Promise<void>;
  onLoss: (topic: 'saude' | 'bem_estar' | 'carreira' | 'financas', points: number) => Promise<void>;
  onQuit: () => void;
};

// Mapa de mecanismos para fases
const mechanismImports = {
  1: () => import('./mechanisms/choice-mechanism'),
  2: () => import('./mechanisms/jumping-mechanism'),
  3: () => import('./mechanisms/target-mechanism'),
  4: () => import('./mechanisms/maze-mechanism'),
};

const phaseComponents = {
  1: lazy(mechanismImports[1]),
  2: lazy(mechanismImports[2]),
  3: lazy(mechanismImports[3]),
  4: lazy(mechanismImports[4]),
};

const preloadPhase = (phase: number) => {
    if (mechanismImports[phase as keyof typeof mechanismImports]) {
        mechanismImports[phase as keyof typeof mechanismImports]();
    }
};

export function GameArena({ topic, initialPhase, onPhaseWin, onCycleComplete, onLoss, onQuit }: GameArenaProps) {
    const [phase, setPhase] = useState(initialPhase);
    const [status, setStatus] = useState<'playing' | 'phase_won' | 'cycle_won' | 'lost'>('playing');

    useEffect(() => {
        preloadPhase(initialPhase);
    }, [initialPhase]);

    const handleGameResult = async (pointsGained: number) => {
        if (pointsGained > 0) {
            if (phase < 4) {
                await onPhaseWin(topic, phase + 1, pointsGained);
                preloadPhase(phase + 1);
                setStatus('phase_won');
            } else {
                await onCycleComplete(topic);
                setStatus('cycle_won');
            }
        } else {
            await onLoss(topic, pointsGained);
            setStatus('lost');
        }
    };

    const handleNextPhase = () => {
        setPhase(p => p + 1);
        setStatus('playing');
    };

    const handleRetry = () => setStatus('playing');
    
    const renderGamePhase = () => {
        const gameProps = { topic, onGameEnd: handleGameResult, onQuit: onQuit };
        const Component = phaseComponents[phase as keyof typeof phaseComponents] || phaseComponents[1];

        return (
            <Suspense fallback={<div className="flex flex-col items-center gap-4"><Loader2 className="h-12 w-12 text-primary animate-spin" /><p className="text-primary font-code">Sincronizando Fase {phase}...</p></div>}>
                <Component {...gameProps} />
            </Suspense>
        );
    };

    return (
        <motion.div
            key="game-arena"
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              "fixed inset-0 z-[100] bg-background flex items-center justify-center overflow-hidden dark",
              "transition-colors duration-500"
            )}
        >
            <Button variant="ghost" size="icon" onClick={onQuit} className="absolute top-4 right-4 z-[110] text-white/50 hover:text-white">
                <X className="h-6 w-6" />
            </Button>

            <div className="game-arena-background w-full h-full flex flex-col items-center justify-center relative overflow-hidden px-4">
                <AnimatePresence mode="wait">
                    {status === 'playing' && (
                        <motion.div key="playing" className="w-full h-full flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            {renderGamePhase()}
                        </motion.div>
                    )}

                    {status === 'phase_won' && (
                        <motion.div key="phase_won" className="absolute inset-0 z-[120] flex flex-col items-center justify-center bg-black/80 backdrop-blur-md text-white text-center p-6" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                            <div className="flex gap-2 mb-4">
                                <Star className="h-10 w-10 sm:h-12 sm:w-12 text-yellow-400 fill-yellow-400 animate-bounce" />
                                <Star className="h-14 w-14 sm:h-16 sm:w-16 text-yellow-400 fill-yellow-400 animate-bounce [animation-delay:0.1s]" />
                                <Star className="h-10 w-10 sm:h-12 sm:w-12 text-yellow-400 fill-yellow-400 animate-bounce [animation-delay:0.2s]" />
                            </div>
                            <h2 className="text-3xl sm:text-5xl font-bold font-headline mb-2 text-primary uppercase">Fase {phase} OK!</h2>
                            <p className="text-sm sm:text-xl text-muted-foreground mb-8">Processamento concluído com sucesso.</p>
                            <Button size="lg" className="h-12 sm:h-14 px-10 sm:px-12 text-lg sm:text-xl font-headline" onClick={handleNextPhase}>
                                AVANÇAR
                            </Button>
                        </motion.div>
                    )}

                    {status === 'cycle_won' && (
                        <motion.div key="cycle_won" className="absolute inset-0 z-[120] flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl text-white text-center p-6" initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }}>
                            <Trophy className="h-32 w-32 sm:h-40 sm:w-40 text-amber-400 mb-6 drop-shadow-[0_0_30px_rgba(251,191,36,0.5)] animate-pulse" />
                            <h2 className="text-3xl sm:text-5xl font-bold font-headline mb-4 text-amber-400 uppercase">Maestria Total</h2>
                            <p className="text-lg sm:text-2xl text-muted-foreground mb-8 max-w-lg">Você restaurou 100% da integridade em {topic.replace('_', ' ')}.</p>
                            <Button size="lg" variant="secondary" className="h-12 sm:h-14 px-10 sm:px-12 text-lg sm:text-xl font-headline" onClick={onQuit}>
                                VOLTAR AO HUB
                            </Button>
                        </motion.div>
                    )}

                    {status === 'lost' && (
                        <motion.div key="lost" className="absolute inset-0 z-[120] flex flex-col items-center justify-center bg-destructive/20 backdrop-blur-md text-white text-center p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                            <h2 className="font-headline font-bold text-destructive drop-shadow-[0_0_15px_rgba(220,38,38,0.5)] mb-4 text-center break-words w-full" style={{ fontSize: 'clamp(1.5rem, 10vw, 4rem)', lineHeight: '1.1' }}>
                                DESCONECTADO
                            </h2>
                            <p className="text-sm sm:text-xl text-muted-foreground mb-10 max-w-sm mx-auto">Falha crítica na sincronização vital.</p>
                            <div className="grid grid-cols-2 gap-3 w-full max-w-sm mx-auto">
                                <Button size="lg" variant="outline" className="h-14 sm:h-16 text-xs sm:text-base border-white/20 uppercase font-bold" onClick={handleRetry}>
                                    <RefreshCw className="mr-2 h-4 w-4 shrink-0" /> REFAZER
                                </Button>
                                <Button size="lg" variant="ghost" className="h-14 sm:h-16 text-xs sm:text-base uppercase font-bold" onClick={onQuit}>
                                    ABORTAR
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}