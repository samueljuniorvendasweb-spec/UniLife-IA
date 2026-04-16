'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Bed,
  Briefcase,
  BookOpen,
  BrainCircuit,
  HeartPulse,
  Smile,
  type LucideIcon,
  Loader2,
  Scale,
  Pizza,
  PiggyBank,
  Receipt,
  Apple,
  Sofa,
  Droplets,
  Dumbbell,
  MessageCircleOff,
  Coffee,
  Smartphone,
  Frown,
  Angry,
  Lightbulb,
  Users,
  Clock,
  TrendingUp,
  CreditCard,
  ShoppingBag,
  Wallet,
  Percent,
} from 'lucide-react';
import { useAuth } from '@/context/auth-provider';
import { useAppConfig } from '@/hooks/use-app-config';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

type ChoiceMechanismProps = {
  topic: 'saude' | 'bem_estar' | 'carreira' | 'financas';
  onGameEnd: (points: number) => void;
  onQuit?: () => void;
};

type Choice = {
    icon: LucideIcon;
    label: string;
};

type Question = {
    prompt: string;
    correctChoice: Choice;
    incorrectChoice: Choice;
    resultCorrect: string;
    resultIncorrect: string;
};

const questionPool: Record<ChoiceMechanismProps['topic'], Question[]> = {
    saude: [
        { prompt: 'Você terminou o trabalho. O que fazer agora?', correctChoice: { icon: Bed, label: 'Descansar' }, incorrectChoice: { icon: Pizza, label: 'Fast-food' }, resultCorrect: 'Ótima escolha! O descanso é vital.', resultIncorrect: 'Cuidado! Dieta pobre mina sua energia.' },
        { prompt: 'Hora do lanche. Qual sua decisão?', correctChoice: { icon: Apple, label: 'Maçã' }, incorrectChoice: { icon: Pizza, label: 'Salgadinho' }, resultCorrect: 'Energia constante e nutritiva!', resultIncorrect: 'Picos de açúcar seguidos de quedas.' },
        { prompt: 'Você se sente desidratado. O que beber?', correctChoice: { icon: Droplets, label: 'Água' }, incorrectChoice: { icon: Coffee, label: 'Refri' }, resultCorrect: 'Hidratação é fundamental para a saúde!', resultIncorrect: 'Açúcar piora a desidratação.' },
        { prompt: 'Como começar o dia?', correctChoice: { icon: Dumbbell, label: 'Alongar' }, incorrectChoice: { icon: Bed, label: 'Soneca extra' }, resultCorrect: 'Corpo preparado para o dia!', resultIncorrect: 'Soneca quebra seu ciclo de sono.' },
    ],
    bem_estar: [
        { prompt: 'Sua mente está agitada. Como você reage?', correctChoice: { icon: BrainCircuit, label: 'Meditar' }, incorrectChoice: { icon: Briefcase, label: 'Trabalhar' }, resultCorrect: 'Excelente! Acalme a mente.', resultIncorrect: 'Ignorar o estresse leva ao esgotamento.' },
        { prompt: 'Recebeu notificação. O que faz?', correctChoice: { icon: MessageCircleOff, label: 'Ignorar' }, incorrectChoice: { icon: Smartphone, label: 'Ver agora' }, resultCorrect: 'Foco é essencial para o bem-estar.', resultIncorrect: 'Interrupções fragmentam sua atenção.' },
        { prompt: 'Como você termina seu dia?', correctChoice: { icon: BookOpen, label: 'Ler livro' }, incorrectChoice: { icon: Angry, label: 'Ver news' }, resultCorrect: 'Mente relaxada para dormir.', resultIncorrect: 'Negatividade gera ansiedade.' },
    ],
    carreira: [
        { prompt: 'Tempo livre! Como o usa?', correctChoice: { icon: BookOpen, label: 'Estudar' }, incorrectChoice: { icon: Clock, label: 'Ver feed' }, resultCorrect: 'Aprender impulsiona sua carreira.', resultIncorrect: 'Procrastinação é inimiga do progresso.' },
        { prompt: 'Colega pede ajuda. Você...', correctChoice: { icon: Users, label: 'Ensina' }, incorrectChoice: { icon: Frown, label: 'Diz não' }, resultCorrect: 'Colaborar fortalece a reputação.', resultIncorrect: 'Isolamento limita seu crescimento.' },
        { prompt: 'Feedback recebido. Sua reação?', correctChoice: { icon: BrainCircuit, label: 'Reflete' }, incorrectChoice: { icon: Angry, label: 'Defensiva' }, resultCorrect: 'Cresça com a opinião externa.', resultIncorrect: 'Defensividade bloqueia o aprendizado.' },
    ],
    financas: [
        { prompt: 'Dinheiro extra! Onde você o coloca?', correctChoice: { icon: PiggyBank, label: 'Poupar' }, incorrectChoice: { icon: ShoppingBag, label: 'Gastar' }, resultCorrect: 'Caminho para a liberdade financeira!', resultIncorrect: 'Gastos impulsivos comprometem o futuro.' },
        { prompt: 'Fatura chegou. O que fazer?', correctChoice: { icon: Wallet, label: 'Total' }, incorrectChoice: { icon: Receipt, label: 'Mínimo' }, resultCorrect: 'Evite juros compostos!', resultIncorrect: 'O mínimo é uma armadilha de dívida.' },
        { prompt: 'Promoção imperdível. Você...', correctChoice: { icon: Scale, label: 'Resiste' }, incorrectChoice: { icon: CreditCard, label: 'Compra' }, resultCorrect: 'Disciplina é o seu superpoder!', resultIncorrect: 'Pequenos gastos viram grandes dívidas.' },
    ],
};

const TOTAL_ROUNDS = 10;
const GAME_TIME = 45;

export default function ChoiceMechanism({ topic, onGameEnd }: ChoiceMechanismProps) {
    const [status, setStatus] = useState<'idle' | 'playing' | 'finished'>('idle');
    const [round, setRound] = useState(1);
    const [score, setScore] = useState(0);
    const [timeLeft, setTimeLeft] = useState(GAME_TIME);
    const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
    const [showResult, setShowResult] = useState<'correct' | 'incorrect' | null>(null);
    const [resultText, setResultText] = useState('');
    const [isCorrectOnLeft, setIsCorrectOnLeft] = useState(false);
    const [questionQueue, setQuestionQueue] = useState<Question[]>([]);
  
    const { user } = useAuth();
    const { config: appConfig } = useAppConfig();
    
    const getNewQuestion = useCallback(() => {
        setQuestionQueue(currentQueue => {
            let newQueue = [...currentQueue];
            if (newQueue.length === 0) {
                newQueue = [...questionPool[topic]].sort(() => Math.random() - 0.5);
            }
            const nextQuestion = newQueue.shift();
            if (nextQuestion) setCurrentQuestion(nextQuestion);
            return newQueue;
        });
        setIsCorrectOnLeft(Math.random() > 0.5);
    }, [topic]);
  
    useEffect(() => {
        if (status === 'playing') getNewQuestion();
    }, [round, status, getNewQuestion]);

    useEffect(() => {
        if (status !== 'playing' || timeLeft <= 0) {
            if (timeLeft <= 0) setStatus('finished');
            return;
        }
        const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
        return () => clearInterval(timer);
    }, [status, timeLeft]);

    useEffect(() => {
        if (status === 'finished') {
            const pointsGained = score >= 7 ? 10 : -5;
            setTimeout(() => onGameEnd(pointsGained), 2000);
        }
    }, [status, score, onGameEnd]);

    const handleChoice = (isCorrect: boolean) => {
      if (showResult) return;
      if (isCorrect) {
        setScore(s => s + 1);
        setShowResult('correct');
        setResultText(currentQuestion!.resultCorrect);
      } else {
        setShowResult('incorrect');
        setResultText(currentQuestion!.resultIncorrect);
      }
      setTimeout(() => {
        if (round < TOTAL_ROUNDS) {
          setRound(r => r + 1);
          setShowResult(null);
          setResultText('');
        } else {
          setStatus('finished');
        }
      }, 2000);
    };

    const assistantAvatar = user?.assistantGender === 'male' ? appConfig.assistantImageUrl : appConfig.assistantImageUrlFemale;
    const assistantName = user?.assistantName || 'IA';

    if (status === 'idle') {
      return (
          <div className="absolute inset-0 z-[120] flex flex-col items-center justify-center bg-background text-white animate-in fade-in text-center p-6 pb-32">
               <h2 className="text-3xl sm:text-5xl font-bold font-headline text-primary mb-4 uppercase">A Escolha</h2>
               <p className="text-sm sm:text-xl max-w-md opacity-80 leading-relaxed mb-10">Decida o hábito que mantém sua sincronia. 10 rodadas críticas.</p>
               <Button className="h-14 px-10 text-xl font-headline" onClick={() => setStatus('playing')}>INICIAR</Button>
          </div>
      )
    }

    if (status === 'finished') {
        return (
           <div className="absolute inset-0 z-[120] flex flex-col items-center justify-center bg-background text-white animate-in fade-in text-center p-6 pb-32">
                <Loader2 className="h-12 w-12 text-primary animate-spin mb-6" />
                <h2 className="text-2xl sm:text-4xl font-bold font-headline uppercase">{score >= 7 ? 'Sinal Estabilizado' : 'Falha no Sinal'}</h2>
                <p className="mt-4 text-lg sm:text-2xl opacity-70">
                   Score: {score}/{TOTAL_ROUNDS}
                </p>
           </div>
       )
    }
  
    if (!currentQuestion) return null;

    const renderCard = (isCorrect: boolean) => {
        const choice = isCorrect ? currentQuestion.correctChoice : currentQuestion.incorrectChoice;
        const isSelected = (isCorrect && showResult === 'correct') || (!isCorrect && showResult === 'incorrect');
        const isFaded = showResult && !isSelected;

        return (
            <button
              onClick={() => handleChoice(isCorrect)}
              disabled={!!showResult}
              className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 transition-all duration-300 flex-1 min-h-[140px] sm:min-h-[200px] max-w-[140px] sm:max-w-none shadow-xl relative',
                isSelected ? (isCorrect ? 'border-chart-1 bg-chart-1/20' : 'border-destructive bg-destructive/20') : 'border-white/10 bg-white/5',
                isFaded && 'opacity-30 grayscale scale-95'
              )}
            >
              <choice.icon className={cn("h-8 w-8 sm:h-14 sm:w-14", isSelected ? (isCorrect ? 'text-chart-1' : 'text-destructive') : 'text-white')} />
              <span className="text-[10px] sm:text-base font-bold text-center leading-tight uppercase tracking-tighter">
                {choice.label}
              </span>
            </button>
        );
    };
  
    return (
      <div className="flex h-full w-full flex-col items-center justify-between p-4 pb-32 sm:pb-10 text-white overflow-hidden bg-background relative">
        <div className="w-full max-w-2xl space-y-2 z-10 mt-4">
            <div className="flex items-center justify-between text-[10px] sm:text-base font-bold uppercase tracking-widest text-primary">
                <span>Rodada: {round}/{TOTAL_ROUNDS}</span>
                <span>Tempo: {timeLeft}s</span>
            </div>
            <Progress value={(round / TOTAL_ROUNDS) * 100} className="h-1" />
            <Progress value={(timeLeft / GAME_TIME) * 100} className="h-1" indicatorClassName={timeLeft < 10 ? 'bg-red-500' : 'bg-primary'} />
        </div>

        <div className="text-center px-4 max-w-md w-full z-10 my-4 flex items-center justify-center min-h-[80px]">
          <p className="font-bold font-headline leading-tight italic" style={{ fontSize: 'clamp(0.9rem, 4vw, 1.5rem)' }}>
            "{currentQuestion?.prompt}"
          </p>
        </div>
  
        <div className="flex w-full max-w-4xl items-center justify-center gap-2 sm:gap-8 px-2 z-10 flex-1">
            {isCorrectOnLeft ? renderCard(true) : renderCard(false)}
            
            <div className="flex flex-col items-center justify-center z-20 shrink-0">
                <Avatar className="h-16 w-16 sm:h-24 sm:w-24 border-2 border-primary shadow-[0_0_20px_hsl(var(--primary)/0.4)] bg-background">
                    <AvatarImage src={assistantAvatar || undefined} className="object-cover" />
                    <AvatarFallback>{assistantName[0]}</AvatarFallback>
                </Avatar>
            </div>

            {isCorrectOnLeft ? renderCard(false) : renderCard(true)}
        </div>
  
        <div className="h-24 flex items-center justify-center text-center px-6 max-w-md w-full z-10 mb-4">
            {showResult && (
            <p className={cn(
                'font-bold animate-in fade-in slide-in-from-bottom-2 italic leading-tight px-4 py-2 rounded-lg',
                showResult === 'correct' ? 'text-chart-1 bg-chart-1/10' : 'text-destructive bg-destructive/10'
            )} style={{ fontSize: 'clamp(0.75rem, 3.5vw, 1.1rem)' }}>
                {resultText}
            </p>
            )}
        </div>
      </div>
    );
}