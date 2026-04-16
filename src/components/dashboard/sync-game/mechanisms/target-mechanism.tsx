'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/context/auth-provider';
import { useAppConfig } from '@/hooks/use-app-config';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  Shield,
  Droplets,
  Beef,
  Bed,
  Bug,
  Cake,
  Donut,
  Heart,
  Brain,
  HeartHandshake,
  Smile,
  Angry,
  Frown,
  Target,
  Users,
  MessageSquare,
  BrainCircuit,
  Clock,
  Coffee,
  TrendingUp,
  Landmark,
  PiggyBank,
  Wallet,
  Percent,
  Receipt,
  type LucideIcon,
  Play,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';

type TargetMechanismProps = {
  topic: 'saude' | 'bem_estar' | 'carreira' | 'financas';
  onGameEnd: (points: number) => void;
  onQuit?: () => void;
};

interface GameObjectContent {
  label: string;
  icon: LucideIcon;
}

const contentByTopic: Record<TargetMechanismProps['topic'], {
  title: string;
  instruction: string;
  good: GameObjectContent[];
  bad: GameObjectContent[];
}> = {
  saude: {
    title: 'Defesa Imunológica',
    instruction: 'Colete vitaminas e água. Evite vírus e açúcar.',
    good: [{ label: 'Vitaminas', icon: Shield }, { label: 'Água', icon: Droplets }, { label: 'Proteína', icon: Beef }, { label: 'Sono', icon: Bed }],
    bad: [{ label: 'Vírus', icon: Bug }, { label: 'Açúcar', icon: Cake }, { label: 'Gordura', icon: Donut }],
  },
  bem_estar: {
    title: 'Escudo da Serenidade',
    instruction: 'Absorva pensamentos positivos. Evite a pressão.',
    good: [{ label: 'Gratidão', icon: Heart }, { label: 'Foco', icon: Brain }, { label: 'Paciência', icon: HeartHandshake }, { label: 'Calma', icon: Smile }],
    bad: [{ label: 'Ansiedade', icon: Angry }, { label: 'Pressão', icon: Frown }],
  },
  carreira: {
    title: 'Produtividade Ativa',
    instruction: 'Capture metas e networking. Evite distrações.',
    good: [{ label: 'Meta', icon: Target }, { label: 'Networking', icon: Users }, { label: 'Feedback', icon: MessageSquare }, { label: 'Foco', icon: BrainCircuit }],
    bad: [{ label: 'Distração', icon: Coffee }, { label: 'Fofoca', icon: MessageSquare }, { label: 'Reunião', icon: Clock }],
  },
  financas: {
    title: 'Coletor de Ativos',
    instruction: 'Colete investimentos. Evite dívidas e juros.',
    good: [{ label: 'Lucro', icon: TrendingUp }, { label: 'Renda', icon: Landmark }, { label: 'Poupança', icon: PiggyBank }, { label: 'Aporte', icon: Wallet }],
    bad: [{ label: 'Juros', icon: Percent }, { label: 'Taxas', icon: Receipt }, { label: 'Dívida', icon: Receipt }],
  },
};

const GAME_DURATION = 20;
const SPAWN_INTERVAL_MS = 1200;
const ITEM_FALL_DURATION_S = 5;

interface Target {
  id: number;
  content: GameObjectContent;
  type: 'good' | 'bad';
  x: number;
}

export default function TargetMechanism({ topic, onGameEnd }: TargetMechanismProps) {
  const { user } = useAuth();
  const { config: appConfig } = useAppConfig();

  const [status, setStatus] = useState<'idle' | 'playing' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [score, setScore] = useState(0);
  const [targets, setTargets] = useState<Target[]>([]);
  const [feedback, setFeedback] = useState<{ text: string, type: 'plus' | 'minus', x: number } | null>(null);
  const [avatarPosition, setAvatarPosition] = useState(0);
  
  const avatarRef = useRef<HTMLDivElement>(null);
  const gameAreaRef = useRef<HTMLDivElement>(null);

  const content = contentByTopic[topic];
  const assistantAvatar = user?.assistantGender === 'male' ? appConfig.assistantImageUrl : appConfig.assistantImageUrlFemale;
  
  useEffect(() => {
    if (status !== 'playing') return;
    if (timeLeft <= 0) {
      setStatus('finished');
      setTimeout(() => onGameEnd(score >= 15 ? 20 : -10), 2000);
      return;
    }
    const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [status, timeLeft, onGameEnd, score]);

  useEffect(() => {
    if (status !== 'playing') return;
    const spawnTarget = () => {
      const isGood = Math.random() > 0.4;
      const items = isGood ? content.good : content.bad;
      const item = items[Math.floor(Math.random() * items.length)];
      setTargets((prev) => [...prev, { id: Date.now(), content: item, type: isGood ? 'good' : 'bad', x: Math.floor(Math.random() * 80) + 10 }]);
    };
    const interval = setInterval(spawnTarget, SPAWN_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [status, content]);

  const handleAnimationEnd = (targetId: number, type: 'good' | 'bad', x: number) => {
    const targetElement = document.getElementById(`target-${targetId}`);
    if (!targetElement || !avatarRef.current) return;

    const targetRect = targetElement.getBoundingClientRect();
    const avatarRect = avatarRef.current.getBoundingClientRect();
    
    const isColliding = !(targetRect.right < avatarRect.left || targetRect.left > avatarRect.right);

    if (isColliding) {
      if (type === 'good') {
        setScore(s => s + 5);
        setFeedback({ text: '+5', type: 'plus', x: targetRect.left });
      } else {
        setScore(s => Math.max(0, s - 5));
        setFeedback({ text: '-5', type: 'minus', x: targetRect.left });
      }
      setTimeout(() => setFeedback(null), 600);
    }
    setTargets(prev => prev.filter(t => t.id !== targetId));
  };

  const handleMove = (dir: 'left' | 'right') => {
    if (!gameAreaRef.current) return;
    const width = gameAreaRef.current.offsetWidth;
    const step = width * 0.15;
    setAvatarPosition(p => dir === 'left' ? Math.max(p - step, -width / 2 + 40) : Math.min(p + step, width / 2 - 40));
  };

  if (status === 'idle') {
    return (
        <div className="absolute inset-0 z-[120] flex flex-col items-center justify-center bg-background text-white animate-in fade-in text-center p-6 pb-32">
             <h2 className="text-3xl sm:text-5xl font-bold font-headline text-primary mb-4 uppercase">{content.title}</h2>
             <p className="text-sm sm:text-xl max-w-md opacity-80 leading-relaxed mb-10">{content.instruction}</p>
             <Button className="h-14 px-10 text-xl font-headline" onClick={() => setStatus('playing')}>INICIAR</Button>
        </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-between p-4 pb-32 sm:pb-10 bg-background text-white overflow-hidden">
      <div className="w-full max-w-sm space-y-2 mt-4">
        <div className="flex justify-between font-bold text-[10px] sm:text-base uppercase tracking-widest text-primary">
          <span>Score: {score}</span>
          <span>Tempo: {timeLeft}s</span>
        </div>
        <Progress value={(timeLeft / GAME_DURATION) * 100} className="h-1" />
      </div>

      <div ref={gameAreaRef} className="relative w-full flex-grow my-4 bg-white/5 rounded-3xl border-x border-white/10 overflow-hidden">
          {feedback && (
              <div className={cn("absolute top-1/2 text-4xl font-bold z-20 animate-bounce", feedback.type === 'plus' ? 'text-chart-1' : 'text-destructive')} style={{ left: `${feedback.x}px`}}>{feedback.text}</div>
          )}

          {targets.map((t) => (
              <div key={t.id} id={`target-${t.id}`} onAnimationEnd={() => handleAnimationEnd(t.id, t.type, t.x)} className="absolute top-0 flex flex-col items-center justify-center h-20 w-16" style={{ left: `${t.x}%`, transform: 'translateX(-50%)', animation: `fall ${ITEM_FALL_DURATION_S}s linear forwards` }}>
                <t.content.icon className={cn("h-8 w-8", t.type === 'good' ? 'text-chart-1' : 'text-destructive')} />
                <span className="text-[8px] font-bold mt-1 uppercase opacity-70">{t.content.label}</span>
              </div>
          ))}
          
          <div ref={avatarRef} className="absolute bottom-4 flex flex-col items-center transition-transform duration-200" style={{ left: '50%', transform: `translateX(calc(-50% + ${avatarPosition}px))` }}>
              <Avatar className="h-16 w-16 border-2 border-primary shadow-lg ring-4 ring-primary/10">
                  <AvatarImage src={assistantAvatar || undefined} className="object-cover" />
                  <AvatarFallback>P</AvatarFallback>
              </Avatar>
          </div>
      </div>
        
      <div className="grid grid-cols-2 gap-4 w-full max-w-[220px] mb-4">
          <Button variant="secondary" className="h-14 rounded-xl active:bg-primary/20 flex items-center justify-center" onClick={() => handleMove('left')}>
            <ChevronLeft className="h-8 w-8" />
          </Button>
          <Button variant="secondary" className="h-14 rounded-xl active:bg-primary/20 flex items-center justify-center" onClick={() => handleMove('right')}>
            <ChevronRight className="h-8 w-8" />
          </Button>
      </div>

      <style>{`@keyframes fall { from { top: -80px; } to { top: 100%; } }`}</style>
    </div>
  );
}
