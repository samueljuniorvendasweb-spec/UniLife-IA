'use client';

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Utensils, 
  Droplets, 
  Zap, 
  BrainCircuit, 
  Smile, 
  Dumbbell, 
  CircleAlert, 
  CircleCheck,
  Clock,
  XCircle,
  Medal,
  Trophy,
  Scale,
  TrendingUp,
  Apple
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DiaryEntry } from '@/lib/types';
import { isToday } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from '@/context/auth-provider';

interface DailyStatusCardProps {
  entries: DiaryEntry[];
}

export function DailyStatusCard({ entries }: DailyStatusCardProps) {
  const { user } = useAuth();

  // Filtra apenas as entradas enviadas hoje
  const todayEntries = useMemo(() => {
    return entries.filter(e => {
      if (!e.createdAt) return false;
      let date: Date;
      if (e.createdAt instanceof Timestamp) {
        date = e.createdAt.toDate();
      } else if (typeof e.createdAt.toDate === 'function') {
        date = e.createdAt.toDate();
      } else if (e.createdAt.seconds) {
        date = new Date(e.createdAt.seconds * 1000);
      } else {
        date = new Date(e.createdAt);
      }
      return isToday(date);
    });
  }, [entries]);

  const checkHealthy = (desc: string = '') => {
    const d = desc.toLowerCase();
    const bad = ['pizza', 'doce', 'açúcar', 'fritura', 'refrigerante', 'hambúrguer', 'fast food', 'cerveja', 'álcool', 'salgadinho', 'sorvete', 'bolo'];
    const good = ['salada', 'fruta', 'legumes', 'proteína', 'ovo', 'frango', 'peixe', 'aveia', 'natural', 'integral', 'suco natural', 'água'];
    
    if (bad.some(word => d.includes(word))) return 'unhealthy';
    if (good.some(word => d.includes(word))) return 'healthy';
    return 'neutral';
  };

  const healthData = useMemo(() => {
    const health = todayEntries.filter(e => e.diaryType === 'health-scan');
    const wellness = todayEntries.filter(e => e.diaryType === 'wellness-diary');

    const meals = {
      breakfast: health.find(e => e.data.meal === 'breakfast'),
      lunch: health.find(e => e.data.meal === 'lunch'),
      afternoon_snack: health.find(e => e.data.meal === 'afternoon_snack'),
      dinner: health.find(e => e.data.meal === 'dinner'),
      snack: health.find(e => e.data.meal === 'snack'),
    };

    const healthyMealsCount = Object.values(meals).filter(m => m && checkHealthy(m.data.mealDescription) === 'healthy').length;
    const totalWater = health.reduce((acc, curr) => acc + (Number(curr.data.waterIntake) || 0), 0);
    
    const latestHealth = health[0]; 
    const latestWellness = wellness[0];

    return {
      meals,
      healthyMealsCount,
      totalWater,
      energy: latestHealth?.data.energyLevel || 0,
      stress: latestWellness?.data.stressLevel || 0,
      mood: latestWellness?.data.mood || null,
      activity: latestHealth?.data.physicalActivity || null,
    };
  }, [todayEntries]);

  // Inteligência de Perfil Biológico
  const bioProfile = useMemo(() => {
    if (!user) return null;
    const age = user.age || 30;
    const weight = user.weight || 70;
    const height = user.height || 1.70;
    const imc = weight / (height * height);

    if (age <= 30) {
      return {
        label: 'Jovem (18-30)',
        imcMeta: '18.5 a 24.9',
        imcStatus: imc >= 18.5 && imc <= 24.9 ? 'Normal' : imc < 18.5 ? 'Abaixo do peso' : 'Sobrepeso',
        evolucao: 'Monitorar ganho de massa magra e redução de percentual de gordura. O corpo responde rápido a estímulos vigorosos nesta fase.',
        alimentacao: 'Rica em proteínas para suporte muscular e carboidratos complexos para energia. Foco em evitar ultraprocessados.',
        destaque: 'Alta necessidade de hidratação e regularidade em treinos de força.'
      };
    } else if (age < 60) {
      return {
        label: 'Adulto (31-59)',
        imcMeta: '18.5 a 24.9',
        imcStatus: imc >= 18.5 && imc <= 24.9 ? 'Normal' : imc < 18.5 ? 'Abaixo do peso' : 'Sobrepeso',
        evolucao: 'Foco na circunferência abdominal e consistência nos treinos. Fase crítica para preservação de massa óssea e muscular.',
        alimentacao: 'Controle calórico e aumento de fibras. Ingestão de gorduras boas (ômega 3) para saúde cardiovascular.',
        destaque: 'Inclusão de micronutrientes como magnésio para gestão do estresse.'
      };
    } else {
      return {
        label: 'Sênior (60+)',
        imcMeta: '23.0 a 28.0',
        imcStatus: imc >= 23 && imc <= 28 ? 'Normal' : imc < 23 ? 'Magreza' : 'Sobrepeso',
        evolucao: 'Preservação da autonomia e força funcional. Monitorar flexibilidade e equilíbrio para evitar quedas.',
        alimentacao: 'Fracionada com alta densidade proteica. Alimentos de fácil digestão e ricos em Cálcio e Vitamina D.',
        destaque: 'Hidratação rigorosa, mesmo sem sede aparente, para saúde renal.'
      };
    }
  }, [user]);

  const achievement = useMemo(() => {
    const { healthyMealsCount, totalWater, energy } = healthData;
    if (healthyMealsCount >= 5 && totalWater >= 2.5 && energy >= 4) return { icon: Trophy, color: 'text-amber-400', label: 'CAMPEÃO DA SAÚDE' };
    if (healthyMealsCount >= 4 && totalWater >= 2.5) return { icon: Medal, color: 'text-yellow-400', label: 'OURO' };
    if (healthyMealsCount >= 3 && totalWater >= 2.0) return { icon: Medal, color: 'text-slate-300', label: 'PRATA' };
    if (healthyMealsCount >= 2 || totalWater >= 1.5) return { icon: Medal, color: 'text-orange-600', label: 'BRONZE' };
    return null;
  }, [healthData]);

  const getStatusBadge = (mealEntry?: DiaryEntry) => {
    if (!mealEntry) {
      return (
        <Badge variant="destructive" className="animate-pulse text-[8px] h-5 sm:text-xs">
          <XCircle className="mr-1 h-2.5 w-2.5" /> Pendente
        </Badge>
      );
    }
    const status = checkHealthy(mealEntry.data.mealDescription);
    if (status === 'healthy') return <Badge className="bg-chart-1 text-white text-[8px] h-5 sm:text-xs"><CircleCheck className="mr-1 h-2.5 w-2.5" /> Saudável</Badge>;
    if (status === 'unhealthy') return <Badge variant="destructive" className="bg-red-600 text-[8px] h-5 sm:text-xs"><CircleAlert className="mr-1 h-2.5 w-2.5" /> Atenção</Badge>;
    return <Badge className="bg-chart-2 text-white text-[8px] h-5 sm:text-xs"><Clock className="mr-1 h-2.5 w-2.5" /> Equilibrado</Badge>;
  };

  return (
    <Card className="border-primary/20 bg-background/50 backdrop-blur-xl relative overflow-hidden w-full">
      {achievement && (
        <div className="absolute top-2 right-2 flex flex-col items-center animate-in zoom-in duration-500 z-10">
          <achievement.icon className={cn("h-8 w-8 sm:h-12", achievement.color)} />
          <span className={cn("text-[6px] sm:text-[8px] font-bold mt-0.5 uppercase tracking-tighter", achievement.color)}>{achievement.label}</span>
        </div>
      )}
      
      <CardHeader className="p-4 sm:p-6">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 sm:h-5 text-primary animate-pulse" />
          <CardTitle className="font-headline text-lg sm:text-xl">Vitalidade de Hoje</CardTitle>
        </div>
        <CardDescription className="text-[10px] sm:text-sm">Status extraído do Scan de Saúde e Diário de Bem-estar.</CardDescription>
      </CardHeader>

      <CardContent className="grid gap-6 md:grid-cols-2 p-4 sm:p-6 pt-0">
        {/* Registro Alimentar */}
        <div className="space-y-3">
          <h4 className="flex items-center gap-2 text-[10px] sm:text-sm font-bold uppercase tracking-wider text-muted-foreground border-b border-white/5 pb-1.5">
            <Utensils className="h-3 w-3 sm:h-4" /> Registro Alimentar
          </h4>
          <div className="space-y-2">
            {['breakfast', 'lunch', 'afternoon_snack', 'dinner', 'snack'].map((key) => (
              <div key={key} className="flex items-center justify-between rounded-lg bg-muted/20 p-2 border border-white/5">
                <span className="text-[11px] sm:text-sm font-medium capitalize">
                  {key === 'afternoon_snack' ? 'Café tarde' : key === 'breakfast' ? 'Café manhã' : key === 'lunch' ? 'Almoço' : key === 'dinner' ? 'Janta' : 'Lanche'}
                </span>
                {getStatusBadge(healthData.meals[key as keyof typeof healthData.meals])}
              </div>
            ))}
          </div>
        </div>

        {/* Inteligência Biológica */}
        <div className="space-y-4">
          <h4 className="flex items-center gap-2 text-[10px] sm:text-sm font-bold uppercase tracking-wider text-muted-foreground border-b border-white/5 pb-1.5">
            <BrainCircuit className="h-3 w-3 sm:h-4" /> Inteligência de Perfil
          </h4>
          
          <div className="grid gap-3">
            {/* IMC Simplificado */}
            <div className="p-3 rounded-xl bg-muted/20 border border-white/5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold uppercase text-primary flex items-center gap-1">
                  <Scale className="h-3 w-3" /> Seu Índice Corporal (IMC)
                </span>
                <Badge variant="outline" className="text-[8px] border-primary/20">{bioProfile?.label}</Badge>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold">Você está: <span className="text-primary">{bioProfile?.imcStatus}</span></p>
                <p className="text-[10px] text-muted-foreground">O ideal para sua saúde é estar entre <span className="font-bold text-foreground/80">{bioProfile?.imcMeta}</span>.</p>
              </div>
            </div>

            {/* Evolução Semanal */}
            <div className="p-3 rounded-xl bg-muted/20 border border-white/5 space-y-1">
              <span className="text-[9px] font-bold uppercase text-chart-1 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> Evolução Semanal</span>
              <p className="text-[10px] text-muted-foreground leading-relaxed italic">"{bioProfile?.evolucao}"</p>
            </div>

            {/* Alimentação */}
            <div className="p-3 rounded-xl bg-muted/20 border border-white/5 space-y-1">
              <span className="text-[9px] font-bold uppercase text-chart-2 flex items-center gap-1"><Apple className="h-3 w-3" /> Alimentação</span>
              <p className="text-[10px] text-muted-foreground leading-relaxed italic">"{bioProfile?.alimentacao}"</p>
            </div>
          </div>

          <div className="pt-2">
            <div className="flex justify-between text-[11px] mb-1">
              <span className="font-semibold flex items-center gap-1"><Droplets className="h-3 w-3 text-primary" /> Hidratação</span>
              <span className="font-bold">{healthData.totalWater.toFixed(1)}L / 2.5L</span>
            </div>
            <Progress value={(healthData.totalWater / 2.5) * 100} className="h-1.5" />
            <p className="text-[8px] text-muted-foreground mt-1 uppercase font-bold">{bioProfile?.destaque}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
