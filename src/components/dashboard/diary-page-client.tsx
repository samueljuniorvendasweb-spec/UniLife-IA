'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { type DiaryFormConfig, type FormFieldConfig } from '@/lib/forms';
import { useAuth } from '@/context/auth-provider';
import { useFirestore, useCollection, useMemoFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  deleteDoc,
  doc,
  Timestamp,
  limit,
} from 'firebase/firestore';
import { useState, useEffect, useMemo } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Trash2, ShieldX } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { usePlan } from '@/hooks/use-plan';
import { Checkbox } from '@/components/ui/checkbox';

interface DiaryPageClientProps {
  config: DiaryFormConfig;
  children?: React.ReactNode;
}

export function DiaryPageClient({ config, children }: DiaryPageClientProps) {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const db = useFirestore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { canAddEntry, recordEntry } = usePlan();
  
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const form = useForm({
    resolver: zodResolver(config.schema),
    defaultValues: config.fields.reduce((acc, field) => ({ 
      ...acc, 
      [field.name]: field.type === 'weekdays' ? [] : '' 
    }), {}),
  });

  const entriesQuery = useMemoFirebase(() => {
    if (!isMounted || authLoading || !user?.id || !db) return null;
    return query(
      collection(db, 'users', user.id, 'diaryEntries'),
      where('diaryType', '==', config.diaryType),
      limit(50)
    );
  }, [user?.id, db, config.diaryType, authLoading, isMounted]);

  const { data: entries, error: entriesError, isLoading: isLoadingEntries } = useCollection(entriesQuery);

  const sortedEntries = useMemo(() => {
    if (!entries) return [];
    return [...entries].sort((a, b) => {
        const timeA = a.createdAt instanceof Timestamp ? a.createdAt.toMillis() : 0;
        const timeB = b.createdAt instanceof Timestamp ? b.createdAt.toMillis() : 0;
        return timeB - timeA;
    });
  }, [entries]);

  const onSubmit = (values: any) => {
    if (!user || !db) return;
    
    if (!canAddEntry(config.diaryType)) {
        toast({
            variant: 'destructive',
            title: 'Limite Atingido',
            description: 'Você já adicionou uma entrada para este diário hoje.',
        });
        return;
    }
    
    setIsSubmitting(true);
    const diaryCollection = collection(db, 'users', user.id, 'diaryEntries');
    
    const dataToSave = {
      userId: user.id,
      diaryType: config.diaryType,
      createdAt: serverTimestamp(),
      data: values,
    };

    addDoc(diaryCollection, dataToSave)
      .then(async () => {
        await recordEntry(config.diaryType);
        toast({
          title: 'Entrada Salva',
          description: 'Seu diário foi atualizado com sucesso.',
        });
        form.reset();
      })
      .catch((error) => {
        const contextualError = new FirestorePermissionError({
            operation: 'create',
            path: `${diaryCollection.path}/<auto-id>`,
            requestResourceData: dataToSave,
        });
        errorEmitter.emit('permission-error', contextualError);
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  };

  const handleDelete = (entryId: string) => {
    if (!user || !db) return;
    const docToDelete = doc(db, 'users', user.id, 'diaryEntries', entryId);

    deleteDoc(docToDelete)
        .then(() => {
            toast({
                title: 'Entrada Excluída',
                description: 'A entrada do diário foi removida.'
            });
        })
        .catch((error) => {
            const contextualError = new FirestorePermissionError({
              operation: 'delete',
              path: docToDelete.path,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
  }

  const renderField = (fieldConfig: FormFieldConfig) => {
    return (
      <FormField
        key={fieldConfig.name}
        control={form.control}
        name={fieldConfig.name}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{fieldConfig.label}</FormLabel>
            <FormControl>
              <div>
                {fieldConfig.type === 'textarea' && <Textarea placeholder={fieldConfig.placeholder} {...field} />}
                {(fieldConfig.type === 'text' || fieldConfig.type === 'number' || fieldConfig.type === 'time') && <Input type={fieldConfig.type} placeholder={fieldConfig.placeholder} {...field} />}
                {fieldConfig.type === 'select' && (
                  <Select onValueChange={field.onChange} value={field.value || undefined}>
                    <SelectTrigger>
                      <SelectValue placeholder={fieldConfig.placeholder || 'Selecione uma opção'} />
                    </SelectTrigger>
                    <SelectContent>
                      {fieldConfig.options?.map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {fieldConfig.type === 'slider' && (
                  <div className="flex items-center gap-4 pt-2">
                     <Slider
                        defaultValue={[Math.round(((fieldConfig.min ?? 1) + (fieldConfig.max ?? 5)) / 2)]}
                        min={fieldConfig.min ?? 1}
                        max={fieldConfig.max ?? 5}
                        step={1}
                        onValueChange={(value) => field.onChange(value[0])}
                        value={field.value ? [field.value] : undefined}
                    />
                    <span className="w-8 text-center font-bold">{field.value ?? Math.round(((fieldConfig.min ?? 1) + (fieldConfig.max ?? 5)) / 2)}</span>
                  </div>
                )}
                {fieldConfig.type === 'weekdays' && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
                    {[
                      { value: 'sun', label: 'Dom' },
                      { value: 'mon', label: 'Seg' },
                      { value: 'tue', label: 'Ter' },
                      { value: 'wed', label: 'Qua' },
                      { value: 'thu', label: 'Qui' },
                      { value: 'fri', label: 'Sex' },
                      { value: 'sat', label: 'Sáb' },
                    ].map((day) => (
                      <div key={day.value} className="flex items-center space-x-2">
                        <Checkbox
                          id={`${field.name}-${day.value}`}
                          checked={field.value?.includes(day.value)}
                          onCheckedChange={(checked) => {
                            const currentValue = Array.isArray(field.value) ? field.value : [];
                            const newValue = checked
                              ? [...currentValue, day.value]
                              : currentValue.filter((value: string) => value !== day.value);
                            field.onChange(newValue);
                          }}
                        />
                        <label
                          htmlFor={`${field.name}-${day.value}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {day.label}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </FormControl>
            {fieldConfig.description && <FormDescription>{fieldConfig.description}</FormDescription>}
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };
  
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 flex flex-col items-center sm:items-start text-center sm:text-left">
        <h2 className="text-3xl font-bold tracking-tight font-headline">{config.title}</h2>
        <p className="text-muted-foreground max-w-2xl">{config.description}</p>

        <div className="w-full text-left">
          {children}
        </div>
        
        <div className="grid gap-8 md:grid-cols-3 w-full text-left">
            <div className="md:col-span-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Nova Entrada</CardTitle>
                        <CardDescription>Preencha o formulário para adicionar uma nova entrada para hoje.</CardDescription>
                    </CardHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)}>
                            <CardContent className="space-y-4">
                                {config.fields.map(renderField)}
                            </CardContent>
                            <CardFooter>
                                <Button type="submit" disabled={isSubmitting || !canAddEntry(config.diaryType)}>
                                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Salvar Entrada
                                </Button>
                            </CardFooter>
                        </form>
                    </Form>
                </Card>
            </div>
            <div className="md:col-span-1">
                <Card>
                    <CardHeader>
                        <CardTitle>Entradas Recentes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-[400px] w-full">
                           {isLoadingEntries ? (
                                <div className="flex h-full items-center justify-center">
                                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                </div>
                            ) : entriesError ? (
                                <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                                    <ShieldX className="h-10 w-10 text-destructive mb-2" />
                                    <p className="font-semibold text-destructive">Erro ao Carregar Entradas</p>
                                    <p className="text-sm text-muted-foreground">
                                        Não foi possível buscar seus registros. Verifique suas permissões ou tente novamente mais tarde.
                                    </p>
                                </div>
                            ) : sortedEntries.length > 0 ? (
                                <div className="space-y-4">
                                    {sortedEntries.map(entry => (
                                        <div key={entry.id} className="group relative rounded-md border p-4 text-sm">
                                            <Button variant="ghost" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => handleDelete(entry.id)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                            <p className="font-semibold">
                                                {entry.createdAt instanceof Timestamp ? format(entry.createdAt.toDate(), 'PPP', { locale: ptBR }) : 'Agora mesmo'}
                                            </p>
                                            <div className="mt-2 space-y-1 text-muted-foreground">
                                                {Object.entries(entry.data).map(([key, value]) => {
                                                  if (!value || (Array.isArray(value) && value.length === 0)) return null;
                                                  const fieldConfig = config.fields.find(f => f.name === key);
                                                  const label = fieldConfig?.label || key;
                                                  let displayValue = String(value);

                                                  if (fieldConfig?.type === 'select' && fieldConfig.options) {
                                                    displayValue = fieldConfig.options.find(o => o.value === value)?.label || String(value);
                                                  }

                                                  if (fieldConfig?.type === 'weekdays' && Array.isArray(value)) {
                                                    const dayMap: Record<string, string> = {
                                                      sun: 'Dom', mon: 'Seg', tue: 'Ter', wed: 'Qua', thu: 'Qui', fri: 'Sex', sat: 'Sáb'
                                                    };
                                                    displayValue = value.map(d => dayMap[d] || d).join(', ');
                                                  }

                                                  return (
                                                    <p key={key}>
                                                      <span className="font-medium text-foreground">{label}:</span> {displayValue}
                                                    </p>
                                                  )
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex h-full items-center justify-center">
                                    <p className="text-muted-foreground">Nenhuma entrada registrada ainda.</p>
                                </div>
                            )}
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>
        </div>
    </div>
  );
}