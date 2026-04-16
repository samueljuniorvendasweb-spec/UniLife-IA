'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/auth-provider';
import { useAppConfig } from '@/hooks/use-app-config';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  Apple,
  Droplets,
  Bed,
  Dumbbell,
  Sofa,
  Cake,
  MoonStar,
  BrainCircuit,
  MessageCircleOff,
  BookOpen,
  Smile,
  Smartphone,
  Angry,
  Frown,
  Target,
  Lightbulb,
  Users,
  Clock,
  Coffee,
  PiggyBank,
  TrendingUp,
  Briefcase,
  CreditCard,
  ShoppingBag,
  type LucideIcon,
  Percent
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';

type JumpingMechanismProps = {
  topic: 'saude' | 'bem_estar' | 'carreira' | 'financas';
  onGameEnd: (points: number) => void;
  onQuit?: () => void;
};

interface GameObjectContent {
  label: string;
  icon: LucideIcon;
}

const contentByTopic: Record<JumpingMechanismProps['topic'], { good: GameObjectContent[], bad: GameObjectContent[] }> = {
  saude: {
    good: [{ label: 'Água', icon: Droplets }, { label: 'Fruta', icon: Apple }, { label: 'Sono', icon: Bed }, { label: 'Treino', icon: Dumbbell }],
    bad: [{ label: 'Preguiça', icon: Sofa }, { label: 'Açúcar', icon: Cake }, { label: 'Insônia', icon: MoonStar }],
  },
  bem_estar: {
    good: [{ label: 'Zen', icon: BrainCircuit }, { label: 'Paz', icon: MessageCircleOff }, { label: 'Ler', icon: BookOpen }, { label: 'Feliz', icon: Smile }],
    bad: [{ label: 'Ads', icon: Smartphone }, { label: 'Raiva', icon: Angry }, { label: 'Triste', icon: Frown }],
  },
  carreira: {
    good: [{ label: 'Foco', icon: Target }, { label: 'Ideia', icon: Lightbulb }, { label: 'Papo', icon: Users }, { label: 'Aula', icon: BookOpen }],
    bad: [{ label: 'Café', icon: Coffee }, { label: 'Slow', icon: Clock }, { label: 'Raiva', icon: Angry }],
  },
  financas: {
    good: [{ label: 'Poup', icon: PiggyBank }, { label: 'Lucro', icon: TrendingUp }, { label: 'Extra', icon: Briefcase }],
    bad: [{ label: 'Juros', icon: Percent }, { label: 'Gasto', icon: CreditCard }, { label: 'Futil', icon: ShoppingBag }],
  },
};

const GAME_DURATION = 25;
const JUMP_DURATION_MS = 600;
const SPAWN_INTERVAL_MS = 1600;
const OBJECT_MOVE_DURATION_S = 3.5;
const COLLISION_TIME_MS = OBJECT_MOVE_DURATION_S * 0.85 * 1000;

interface GameObject {
  id: number;
  content: GameObjectContent;
  type: 'good' | 'bad';
}

export default function JumpingMechanism({ topic, onGameEnd }: JumpingMechanismProps) {
  const { user } = useAuth();
  const { config: appConfig } = useAppConfig();

  const [status, setStatus] = useState<'idle' | 'playing' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [score, setScore] = useState(0);
  const [isJumping, setIsJumping] = useState(false);
  const [objects, setObjects] = useState<GameObject[]>([]);
  const [feedback, setFeedback] = useState<{ text: string, type: 'plus' | 'minus' } | null>(null);

  const { good: goodItems, bad: badItems } = contentByTopic[topic];
  const isJumpingRef = useRef(isJumping);
  
  useEffect(() => { isJumpingRef.current = isJumping; }, [isJumping]);

  useEffect(() => {
    if (status !== 'playing') return;
    if (timeLeft <= 0) {
      setStatus('finished');
      setTimeout(() => onGameEnd(score >= 15 ? 15 : -5), 2000);
      return;
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [status, timeLeft, onGameEnd, score]);

  const showFeedback = useCallback((text: string, type: 'plus' | 'minus') => {
      setFeedback({ text, type });
      setTimeout(() => setFeedback(null), 500);
  }, []);
  
  const checkCollision = useCallback((objectType: 'good' | 'bad') => {
    if (objectType === 'bad' && !isJumpingRef.current) {
        setScore(s => Math.max(0, s - 5));
        showFeedback('-5', 'minus');
    } else if (objectType === 'good' && !isJumpingRef.current) {
        setScore(s => s + 5);
        showFeedback('+5', 'plus');
    }
  }, [showFeedback]);

  useEffect(() => {
    if (status !== 'playing') return;
    const spawnObject = () => {
      const isGood = Math.random() > 0.4;
      const items = isGood ? goodItems : badItems;
      const content = items[Math.floor(Math.random() * items.length)];
      const newObject = { id: Date.now(), content, type: isGood ? 'good' : 'bad' } as GameObject;
      setObjects(prev => [...prev, newObject]);
      setTimeout(() => checkCollision(newObject.type), COLLISION_TIME_MS);
    };
    const interval = setInterval(spawnObject, SPAWN_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [status, goodItems, badItems, checkCollision]);
  
  const handleJump = useCallback(() => {
    if (!isJumping && status === 'playing') {
      setIsJumping(true);
      setTimeout(() => setIsJumping(false), JUMP_DURATION_MS);
    }
  }, [isJumping, status]);
  
  const assistantAvatar = user?.assistantGender === 'male' ? appConfig.assistantImageUrl : appConfig.assistantImageUrlFemale;
  const assistantName = user?.assistantName || 'IA';

  if (status === 'idle') {
    return (
        <div className="absolute inset-0 z-[120] flex flex-col items-center justify-center bg-background text-white animate-in fade-in text-center p-6 pb-32">
             <h2 className="text-3xl sm:text-5xl font-bold font-headline text-primary mb-4">O PULO</h2>
             <p className="text-sm sm:text-xl max-w-md opacity-80 leading-relaxed mb-10">Toque para saltar e coletar hábitos. Evite as distrações biossociais.</p>
             <Button className="h-14 px-10 text-xl font-headline" onClick={() => setStatus('playing')}>COMEÇAR</Button>
        </div>
    )
  }
  
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-4 pb-32 sm:pb-10 bg-background overflow-hidden" onClick={handleJump}>
      <div className="w-full max-w-2xl space-y-2 mt-4">
        <div className="flex justify-between font-bold text-[10px] sm:text-base uppercase tracking-widest text-primary">
          <span>Sincronia: {score}</span>
          <span>Fim em: {timeLeft}s</span>
        </div>
        <Progress value={(timeLeft / GAME_DURATION) * 100} className="h-1" />
      </div>

      <div className="relative w-full flex-grow flex items-center justify-center px-4">
        <div className="relative w-full h-64 sm:h-80 bg-white/5 rounded-3xl border-y border-white/10 overflow-hidden shadow-inner">
            {feedback && (
                <div className={cn("absolute text-4xl font-bold z-20 animate-bounce", feedback.type === 'plus' ? 'text-chart-1' : 'text-destructive')} style={{ left: '25%', top: '25%'}}>{feedback.text}</div>
            )}
            
            <div className="absolute bottom-4 left-[15%] transition-transform duration-300 ease-out z-10" style={{ transform: `translateY(${isJumping ? '-120px' : '0px'})` }}>
                <Avatar className="h-16 w-16 sm:h-20 sm:w-20 border-2 border-primary shadow-lg ring-4 ring-primary/10">
                    <AvatarImage src={assistantAvatar || undefined} className="object-cover" />
                    <AvatarFallback>{assistantName[0]}</AvatarFallback>
                </Avatar>
            </div>

            {objects.map((obj) => (
                <div key={obj.id} className="absolute bottom-6 flex flex-col items-center justify-center h-16 w-16" style={{ left: '100%', animation: `moveObject ${OBJECT_MOVE_DURATION_S}s linear forwards` }}>
                  <obj.content.icon className={cn("h-8 w-8 sm:h-10 sm:w-10", obj.type === 'good' ? 'text-chart-1' : 'text-destructive')} />
                  <span className="text-[8px] sm:text-[10px] font-bold uppercase mt-1 tracking-tighter text-white/80">{obj.content.label}</span>
                </div>
            ))}
        </div>
      </div>
      
      <div className="h-10 text-center text-muted-foreground uppercase text-[10px] tracking-widest animate-pulse flex items-center justify-center">
        Toque para saltar
      </div>
      <style>{`@keyframes moveObject { from { left: 100%; } to { left: -20%; } }`}</style>
    </div>
  );
}