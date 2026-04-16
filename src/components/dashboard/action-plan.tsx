'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { ListTodo, CheckCircle2, Medal, Trophy, Trash2 } from 'lucide-react';
import type { ActionTask } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ActionPlanProps {
  tasks: ActionTask[];
  userId: string;
}

export function ActionPlan({ tasks, userId }: ActionPlanProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const [localTasks, setLocalTasks] = useState(tasks);

  const uniqueTasks = useMemo(() => {
    const normalize = (t: string) => t.toLowerCase().trim().replace(/[.]+$/, '');
    const seen = new Set();
    return tasks.filter(task => {
      const normalized = normalize(task.text);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
  }, [tasks]);

  useEffect(() => {
    setLocalTasks(uniqueTasks);
  }, [uniqueTasks]);

  const completionStats = useMemo(() => {
    if (localTasks.length === 0) return { percent: 0, count: 0 };
    const completed = localTasks.filter(t => t.completed).length;
    return {
      percent: (completed / localTasks.length) * 100,
      count: completed
    };
  }, [localTasks]);

  // Lógica de Conquistas: Plano de Ação
  const achievement = useMemo(() => {
    const { percent } = completionStats;
    if (localTasks.length === 0) return null;
    if (percent === 100) return { icon: Trophy, color: 'text-amber-400', label: 'CAMPEÃO DO DIA' };
    if (percent >= 90) return { icon: Medal, color: 'text-yellow-400', label: 'OURO' };
    if (percent >= 75) return { icon: Medal, color: 'text-slate-300', label: 'PRATA' };
    if (percent >= 50) return { icon: Medal, color: 'text-orange-600', label: 'BRONZE' };
    return null;
  }, [completionStats, localTasks.length]);

  const handleTaskToggle = (taskId: string, completed: boolean) => {
    if (!userId || !db) return;

    const originalTasks = localTasks;
    const updatedTasks = localTasks.map((task) =>
      task.id === taskId ? { ...task, completed } : task
    );
    setLocalTasks(updatedTasks);

    const taskRef = doc(db, 'users', userId, 'actionTasks', taskId);
    const dataToUpdate = { completed };

    updateDoc(taskRef, dataToUpdate)
      .catch((error) => {
        console.error('Falha ao atualizar tarefa:', error);
        setLocalTasks(originalTasks);
        
        const contextualError = new FirestorePermissionError({
            operation: 'update',
            path: taskRef.path,
            requestResourceData: dataToUpdate,
        });
        errorEmitter.emit('permission-error', contextualError);
      });
  };

  const handleTaskDelete = (taskId: string) => {
    if (!userId || !db) return;

    const originalTasks = localTasks;
    setLocalTasks(localTasks.filter(t => t.id !== taskId));

    const taskRef = doc(db, 'users', userId, 'actionTasks', taskId);

    deleteDoc(taskRef)
      .then(() => {
        toast({ title: 'Tarefa removida com sucesso' });
      })
      .catch((error) => {
        console.error('Falha ao remover tarefa:', error);
        setLocalTasks(originalTasks);
        
        const contextualError = new FirestorePermissionError({
            operation: 'delete',
            path: taskRef.path,
        });
        errorEmitter.emit('permission-error', contextualError);
      });
  };

  const pendingTasks = localTasks.filter(t => !t.completed);
  const allTasksCompleted = localTasks.length > 0 && pendingTasks.length === 0;

  return (
    <Card className="h-full relative overflow-hidden w-full">
      {/* Medalha / Troféu no canto superior direito */}
      {achievement && (
        <div className="absolute top-4 right-4 flex flex-col items-center animate-in fade-in zoom-in duration-700 z-10">
          <achievement.icon className={cn("h-12 w-12 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]", achievement.color)} />
          <span className={cn("text-[8px] font-bold mt-1 uppercase tracking-tighter", achievement.color)}>{achievement.label}</span>
        </div>
      )}

      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <ListTodo />
          Plano de Ação de Hoje
        </CardTitle>
        <CardDescription>
          Suas tarefas personalizadas para um dia melhor.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {localTasks.length > 0 ? (
          <div className="space-y-4">
            {localTasks.map((task) => (
              <div key={task.id} className="flex items-center group">
                <div className="flex items-center space-x-3 flex-1">
                  <Checkbox
                    id={task.id}
                    checked={task.completed}
                    onCheckedChange={(checked) =>
                      handleTaskToggle(task.id, !!checked)
                    }
                  />
                  <Label
                    htmlFor={task.id}
                    className={cn(
                      "flex-1 text-sm transition-all cursor-pointer",
                      task.completed ? 'text-muted-foreground line-through' : ''
                    )}
                  >
                    {task.text}
                  </Label>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleTaskDelete(task.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {allTasksCompleted && (
                 <div className="mt-6 flex flex-col items-center justify-center rounded-lg bg-primary/10 p-6 text-center text-primary border border-primary/20">
                    <CheckCircle2 className="h-12 w-12 animate-bounce" />
                    <p className="mt-2 text-lg font-semibold">Parabéns!</p>
                    <p className="mt-1 text-sm text-primary/80">Você completou todas as suas tarefas de hoje.</p>
                </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 text-center">
            <p className="text-muted-foreground">
              Nenhum plano de ação gerado ainda.
            </p>
            <p className="text-sm text-muted-foreground">
              Clique em "Sincronizar" para obter suas tarefas personalizadas.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
