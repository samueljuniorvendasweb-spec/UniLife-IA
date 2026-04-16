'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Bug, ShieldCheck, Loader2, Key, Lock, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/auth-provider';
import { useAppConfig } from '@/hooks/use-app-config';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';

type MazeMechanismProps = {
  topic: 'saude' | 'bem_estar' | 'carreira' | 'financas';
  onGameEnd: (points: number) => void;
  onQuit: () => void;
};

const GRID_SIZE = 10;
const CELL_SIZE_PX = 20; // Redução estratégica para 200px de largura total (Esquadro Máximo)
const GAME_TIME = 60;

const mazeLayout = [
  [0, 1, 0, 0, 0, 0, 1, 0, 0, 0],
  [0, 1, 0, 1, 1, 0, 1, 0, 1, 0],
  [0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
  [0, 1, 1, 1, 0, 1, 1, 1, 1, 0],
  [0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
  [1, 1, 1, 1, 0, 1, 0, 1, 0, 1],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
  [0, 1, 1, 1, 1, 0, 1, 0, 1, 0],
  [0, 0, 0, 0, 1, 0, 1, 0, 0, 0],
];

export default function MazeMechanism({ topic, onGameEnd }: MazeMechanismProps) {
  const [playerPos, setPlayerPos] = useState({ x: 0, y: 0 });
  const [monsterPos, setMonsterPos] = useState({ x: 4, y: 4 });
  const [gameStatus, setGameStatus] = useState<'loading'|'playing' | 'won' | 'lost'>('loading');
  const [timeLeft, setTimeLeft] = useState(GAME_TIME);
  const [hasKey, setHasKey] = useState(false);
  const [keyPos] = useState({x: 9, y: 0});

  const { user } = useAuth();
  const { config: appConfig } = useAppConfig();
  const assistantAvatar = user?.assistantGender === 'male' ? appConfig.assistantImageUrl : appConfig.assistantImageUrlFemale;

  useEffect(() => {
    const timer = setTimeout(() => setGameStatus('playing'), 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleMove = useCallback((dir: 'up' | 'down' | 'left' | 'right') => {
    if (gameStatus !== 'playing') return;
    setPlayerPos(p => {
      let next = { ...p };
      if (dir === 'up') next.y--;
      if (dir === 'down') next.y++;
      if (dir === 'left') next.x--;
      if (dir === 'right') next.x++;
      if (next.x < 0 || next.x >= GRID_SIZE || next.y < 0 || next.y >= GRID_SIZE || mazeLayout[next.y][next.x] === 1) return p;
      if (next.x === keyPos.x && next.y === keyPos.y) setHasKey(true);
      return next;
    });
  }, [gameStatus, keyPos]);

  useEffect(() => {
    if (gameStatus !== 'playing') return;
    const monsterMove = setInterval(() => {
      setMonsterPos(m => {
        const dx = playerPos.x - m.x;
        const dy = playerPos.y - m.y;
        let next = { ...m };
        if (Math.abs(dx) > Math.abs(dy)) next.x += Math.sign(dx);
        else next.y += Math.sign(dy);
        if (mazeLayout[next.y]?.[next.x] === 1 || next.x < 0 || next.x >= GRID_SIZE || next.y < 0 || next.y >= GRID_SIZE) return m;
        return next;
      });
    }, 1000);
    const clock = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => { clearInterval(monsterMove); clearInterval(clock); };
  }, [gameStatus, playerPos]);

  useEffect(() => {
    if (gameStatus !== 'playing') return;
    if (playerPos.x === 9 && playerPos.y === 9 && hasKey) setGameStatus('won');
    if (playerPos.x === monsterPos.x && playerPos.y === monsterPos.y) setGameStatus('lost');
    if (timeLeft <= 0) setGameStatus('lost');
  }, [playerPos, monsterPos, hasKey, timeLeft, gameStatus]);

  useEffect(() => {
    if (gameStatus === 'won') setTimeout(() => onGameEnd(100), 1000);
    if (gameStatus === 'lost') setTimeout(() => onGameEnd(0), 1000);
  }, [gameStatus, onGameEnd]);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-4 pb-32 pt-8 bg-background text-white overflow-hidden max-w-md mx-auto">
        {/* HUD: Status e Tempo Compactos */}
        <div className="w-full max-w-sm space-y-2 mb-6">
            <div className="flex justify-between font-bold text-[10px] uppercase tracking-widest text-primary">
                <span>{hasKey ? 'CHAVE COLETADA' : 'BUSQUE A CHAVE'}</span>
                <span>Tempo: {timeLeft}s</span>
            </div>
            <Progress value={(timeLeft / GAME_TIME) * 100} className="h-1" />
        </div>

        {/* O GRID DO LABIRINTO (Calibrado para 20px) */}
        <div className="relative grid bg-black/40 border-2 border-primary/30 p-0.5 rounded-lg shadow-2xl mx-auto overflow-hidden" style={{ gridTemplateColumns: `repeat(10, ${CELL_SIZE_PX}px)`, gridTemplateRows: `repeat(10, ${CELL_SIZE_PX}px)` }}>
            {mazeLayout.flat().map((c, i) => (
              <div key={i} className={cn("w-[20px] h-[20px] border-[0.5px] border-white/5 flex items-center justify-center", c === 1 && "bg-primary/20 backdrop-blur-sm rounded-sm")} />
            ))}
            
            {/* Jogador */}
            <div className="absolute transition-all duration-200 z-10 flex items-center justify-center w-[20px] h-[20px]" style={{ top: playerPos.y * CELL_SIZE_PX + 2, left: playerPos.x * CELL_SIZE_PX + 2 }}>
                <Avatar className="h-3.5 w-3.5 border border-primary shadow-lg ring-1 ring-primary/20"><AvatarImage src={assistantAvatar || undefined} /><AvatarFallback>P</AvatarFallback></Avatar>
            </div>

            {/* Monstro */}
            <div className="absolute transition-all duration-500 z-10 flex items-center justify-center w-[20px] h-[20px]" style={{ top: monsterPos.y * CELL_SIZE_PX + 2, left: monsterPos.x * CELL_SIZE_PX + 2 }}>
                <Bug className="h-3.5 w-3.5 text-destructive animate-pulse" />
            </div>

            {/* Chave */}
            {!hasKey && (
              <div className="absolute flex items-center justify-center w-[20px] h-[20px]" style={{ top: keyPos.y * CELL_SIZE_PX + 2, left: keyPos.x * CELL_SIZE_PX + 2 }}>
                <Key className="h-3 w-3 text-yellow-400 animate-bounce" />
              </div>
            )}
            
            {/* Saída */}
            <div className="absolute flex items-center justify-center w-[20px] h-[20px]" style={{ top: 9 * CELL_SIZE_PX + 2, left: 9 * CELL_SIZE_PX + 2 }}>
              {hasKey ? <ShieldCheck className="h-3.5 w-3.5 text-chart-1 animate-pulse" /> : <Lock className="h-3.5 w-3.5 text-muted-foreground opacity-50" />}
            </div>
        </div>

        {/* CONTROLES (Compactos e Ergonômicos - D-Pad Estilo T) */}
        <div className="mt-10 flex flex-col items-center gap-1">
            <Button variant="secondary" size="icon" onClick={() => handleMove('up')} className="h-11 w-11 rounded-xl bg-white/5 border border-white/10 active:scale-95 active:ring-2 active:ring-primary/50 transition-all"> <ChevronUp className="h-6 w-6" /> </Button> 
            <div className="flex gap-10">
                <Button variant="secondary" size="icon" onClick={() => handleMove('left')} className="h-11 w-11 rounded-xl bg-white/5 border border-white/10 active:scale-95 active:ring-2 active:ring-primary/50 transition-all"> <ChevronLeft className="h-6 w-6" /> </Button>
                <Button variant="secondary" size="icon" onClick={() => handleMove('down')} className="h-11 w-11 rounded-xl bg-white/5 border border-primary/40 active:scale-95 active:ring-2 active:ring-primary/50 transition-all shadow-[0_0_10px_rgba(0,188,212,0.2)]"> <ChevronDown className="h-6 w-6" /> </Button>
                <Button variant="secondary" size="icon" onClick={() => handleMove('right')} className="h-11 w-11 rounded-xl bg-white/5 border border-white/10 active:scale-95 active:ring-2 active:ring-primary/50 transition-all"> <ChevronRight className="h-6 w-6" /> </Button>
            </div>
        </div>
    </div>
  );
}
