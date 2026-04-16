'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, BellRing, Calendar, Target, Zap, Clock, Medal, Trophy } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';
import { useAuth } from '@/context/auth-provider';
import { format, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const ALERT_SOUND = "data:audio/wav;base64,UklGRl9vT1daQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU9vT1fafn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fnyAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIA==";

export function ReminderCard() {
  const { user } = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  const [activeAlerts, setActiveAlerts] = useState<Set<string>>(new Set());

  const userId = user?.id;

  const goalsQuery = useMemoFirebase(() => 
    userId ? query(collection(db, 'users', userId, 'goals'), where('status', '==', 'in-progress'), limit(3)) : null,
    [db, userId]
  );
  const { data: goals } = useCollection(goalsQuery);

  const activitiesQuery = useMemoFirebase(() => 
    userId ? query(collection(db, 'users', userId, 'diaryEntries'), where('diaryType', '==', 'activity-log'), limit(5)) : null,
    [db, userId]
  );
  const { data: activities } = useCollection(activitiesQuery);

  const achievement = useMemo(() => {
    const count = activeAlerts.size;
    if (count >= 3) return { icon: Trophy, color: 'text-amber-400', label: 'FOCO TOTAL' };
    if (count === 2) return { icon: Medal, color: 'text-yellow-400', label: 'VIGILANTE OURO' };
    if (count === 1) return { icon: Medal, color: 'text-slate-300', label: 'VIGILANTE PRATA' };
    return null;
  }, [activeAlerts]);

  const triggerAlert = useCallback((id: string, title: string) => {
    const audio = new Audio(ALERT_SOUND);
    audio.play().catch(() => console.log("Interação do usuário necessária para som"));

    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200]);
    }

    if ("Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification("UniLife IA: Lembrete", {
          body: `Hora de focar em: ${title}`,
        });
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission();
      }
    }

    toast({
      title: "Alerta Ativado!",
      description: `Sinal emitido para: ${title}`,
    });

    setActiveAlerts(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, [toast]);

  const todayActivities = (activities || []).filter(a => {
    const date = a.createdAt instanceof Timestamp ? a.createdAt.toDate() : new Date();
    return isToday(date);
  });

  return (
    <Card className="border-primary/20 bg-background/50 backdrop-blur-xl relative overflow-hidden w-full mx-auto max-w-full sm:max-w-4xl">
      {achievement && (
        <div className="absolute top-2 right-2 sm:top-4 sm:right-4 flex flex-col items-center animate-in slide-in-from-right duration-500 z-10">
          <achievement.icon className={cn("h-8 w-8 sm:h-12 sm:w-12 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]", achievement.color)} />
          <span className={cn("text-[6px] sm:text-[8px] font-bold mt-0.5 uppercase tracking-tighter", achievement.color)}>{achievement.label}</span>
        </div>
      )}

      <CardHeader className="p-4 sm:p-6">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            <CardTitle className="font-headline text-lg sm:text-xl">Lembretes & Alertas</CardTitle>
          </div>
          <Badge variant="outline" className="text-[8px] sm:text-[10px] border-primary/20 text-primary shrink-0">ATIVO</Badge>
        </div>
        <CardDescription className="text-[10px] sm:text-sm mt-1">Gerencie sinais táteis e sonoros para suas metas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6 pt-0">
        <div className="space-y-2 sm:space-y-3">
          <h4 className="flex items-center gap-2 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <Target className="h-3 w-3" /> Metas em Foco
          </h4>
          {goals && goals.length > 0 ? (
            goals.map(goal => (
              <div key={goal.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/20 border border-white/5 transition-colors">
                <div className="space-y-0.5 truncate flex-1 mr-2">
                  <p className="text-[11px] sm:text-sm font-bold truncate">{goal.name}</p>
                  <p className="text-[9px] sm:text-[10px] text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-2.5 w-2.5" /> Expira: {format(goal.endDate.toDate(), 'dd/MM')}
                  </p>
                </div>
                <Button 
                  size="sm" 
                  variant={activeAlerts.has(goal.id) ? "default" : "outline"}
                  className="h-7 sm:h-8 gap-1.5 text-[9px] sm:text-[10px] font-bold px-2 sm:px-3"
                  onClick={() => triggerAlert(goal.id, goal.name)}
                >
                  {activeAlerts.has(goal.id) ? <BellRing className="h-2.5 w-2.5 sm:h-3 w-3" /> : <Bell className="h-2.5 w-2.5 sm:h-3 w-3" />}
                  ALERTA
                </Button>
              </div>
            ))
          ) : (
            <p className="text-[10px] sm:text-xs text-muted-foreground italic text-center py-2">Nenhuma meta ativa.</p>
          )}
        </div>

        <div className="space-y-2 sm:space-y-3">
          <h4 className="flex items-center gap-2 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <Clock className="h-3 w-3" /> Atividades de Hoje
          </h4>
          {todayActivities.length > 0 ? (
            todayActivities.map(activity => (
              <div key={activity.id} className="flex items-center justify-between p-2.5 rounded-lg bg-primary/5 border border-primary/10">
                <div className="space-y-0.5 truncate flex-1 mr-2">
                  <p className="text-[11px] sm:text-sm font-medium truncate">{activity.data.description || activity.data.activityType}</p>
                  <div className="flex gap-1.5 items-center">
                    <Badge variant="secondary" className="text-[7px] sm:text-[8px] h-3.5 sm:h-4 px-1">{activity.data.activityType}</Badge>
                    <span className="text-[9px] sm:text-[10px] text-muted-foreground">{activity.data.startTime} - {activity.data.endTime}</span>
                  </div>
                </div>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className={cn("h-7 w-7 sm:h-8 sm:w-8 rounded-full", activeAlerts.has(activity.id) && "text-primary bg-primary/10")}
                  onClick={() => triggerAlert(activity.id, activity.data.description || 'Atividade')}
                >
                  <Zap className={cn("h-3 w-3 sm:h-4 w-4", activeAlerts.has(activity.id) && "fill-primary")} />
                </Button>
              </div>
            ))
          ) : (
            <div className="p-3 rounded-lg border border-dashed text-center">
              <p className="text-[10px] sm:text-xs text-muted-foreground">Registre atividades hoje.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}