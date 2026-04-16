'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '@/context/auth-provider';
import { useFirestore, useCollection, useMemoFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { addDays, format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { goalSchema, type GoalSchema } from '@/lib/schemas';
import type { Goal } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';

import {
  Target,
  PlusCircle,
  Smile,
  Frown,
  Meh,
  Flame,
  Wind,
  Loader2,
  MoreHorizontal,
  Edit,
  Trash2,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Flag,
} from 'lucide-react';

const termMap = {
  short: { label: 'Curto Prazo', className: 'bg-sky-500/20 text-sky-400 border-sky-500/30' },
  medium: { label: 'Médio Prazo', className: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  long: { label: 'Longo Prazo', className: 'bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30' },
};

const statusMap: Record<Goal['status'], { label: string; icon: React.ElementType }> = {
  'not-started': { label: 'Não Iniciada', icon: PlayCircle },
  'in-progress': { label: 'Em Progresso', icon: Loader2 },
  completed: { label: 'Concluída', icon: CheckCircle2 },
  stopped: { label: 'Parada', icon: PauseCircle },
};

const feelingMap: Record<NonNullable<Goal['feeling']>, { label: string; icon: React.ElementType }> = {
  happy: { label: 'Feliz', icon: Smile },
  anxious: { label: 'Ansioso', icon: Frown },
  motivated: { label: 'Motivado', icon: Flame },
  overwhelmed: { label: 'Sobrecarrado', icon: Wind },
  neutral: { label: 'Neutro', icon: Meh },
};


function GoalCard({
  goal,
  onStatusChange,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  onStatusChange: (goalId: string, status: Goal['status']) => void;
  onEdit: (goal: Goal) => void;
  onDelete: (goalId: string) => void;
}) {
  const { name, objective, term, status, feeling, startDate, endDate } = goal;
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  const progress = useMemo(() => {
    if (!now) return 0;
    const totalDuration = differenceInDays(endDate.toDate(), startDate.toDate());
    const elapsedDuration = differenceInDays(now, startDate.toDate());
    return totalDuration > 0 ? Math.max(0, Math.min(100, (elapsedDuration / totalDuration) * 100)) : 0;
  }, [now, startDate, endDate]);

  const FeelingIcon = feeling ? feelingMap[feeling]?.icon : null;

  return (
    <Card className="flex flex-col">
      <CardHeader className="p-4 sm:p-6">
        <div className="flex items-start justify-between">
          <div className="text-center sm:text-left w-full sm:w-auto">
            <CardTitle className="font-headline text-sm sm:text-lg">{name}</CardTitle>
            <div className={cn('mt-1 inline-block rounded-full px-2 py-0.5 text-[9px] sm:text-xs font-semibold', termMap[term].className)}>
              {termMap[term].label}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(goal)}>
                <Edit className="mr-2 h-4 w-4" /> Editar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDelete(goal.id)} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <CardDescription className="pt-2 text-[10px] sm:text-sm text-center sm:text-left">{objective}</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow space-y-4 px-4 sm:px-6">
        <div>
          <Label className="text-[9px] sm:text-xs text-center sm:text-left block mb-1">Progresso no Tempo</Label>
          <Progress value={progress} className="h-1.5 sm:h-2" />
          <div className="flex justify-between text-[9px] sm:text-xs text-muted-foreground mt-1" suppressHydrationWarning>
            <span>{format(startDate.toDate(), 'dd/MM/yy')}</span>
            <span>{format(endDate.toDate(), 'dd/MM/yy')}</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex-col items-center sm:items-start gap-3 p-4 sm:p-6">
        <div className="w-full">
          <Label htmlFor={`status-${goal.id}`} className="text-[9px] sm:text-xs text-center sm:text-left block mb-1">Status</Label>
          <Select defaultValue={status} onValueChange={(value) => onStatusChange(goal.id, value as Goal['status'])}>
            <SelectTrigger id={`status-${goal.id}`} className="h-8 text-[10px] sm:text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(statusMap).map(([key, { label, icon: Icon }]) => (
                <SelectItem key={key} value={key} className="text-xs">
                  <div className="flex items-center gap-2">
                    <Icon className={cn('h-3 w-3 sm:h-3.5 sm:w-3.5', key === 'in-progress' && 'animate-spin')} /> {label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {FeelingIcon && (
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <FeelingIcon className="h-3 w-3" />
            <span>Sentimento: {feelingMap[feeling!].label}</span>
          </div>
        )}
      </CardFooter>
    </Card>
  );
}

function GoalFormDialog({
  open,
  onOpenChange,
  goalToEdit,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goalToEdit: Goal | null;
  onSave: (data: GoalSchema, goalId: string | null) => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<GoalSchema>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: '',
      objective: '',
      term: 'short',
      status: 'not-started',
      startDate: new Date(),
      endDate: addDays(new Date(), 7),
      feeling: 'motivated',
    },
  });

  useEffect(() => {
    if (goalToEdit) {
      form.reset({
        name: goalToEdit.name,
        objective: goalToEdit.objective,
        term: goalToEdit.term,
        status: goalToEdit.status,
        startDate: goalToEdit.startDate.toDate(),
        endDate: goalToEdit.endDate.toDate(),
        feeling: goalToEdit.feeling || 'neutral',
      });
    } else {
      form.reset({
        name: '',
        objective: '',
        term: 'short',
        status: 'not-started',
        startDate: new Date(),
        endDate: addDays(new Date(), 7),
        feeling: 'motivated',
      });
    }
  }, [goalToEdit, form]);

  const handleSubmit = async (data: GoalSchema) => {
    setIsSubmitting(true);
    await onSave(data, goalToEdit?.id || null);
    setIsSubmitting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] max-w-[95vw] rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">{goalToEdit ? 'Editar Meta' : 'Criar Nova Meta'}</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">Defina um objetivo claro e um prazo para alcançá-lo.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Nome da Meta</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Aprender a programar em React" {...field} value={field.value ?? ""} className="text-xs h-9" />
                  </FormControl>
                  <FormMessage className="text-[10px]" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="objective"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Objetivo</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Ex: Criar meu primeiro projeto pessoal para o portfólio." {...field} value={field.value ?? ""} className="text-xs min-h-[80px]" />
                  </FormControl>
                  <FormMessage className="text-[10px]" />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="term"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel className="text-xs">Prazo</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                        <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        {Object.entries(termMap).map(([key, { label }]) => (
                            <SelectItem key={key} value={key} className="text-xs">{label}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                    <FormMessage className="text-[10px]" />
                    </FormItem>
                )}
                />
                 <FormField
                    control={form.control}
                    name="feeling"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel className="text-xs">Sentimento</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent>
                            {Object.entries(feelingMap).map(([key, { label }]) => (
                                <SelectItem key={key} value={key} className="text-xs">{label}</SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage className="text-[10px]" />
                        </FormItem>
                    )}
                    />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Início</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        className="h-9 text-xs"
                        value={field.value ? format(field.value, 'yyyy-MM-dd') : ''}
                        onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value + 'T00:00:00') : null)}
                      />
                    </FormControl>
                    <FormMessage className="text-[10px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Fim</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        className="h-9 text-xs"
                        value={field.value ? format(field.value, 'yyyy-MM-dd') : ''}
                        onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value + 'T00:00:00') : null)}
                      />
                    </FormControl>
                    <FormMessage className="text-[10px]" />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="submit" disabled={isSubmitting} className="w-full text-xs h-9 font-bold">
                {isSubmitting && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                Salvar Meta
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function GoalsPage() {
  const { user, loading: authLoading } = useAuth();
  const db = useFirestore();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<Goal | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const userId = user?.id;
  const goalsQuery = useMemoFirebase(
    () => (isMounted && !authLoading && userId ? collection(db, 'users', userId, 'goals') : null),
    [userId, db, authLoading, isMounted]
  );
  const { data: goals, isLoading } = useCollection<Goal>(goalsQuery);

  const groupedGoals = useMemo(() => {
    const groups: { short: Goal[]; medium: Goal[]; long: Goal[] } = { short: [], medium: [], long: [] };
    if (!goals) return groups;
    return goals.reduce((acc, goal) => {
      acc[goal.term].push(goal);
      return acc;
    }, groups);
  }, [goals]);

  const handleOpenDialog = (goal: Goal | null = null) => {
    setGoalToEdit(goal);
    setIsDialogOpen(true);
  };

  const handleSaveGoal = async (data: GoalSchema, goalId: string | null) => {
    if (!userId || !db) return;

    const goalData = {
      userId: userId,
      name: data.name,
      objective: data.objective,
      term: data.term,
      status: data.status,
      feeling: data.feeling,
      startDate: data.startDate,
      endDate: data.endDate,
      createdAt: goalId ? undefined : serverTimestamp(),
    };
    
    const cleanedGoalData = Object.fromEntries(Object.entries(goalData).filter(([, v]) => v !== undefined));

    try {
      if (goalId) {
        const goalRef = doc(db, 'users', userId, 'goals', goalId);
        await updateDoc(goalRef, cleanedGoalData);
        toast({ title: 'Meta atualizada com sucesso!' });
      } else {
        const goalsCollection = collection(db, 'users', userId, 'goals');
        await addDoc(goalsCollection, cleanedGoalData);
        toast({ title: 'Meta criada com sucesso!' });
      }
    } catch (error) {
        console.error('Erro ao salvar meta:', error);
        const contextualError = new FirestorePermissionError({
            operation: goalId ? 'update' : 'create',
            path: goalId ? `users/${userId}/goals/${goalId}` : `users/${userId}/goals/<auto-id>`,
            requestResourceData: cleanedGoalData
        });
        errorEmitter.emit('permission-error', contextualError);
    }
  };

  const handleStatusChange = async (goalId: string, status: Goal['status']) => {
    if (!userId || !db) return;
    const goalRef = doc(db, 'users', userId, 'goals', goalId);
    const updateData = { status };
    try {
      await updateDoc(goalRef, updateData);
      toast({ title: 'Status da meta atualizado!' });
    } catch (error) {
        console.error('Erro ao atualizar status:', error);
        const contextualError = new FirestorePermissionError({
            operation: 'update',
            path: goalRef.path,
            requestResourceData: updateData
        });
        errorEmitter.emit('permission-error', contextualError);
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    if (!userId || !db) return;
    const goalRef = doc(db, 'users', userId, 'goals', goalId);
    try {
      await deleteDoc(goalRef);
      toast({ title: 'Meta excluída com sucesso.' });
    } catch (error) {
      console.error('Erro ao excluir meta:', error);
      const contextualError = new FirestorePermissionError({
        operation: 'delete',
        path: goalRef.path,
      });
      errorEmitter.emit('permission-error', contextualError);
    }
  };

  return (
    <>
      <div className="flex-1 space-y-4 sm:space-y-6 p-4 md:p-8 pt-6 max-w-full overflow-x-hidden">
        <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <div className="space-y-0.5">
            <h2 className="text-lg sm:text-3xl font-bold tracking-tight font-headline">Minhas Metas</h2>
            <p className="text-[9px] sm:text-base text-muted-foreground">Defina, acompanhe e conquiste seus objetivos.</p>
          </div>
          <Button onClick={() => handleOpenDialog()} size="sm" className="w-full sm:w-auto font-bold shadow-lg shadow-primary/20 h-8 sm:h-10 text-[9px] sm:text-sm">
            <PlusCircle className="mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4" />
            Nova Meta
          </Button>
        </div>

        <Tabs defaultValue="short" className="space-y-4 sm:space-y-6">
          <div className="flex justify-center sm:justify-start">
            <TabsList className="w-full sm:w-auto bg-muted/20 p-1 border border-white/5 h-8 sm:h-10">
              {Object.entries(termMap).map(([key, { label }]) => (
                <TabsTrigger key={key} value={key} className="flex-1 sm:flex-none text-[8px] sm:text-xs font-bold uppercase tracking-widest px-1 sm:px-4">
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {Object.entries(groupedGoals).map(([term, termGoals]) => (
            <TabsContent key={term} value={term} className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
              {isLoading && (
                <div className="flex h-40 items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              )}
              {!isLoading && termGoals.length === 0 ? (
                 <Alert className="border-dashed bg-muted/10 text-center flex flex-col items-center justify-center p-6 sm:p-4">
                    <Flag className="h-5 w-5 mb-2 sm:mb-0 sm:mr-3" />
                    <div className="flex flex-col items-center sm:items-start">
                        <AlertTitle className="text-xs sm:text-base">Nenhuma meta de {termMap[term as keyof typeof termMap].label}</AlertTitle>
                        <AlertDescription className="text-[10px] sm:text-sm">
                            Que tal adicionar sua primeira meta agora?
                        </AlertDescription>
                    </div>
                </Alert>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {termGoals.map(goal => (
                        <GoalCard 
                            key={goal.id} 
                            goal={goal}
                            onStatusChange={handleStatusChange}
                            onEdit={handleOpenDialog}
                            onDelete={handleDeleteGoal}
                        />
                    ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
      <GoalFormDialog 
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        goalToEdit={goalToEdit}
        onSave={handleSaveGoal}
      />
    </>
  );
}