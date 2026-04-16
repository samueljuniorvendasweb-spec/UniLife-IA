'use client';

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-provider';
import { ADMIN_MASTER_EMAIL } from '@/lib/constants';
import { useAppConfig, type AppConfig } from '@/hooks/use-app-config';
import { collection, Timestamp, query, orderBy, where, doc, setDoc, addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useCollection, errorEmitter, FirestorePermissionError } from '@/firebase';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { type ChatKeyword as KeywordSchema, ChatKeywordSchema } from '@/lib/schemas';
import { format, differenceInDays, isAfter, subDays, startOfDay, eachDayOfInterval, isSameDay, eachMonthOfInterval, eachYearOfInterval, startOfMonth, startOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  backupKnowledgeBaseAdmin,
  checkProductionReady,
} from '@/ai/flows/admin-flow';

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Loader2, Edit, Trash2, PlusCircle, TrendingDown, Wallet, Cpu, Server, Search, DollarSign, Library, FileText, MessageSquare, Activity, Database, Smartphone, Image as ImageIcon, Layout as LayoutIcon, Globe, Users, Zap, TrendingUp, Target, Ghost, AlertCircle, PieChart, BarChart3, ArrowUpRight, ArrowDownRight, ShieldCheck, HeartPulse, Download, Filter, Calendar, Settings2, Cloud, Globe2, Eye, X, ArrowRight, Rocket, Signal, Battery, Wifi, Home as HomeIcon, LayoutGrid, CheckCircle2, ShieldAlert, Info, Scale, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn, serializeFirestoreData } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid, Legend, Line } from 'recharts';
import { Icons } from '@/components/shared/icons';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

type ChatKeyword = KeywordSchema & { id: string; author?: string; createdAt?: any; _isPending?: boolean };
type DashboardDiagnostic = { id: string; topico: string; diagnostico: string; ajuda: string; evolucao: string; author?: string; createdAt?: any; _isPending?: boolean };
type GeneralKnowledge = { id: string; title: string; content: string; author?: string; createdAt?: any; _isPending?: boolean };

const MASTER_UID = "Af9Sukv2w7Yv3XzL9p6qR4mB1";

const SYSTEM_TOPICS = [
  { value: 'saude', label: 'Saúde' },
  { value: 'bem_estar', label: 'Bem-estar' },
  { value: 'financas', label: 'Finanças' },
  { value: 'carreira', label: 'Carreira' },
  { value: 'Conversacional', label: 'Conversacional' },
  { value: 'Ambiguidade', label: 'Ambiguidade' },
];

function KeywordFormDialog({
  open,
  onOpenChange,
  keywordToEdit,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  keywordToEdit: ChatKeyword | null;
  onSave: (data: KeywordSchema, keywordId: string | null) => Promise<void>;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<KeywordSchema>({
    resolver: zodResolver(ChatKeywordSchema),
  });

  useEffect(() => {
    if (keywordToEdit) {
      form.reset(keywordToEdit);
    } else {
      form.reset({
        palavra_chave: '',
        topico: '',
        grau: 5,
        resposta: '',
        prevencao: '',
        cura: '',
        ajuda: '',
        diagnostico: '',
        evolucao: '',
      });
    }
  }, [keywordToEdit, form]);

  const handleSubmit = async (data: KeywordSchema) => {
    setIsSubmitting(true);
    try {
        await onSave(data, keywordToEdit?.id || null);
        onOpenChange(false);
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] flex flex-col sm:max-w-[600px] border-primary/20 bg-background/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle>{keywordToEdit ? 'Editar' : 'Adicionar'} Palavra-Chave</DialogTitle>
          <DialogDescription>
            Defina como o assistente deve reagir a termos específicos.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-grow overflow-y-auto pr-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-2">
              <FormField name="palavra_chave" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Palavra-Chave</FormLabel>
                  <FormControl><Input {...field} value={field.value ?? ""} placeholder="Ex: dor de cabeça" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField name="topico" control={form.control} render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tópico</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o pilar" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SYSTEM_TOPICS.map(topic => (
                          <SelectItem key={topic.value} value={topic.value}>{topic.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField name="grau" control={form.control} render={({ field }) => (
                  <FormItem>
                    <FormLabel>Grau (1-10)</FormLabel>
                    <FormControl><Input type="number" {...field} value={field.value ?? ""} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField name="resposta" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Resposta da IA</FormLabel>
                  <FormControl><Textarea {...field} value={field.value ?? ""} placeholder="O que o bot deve responder..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <Separator className="my-4 opacity-20" />
              <p className="text-[10px] font-bold uppercase text-primary/60 tracking-widest">Metadados de Suporte</p>
              <FormField name="prevencao" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Prevenção</FormLabel>
                  <FormControl><Textarea {...field} value={field.value ?? ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField name="cura" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Cura/Manejo</FormLabel>
                  <FormControl><Textarea {...field} value={field.value ?? ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="pt-4 sticky bottom-0 bg-background/80 backdrop-blur-md pb-2">
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Conhecimento
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DiagnosticFormDialog({
  open,
  onOpenChange,
  diagnosticToEdit,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  diagnosticToEdit: DashboardDiagnostic | null;
  onSave: (data: Omit<DashboardDiagnostic, 'id'>, id: string | null) => Promise<void>;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<Omit<DashboardDiagnostic, 'id'>>();

  useEffect(() => {
    if (diagnosticToEdit) {
      form.reset(diagnosticToEdit);
    } else {
      form.reset({
        topico: '',
        diagnostico: '',
        ajuda: '',
        evolucao: '',
      });
    }
  }, [diagnosticToEdit, form]);

  const handleSubmit = async (data: Omit<DashboardDiagnostic, 'id'>) => {
    setIsSubmitting(true);
    try {
        await onSave(data, diagnosticToEdit?.id || null);
        onOpenChange(false);
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] flex flex-col sm:max-w-[600px] border-primary/20 bg-background/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle>{diagnosticToEdit ? 'Editar' : 'Adicionar'} Diagnóstico</DialogTitle>
          <DialogDescription>
            Texto clínico exibido nos cards do Dashboard.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-grow overflow-y-auto pr-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-2">
              <FormField name="topico" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Pilar Associado</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o pilar" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SYSTEM_TOPICS.filter(t => !['Conversacional', 'Ambiguidade'].includes(t.value)).map(topic => (
                        <SelectItem key={topic.value} value={topic.label}>{topic.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField name="diagnostico" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Texto do Diagnóstico</FormLabel>
                  <FormControl><Textarea {...field} value={field.value ?? ""} placeholder="Descrição técnica do estado..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField name="ajuda" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Sugestões de Ajuda</FormLabel>
                  <FormControl><Textarea {...field} value={field.value ?? ""} placeholder="Passos práticos para o usuário..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField name="evolucao" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Evolução Esperada</FormLabel>
                  <FormControl><Textarea {...field} value={field.value ?? ""} placeholder="Resultado previsto..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="pt-4 sticky bottom-0 bg-background/80 backdrop-blur-md pb-2">
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Diagnóstico
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function GeneralKnowledgeDialog({
  open,
  onOpenChange,
  knowledgeToEdit,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  knowledgeToEdit: GeneralKnowledge | null;
  onSave: (data: { title: string; content: string }, id: string | null) => Promise<void>;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm({
    defaultValues: { title: '', content: '' }
  });

  useEffect(() => {
    if (knowledgeToEdit) {
      form.reset({ title: knowledgeToEdit.title, content: knowledgeToEdit.content });
    } else {
      form.reset({ title: '', content: '' });
    }
  }, [knowledgeToEdit, form]);

  const handleSubmit = async (data: { title: string; content: string }) => {
    setIsSubmitting(true);
    try {
        await onSave(data, knowledgeToEdit?.id || null);
        onOpenChange(false);
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] flex flex-col sm:max-w-[700px] border-primary/20 bg-background/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle>{knowledgeToEdit ? 'Editar' : 'Adicionar'} Documento</DialogTitle>
          <DialogDescription>
            Contexto expandido para o motor de IA.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-grow overflow-y-auto pr-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-2">
              <FormField name="title" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl><Input {...field} placeholder="Ex: Protocolo de Saúde Mental" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField name="content" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Conteúdo</FormLabel>
                  <FormControl><Textarea {...field} className="min-h-[350px]" placeholder="Conteúdo textual de referência..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="pt-4 sticky bottom-0 bg-background/80 backdrop-blur-md pb-2">
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Documento
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MobilePreview({ config }: { config: Partial<AppConfig> }) {
  const [viewMode, setViewMode] = useState<'cms' | 'live'>('cms');

  return (
    <div className="relative w-[280px] sm:w-[320px] h-[580px] sm:h-[650px] bg-black rounded-[2.5rem] sm:rounded-[3rem] border-[8px] sm:border-[10px] border-[#1a1a1a] overflow-hidden shadow-2xl mx-auto flex flex-col ring-4 ring-white/5 select-none transition-all duration-500 hover:scale-[1.01] shrink-0 box-border">
      <div className="absolute top-0 w-full h-6 flex justify-center items-center z-[60] pointer-events-none">
        <div className="w-16 sm:w-20 h-3 sm:h-4 bg-black rounded-b-2xl absolute left-1/2 -translate-x-1/2 top-0 pointer-events-auto shadow-inner" />
      </div>
      
      <div className="flex-1 overflow-hidden bg-white relative pt-0 pb-0 scrollbar-hide">
        {viewMode === 'cms' ? (
          <div className="h-full overflow-y-auto scrollbar-hide bg-white relative">
            {config.landingHeroImage && (
              <div className="absolute inset-0 z-0 h-full w-full pointer-events-none">
                <img src={config.landingHeroImage} className="h-full w-full object-cover opacity-100" />
                <div className="absolute inset-0 bg-black/5" />
              </div>
            )}

            <div className="relative z-10 flex flex-col items-center text-center p-4 pt-12 sm:pt-16 min-h-full">
              <div className="mb-4 sm:mb-6 filter drop-shadow-[0_10px_30px_rgba(0,0,0,0.8)]">
                {config.logoUrl ? (
                  <img src={config.logoUrl} className="h-24 sm:h-32 w-auto object-contain" />
                ) : (
                  <Icons.logo className="h-24 w-24 text-primary" />
                )}
              </div>

              <h1 className="font-headline text-lg sm:text-2xl font-bold tracking-tight text-primary uppercase drop-shadow-[0_5px_20px_rgba(0,0,0,1)] leading-tight">
                {config.landingHeroTitle}
              </h1>
              
              <p className="mt-2 text-[9px] sm:text-[10px] text-white font-bold italic drop-shadow-[0_4px_15px_rgba(0,0,0,1)] px-2">
                {config.landingHeroSubtitle}
              </p>

              <div className="mt-6 flex flex-col gap-2 w-full px-4">
                <Button size="sm" className="w-full h-9 text-[10px] rounded-full font-bold shadow-lg shadow-primary/20" onClick={() => setViewMode('live')}>Começar Agora</Button>
                <Button size="sm" variant="outline" className="w-full h-9 text-[10px] rounded-full backdrop-blur-md bg-white/70 border-primary/20">Instalar App</Button>
              </div>

              <div className="mt-8 w-full space-y-4">
                <h2 className="text-[9px] font-bold uppercase tracking-widest text-slate-900 border-b pb-1">Funcionalidades</h2>
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map(n => (
                    <div key={n} className="p-2 sm:p-3 bg-white/10 backdrop-blur-sm border border-black/5 rounded-xl text-center">
                      <Zap className="h-3 w-3 sm:h-4 w-4 text-primary mx-auto mb-1" />
                      <h3 className="font-headline text-[7px] sm:text-[8px] font-bold text-slate-900 line-clamp-1">{(config as any)[`landingFeature${n}Title`]}</h3>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full w-full bg-background overflow-hidden relative scrollbar-hide">
            <iframe 
              src="/dashboard" 
              className="absolute top-0 left-0 w-full h-full border-none scrollbar-hide touch-auto"
              title="UniLife IA Live App"
              style={{ width: '100%', height: '100%', overflow: 'hidden' }}
            />
          </div>
        )}
      </div>
    </div>
  );
}


export default function AdminAnalyticsPage() {
  const { user, firebaseUser, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const { config: appConfig, loading: configLoading } = useAppConfig();
  const { toast } = useToast();
  const db = useFirestore();

  const [activeMainTab, setActiveMainTab] = useState('auditoria');
  const [isKeywordDialogOpen, setIsKeywordDialogOpen] = useState(false);
  const [isDiagnosticDialogOpen, setIsDiagnosticDialogOpen] = useState(false);
  const [isGeneralDialogOpen, setIsGeneralDialogOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  const [keywordToEdit, setKeywordToEdit] = useState<ChatKeyword | null>(null);
  const [diagnosticToEdit, setDiagnosticToEdit] = useState<DashboardDiagnostic | null>(null);
  const [knowledgeToEdit, setKnowledgeToEdit] = useState<GeneralKnowledge | null>(null);
  
  const [isMounted, setIsMounted] = useState(false);
  const [keywordFilter, setKeywordFilter] = useState('');
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [marketingSpend, setMarketingSpend] = useState<number>(0);
  const [chartRange, setChartRange] = useState<'week' | 'month' | 'year'>('month');
  const [prodCheck, setProdCheck] = useState<any>(null);

  useEffect(() => {
    setIsMounted(true);
    checkProductionReady().then(setProdCheck);
  }, []);

  const isMaster = firebaseUser?.uid === MASTER_UID || user?.email?.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase();
  const hasAccess = isAdmin || isMaster;

  const qUsers = useMemo(() => hasAccess ? collection(db, 'users') : null, [db, hasAccess]);
  const qKeywords = useMemo(() => hasAccess ? query(collection(db, 'chat_palavras_chave'), orderBy('createdAt', 'desc')) : null, [db, hasAccess]);
  const qDiagnostics = useMemo(() => hasAccess ? query(collection(db, 'dashboard'), orderBy('createdAt', 'desc')) : null, [db, hasAccess]);
  const qValueGeneral = useMemo(() => hasAccess ? query(collection(db, 'knowledge_base_general'), orderBy('createdAt', 'desc')) : null, [db, hasAccess]);

  const { data: users, isLoading: isLoadingUsers } = useCollection(qUsers);
  const { data: keywords, isLoading: isLoadingKeywords, mutate: mutateKeywords } = useCollection<ChatKeyword>(qKeywords);
  const { data: diagnostics, isLoading: isLoadingDiagnostics, mutate: mutateDiagnostics } = useCollection<DashboardDiagnostic>(qDiagnostics);
  const { data: generalKnowledge, isLoading: isLoadingGeneral, mutate: mutateGeneral } = useCollection<GeneralKnowledge>(qValueGeneral);

  const [cmsConfig, setCmsConfig] = useState<Partial<AppConfig>>({});
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  
  const [uploadStates, setUploadStates] = useState<Record<string, boolean>>({});

  const inputRefs = {
    logoUrl: useRef<HTMLInputElement>(null),
    hologramImageUrlMale: useRef<HTMLInputElement>(null),
    hologramImageUrlFemale: useRef<HTMLInputElement>(null),
    assistantImageUrl: useRef<HTMLInputElement>(null),
    assistantImageUrlFemale: useRef<HTMLInputElement>(null),
    landingHeroImage: useRef<HTMLInputElement>(null),
    carouselSlot: useRef<(HTMLInputElement | null)[]>([]),
  };

  useEffect(() => {
    if (!authLoading && isMounted && !hasAccess) {
      router.push('/dashboard');
    }
  }, [hasAccess, router, authLoading, isMounted]);

  useEffect(() => {
    if (!configLoading && appConfig) {
        setCmsConfig(appConfig);
        if (appConfig.marketingSpend) {
            setMarketingSpend(Number(appConfig.marketingSpend));
        }
    }
  }, [appConfig, configLoading]);
  
  const handleOpenKeywordDialog = (keyword: ChatKeyword | null = null) => {
    setKeywordToEdit(keyword);
    setIsKeywordDialogOpen(true);
  };

  const handleOpenDiagnosticDialog = (diag: DashboardDiagnostic | null = null) => {
    setDiagnosticToEdit(diag);
    setIsDiagnosticDialogOpen(true);
  };

  const handleOpenGeneralDialog = (gen: GeneralKnowledge | null = null) => {
    setKnowledgeToEdit(gen);
    setIsGeneralDialogOpen(true);
  };

  const metrics = useMemo(() => {
    const userList = (users as any[]) || [];
    const emailMap = new Map();
    userList.forEach(u => {
      const email = u.email?.toLowerCase().trim();
      if (!email) return;
      if (!emailMap.has(email) || u.role === 'admin' || u.role === 'premium') {
          emailMap.set(email, u);
      }
    });
    const uniqueUsers = Array.from(emailMap.values());

    const pWeeklyPrice = appConfig?.priceWeekly || 4.90;
    const pProPrice = appConfig?.pricePro || 14.90;

    const totalFree = uniqueUsers.filter(u => !u.plan || u.plan === 'free').length;
    const totalWeekly = uniqueUsers.filter(u => u.plan === 'weekly').length;
    const totalPro = uniqueUsers.filter(u => u.plan === 'pro').length;
    
    const subscribers = totalWeekly + totalPro;
    const mrr = (totalWeekly * pWeeklyPrice) + (totalPro * pProPrice);

    const now = new Date();
    const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const fiveDaysAgo = subDays(now, 5);

    const renewalNext7Days = uniqueUsers.filter(u => {
        if (!u.expiresAt || !(u.expiresAt instanceof Timestamp)) return false;
        const expiry = u.expiresAt.toDate();
        return isAfter(expiry, now) && !isAfter(expiry, next7Days);
    }).length;

    const zombieUsers = uniqueUsers.filter(u => {
        if (u.role === 'user' && !u.plan) return false;
        const lastActivity = u.lastAnalysisAt instanceof Timestamp ? u.lastAnalysisAt.toDate() : u.createdAt instanceof Timestamp ? u.createdAt.toDate() : null;
        return lastActivity && lastActivity < fiveDaysAgo;
    }).length;

    const expiredUsers = uniqueUsers.filter(u => {
        if (!u.expiresAt || !(u.expiresAt instanceof Timestamp)) return false;
        return !isAfter(u.expiresAt.toDate(), now);
    }).length;

    const churnRate = subscribers > 0 ? (expiredUsers / (subscribers + expiredUsers)) * 100 : 0;
    const stickiness = uniqueUsers.length > 0 ? (uniqueUsers.filter(u => u.lastAnalysisAt instanceof Timestamp && differenceInDays(now, u.lastAnalysisAt.toDate()) === 0).length / uniqueUsers.length) * 100 : 0;

    let intervals: Date[] = [];
    if (chartRange === 'week') {
        intervals = eachDayOfInterval({ start: subDays(now, 6), end: now });
    } else if (chartRange === 'month') {
        const startMonthDate = new Date(2026, 0, 1);
        intervals = eachMonthOfInterval({ 
            start: startMonthDate, 
            end: now 
        });
    } else if (chartRange === 'year') {
        const launchYear = 2026;
        const currentYear = now.getFullYear();
        const startYearDate = new Date(Math.min(launchYear, currentYear), 0, 1);
        intervals = eachYearOfInterval({ start: startYearDate, end: now });
    }
    
    const growthData = intervals.map(date => {
        const pointDate = chartRange === 'month' ? startOfMonth(date) : chartRange === 'year' ? startOfYear(date) : date;
        const usersUntilNow = uniqueUsers.filter(u => {
            if (!(u.createdAt instanceof Timestamp)) return false;
            return u.createdAt.toDate() <= pointDate;
        });

        const freeOnThisDay = usersUntilNow.filter(u => !u.plan || u.plan === 'free').length;
        const weeklyOnThisDay = usersUntilNow.filter(u => u.plan === 'weekly').length;
        const proOnThisDay = usersUntilNow.filter(u => u.plan === 'pro').length;
        
        const expiredOnThisDay = uniqueUsers.filter(u => {
            if (!u.expiresAt || !(u.expiresAt instanceof Timestamp)) return false;
            return u.expiresAt.toDate() <= pointDate;
        }).length;

        const zombieOnThisDay = usersUntilNow.filter(u => {
            const lastActivity = u.lastAnalysisAt instanceof Timestamp ? u.lastAnalysisAt.toDate() : u.createdAt instanceof Timestamp ? u.createdAt.toDate() : null;
            if (!lastActivity) return false;
            return differenceInDays(pointDate, lastActivity) > 5;
        }).length;

        let label = '';
        if (chartRange === 'week') {
            label = format(date, 'EEEE dd/MM/yyyy', { locale: ptBR }).replace("-feira", "");
            label = label.charAt(0).toUpperCase() + label.slice(1);
        } else if (chartRange === 'month') {
            label = format(date, 'MMMM yyyy', { locale: ptBR });
            label = label.charAt(0).toUpperCase() + label.slice(1);
        } else {
            label = format(date, 'yyyy');
        }

        return {
            date: label,
            free: freeOnThisDay,
            weekly: weeklyOnThisDay,
            pro: proOnThisDay,
            expired: expiredOnThisDay,
            zombie: zombieOnThisDay
        };
    });

    return { 
        totalUsers: uniqueUsers.length, 
        totalSubscribers: subscribers, 
        totalFree,
        totalWeekly,
        totalPro,
        mrr,
        renewalNext7Days,
        zombieUsers,
        churnRate,
        stickiness,
        uniqueUsers,
        growthData
    };
  }, [users, chartRange, appConfig]);

  const operationalCosts = useMemo(() => {
    const { totalSubscribers, mrr, totalWeekly, totalPro } = metrics;
    
    const mpFeeRate = 0.015; 
    const mpFeesTotal = mrr * mpFeeRate;
    
    const avgSyncsWeekly = 1; 
    const avgSyncsPro = 3;
    const aiCostPerUserWeekly = avgSyncsWeekly * 0.05 * 7; 
    const aiCostPerUserPro = avgSyncsPro * 0.05 * 30;

    const aiTotalCost = (totalWeekly * aiCostPerUserWeekly) + (totalPro * aiCostPerUserPro);
    
    const infraTotalCost = totalSubscribers * 0.02;
    const imageTotalCost = totalSubscribers * 0.01;
    const taxRate = 0.06;
    const totalTaxes = mrr * taxRate;

    const fixedCosts = totalSubscribers > 0 ? 15.00 : 0; 

    const totalExpenses = mpFeesTotal + aiTotalCost + infraTotalCost + imageTotalCost + totalTaxes + fixedCosts;
    const netProfit = mrr - totalExpenses;
    const netMargin = mrr > 0 ? (netProfit / mrr) * 100 : 0;

    const cac = totalSubscribers > 0 ? marketingSpend / totalSubscribers : 0;
    const ltv = totalSubscribers > 0 ? (mrr / totalSubscribers) * 3 : 0; 
    const roi = marketingSpend > 0 ? (netProfit / marketingSpend) * 100 : 0;
    const breakEvenUsers = totalSubscribers > 0 ? Math.ceil(totalExpenses / (mrr / totalSubscribers)) : 0;

    let healthStatus: 'good' | 'warning' | 'critical' = 'good';
    if (netProfit < 0) healthStatus = 'critical';
    else if (netMargin < 20) healthStatus = 'warning';

    return { 
        mpFeesTotal, 
        aiTotalCost, 
        infraTotalCost, 
        imageTotalCost, 
        totalTaxes, 
        totalExpenses, 
        netProfit, 
        netMargin,
        healthStatus,
        cac,
        ltv,
        roi,
        breakEvenUsers,
        aiCostPerUserWeekly,
        aiCostPerUserPro,
        fixedCosts
    };
  }, [metrics, marketingSpend]);

  const filteredKeywords = useMemo(() => {
    if (!keywords) return [];
    if (!keywordFilter) return keywords;
    return keywords.filter(kw => 
        kw.palavra_chave.toLowerCase().includes(keywordFilter.toLowerCase()) ||
        kw.topico.toLowerCase().includes(keywordFilter.toLowerCase())
    );
  }, [keywords, keywordFilter]);
  
  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    fieldName: keyof AppConfig | string,
    index?: number
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!isMaster) {
      toast({ variant: 'destructive', title: 'Acesso Negado', description: 'Apenas Administradores Master podem alterar a identidade visual.' });
      return;
    }

    const stateKey = index !== undefined ? `${fieldName}_${index}` : (fieldName as string);
    setUploadStates(prev => ({ ...prev, [stateKey]: true }));
    
    try {
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dyywattlc';
      const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'ml_default';

      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: formData });
      if (!response.ok) throw new Error('Falha no transporte Cloudinary.');
      
      const data = await response.json();
      const finalUrl = data.secure_url;

      if (fieldName === 'landingMobileCarousel' && index !== undefined) {
          const currentCarousel = [...(cmsConfig.landingMobileCarousel || [])];
          currentCarousel[index] = finalUrl;
          setCmsConfig(prev => ({ ...prev, landingMobileCarousel: currentCarousel }));
      } else {
          setCmsConfig(prev => ({ ...prev, [fieldName as keyof AppConfig]: finalUrl }));
      }
      
      toast({ title: 'Imagem Carregada', description: 'Clique em Salvar para aplicar globalmente.' });
    } catch (error: any) {
        toast({ variant: 'destructive', title: 'Erro de Upload', description: error.message });
    } finally {
      setUploadStates(prev => ({ ...prev, [stateKey]: false }));
    }
  };

  const handleSaveCMS = async () => {
    if (!isMaster) {
      toast({ variant: 'destructive', title: 'Falha de Autoridade', description: 'Sessão Master não detectada.' });
      return;
    }

    setIsSavingConfig(true);
    try {
        const configRef = doc(db, 'appConfig', 'main');
        const payload = {
            ...cmsConfig,
            marketingSpend,
            updatedAt: serverTimestamp(),
            updatedBy: user?.email
        };

        const serializedPayload = serializeFirestoreData(payload);
        await setDoc(configRef, serializedPayload, { merge: true });
        toast({ title: 'Soberania Master', description: 'Configurações de marca, marketing e ofertas atualizadas com sucesso.' });
    } catch (error: any) {
        console.error("Master CMS Save Error:", error);
        toast({ variant: 'destructive', title: 'Falha de Escritura', description: 'Não foi possível salvar as configurações.' });
    } finally {
        setIsSavingConfig(false);
    }
  };

  const exportUsersToCSV = () => {
    if (!metrics.uniqueUsers || metrics.uniqueUsers.length === 0) return;
    
    const headers = ['Nome', 'Email', 'Plano', 'Papel', 'Ativação', 'Expiração'];
    const rows = metrics.uniqueUsers.map(u => [
        u.name || '',
        u.email || '',
        u.plan || 'free',
        u.role || 'user',
        u.createdAt instanceof Timestamp ? format(u.createdAt.toDate(), 'yyyy-MM-dd') : '',
        u.expiresAt instanceof Timestamp ? format(u.expiresAt.toDate(), 'yyyy-MM-dd') : ''
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `unilife_users_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: 'Relatório Gerado', description: 'O arquivo CSV foi baixado.' });
  };

  const handleSaveKeyword = async (data: KeywordSchema, keywordId: string | null) => {
    const colRef = collection(db, 'chat_palavras_chave');
    const docData = { ...data, author: user?.email, updatedAt: serverTimestamp() };

    if (keywordId) {
      const docRef = doc(db, 'chat_palavras_chave', keywordId);
      setDoc(docRef, docData, { merge: true })
        .then(() => {
          toast({ title: 'Sucesso', description: 'Conhecimento atualizado.' });
          mutateKeywords();
        })
        .catch(async (err) => {
           errorEmitter.emit('permission-error', new FirestorePermissionError({
             path: docRef.path,
             operation: 'update',
             requestResourceData: docData
           }));
        });
    } else {
      addDoc(colRef, { ...docData, createdAt: serverTimestamp() })
        .then(() => {
          toast({ title: 'Sucesso', description: 'Conhecimento criado.' });
          mutateKeywords();
        })
        .catch(async (err) => {
           errorEmitter.emit('permission-error', new FirestorePermissionError({
             path: colRef.path,
             operation: 'create',
             requestResourceData: docData
           }));
        });
    }
  };

  const handleSaveDiagnostic = async (data: Omit<DashboardDiagnostic, 'id'>, id: string | null) => {
    const colRef = collection(db, 'dashboard');
    const docData = { ...data, author: user?.email, updatedAt: serverTimestamp() };

    if (id) {
      const docRef = doc(db, 'dashboard', id);
      setDoc(docRef, docData, { merge: true })
        .then(() => {
          toast({ title: 'Sucesso', description: 'Diagnóstico atualizado.' });
          mutateDiagnostics();
        })
        .catch(async (err) => {
           errorEmitter.emit('permission-error', new FirestorePermissionError({
             path: docRef.path,
             operation: 'update',
             requestResourceData: docData
           }));
        });
    } else {
      addDoc(colRef, { ...docData, createdAt: serverTimestamp() })
        .then(() => {
          toast({ title: 'Sucesso', description: 'Diagnóstico criado.' });
          mutateDiagnostics();
        })
        .catch(async (err) => {
           errorEmitter.emit('permission-error', new FirestorePermissionError({
             path: colRef.path,
             operation: 'create',
             requestResourceData: docData
           }));
        });
    }
  };

  const handleSaveGeneral = async (data: { title: string; content: string }, id: string | null) => {
    const colRef = collection(db, 'knowledge_base_general');
    const docData = { ...data, author: user?.email, updatedAt: serverTimestamp() };

    if (id) {
      const docRef = doc(db, 'knowledge_base_general', id);
      setDoc(docRef, docData, { merge: true })
        .then(() => {
          toast({ title: 'Sucesso', description: 'Base geral atualizada.' });
          mutateGeneral();
        })
        .catch(async (err) => {
           errorEmitter.emit('permission-error', new FirestorePermissionError({
             path: docRef.path,
             operation: 'update',
             requestResourceData: docData
           }));
        });
    } else {
      addDoc(colRef, { ...docData, createdAt: serverTimestamp() })
        .then(() => {
          toast({ title: 'Sucesso', description: 'Base geral criada.' });
          mutateGeneral();
        })
        .catch(async (err) => {
           errorEmitter.emit('permission-error', new FirestorePermissionError({
             path: colRef.path,
             operation: 'create',
             requestResourceData: docData
           }));
        });
    }
  };

  const handleDeleteKeyword = async (id: string) => {
    const docRef = doc(db, 'chat_palavras_chave', id);
    deleteDoc(docRef).then(() => mutateKeywords());
  };

  const handleDeleteDiagnostic = async (id: string) => {
    const docRef = doc(db, 'dashboard', id);
    deleteDoc(docRef).then(() => mutateDiagnostics());
  };

  const handleDeleteGeneral = async (id: string) => {
    const docRef = doc(db, 'knowledge_base_general', id);
    deleteDoc(docRef).then(() => mutateGeneral());
  };

  const handleBackup = async () => {
      setIsBackingUp(true);
      try {
          const result = await backupKnowledgeBaseAdmin();
          toast({ title: 'Soberania Master', description: result.message });
      } catch (error: any) {
          toast({ variant: 'destructive', title: 'Erro', description: error.message });
      } finally {
          setIsBackingUp(false);
      }
  };

  const groupedUsers = useMemo(() => {
    const list = metrics.uniqueUsers || [];
    return {
        pro: list.filter(u => u.plan === 'pro'),
        trial: list.filter(u => u.plan === 'weekly'),
        free: list.filter(u => !u.plan || u.plan === 'free'),
    };
  }, [metrics.uniqueUsers]);

  if (authLoading || (isMounted && !hasAccess)) return null;

  const renderUserTable = (userList: any[], title: string, subtitle: string, badgeColor: string) => (
    <Card className="border-primary/10 w-full overflow-hidden shadow-none box-border">
        <CardHeader className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left p-3 sm:p-6 bg-muted/5">
            <div>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                    <CardTitle className="text-base sm:text-2xl">{title}</CardTitle>
                    <Badge className={cn("text-[9px] h-4 sm:h-5", badgeColor)}>{userList.length}</Badge>
                </div>
                <CardDescription className="text-[9px] sm:text-sm">{subtitle}</CardDescription>
            </div>
        </CardHeader>
        <CardContent className="p-0">
            <div className="overflow-x-auto w-full scrollbar-hide">
                <Table className="w-full">
                    <TableHeader>
                        <TableRow>
                            <TableHead className="px-3 text-[10px] sm:text-xs">Usuário</TableHead>
                            <TableHead className="px-3 text-[10px] sm:text-xs">Email</TableHead>
                            <TableHead className="hidden md:table-cell px-3">Ativação</TableHead>
                            <TableHead className="px-3 text-center text-[10px] sm:text-xs">Sync</TableHead>
                            <TableHead className="hidden lg:table-cell px-3">Expiração</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoadingUsers ? (
                            [1, 2].map((i) => (
                                <TableRow key={`skeleton-row-${title}-${i}`}>
                                    <TableCell className="px-3"><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell className="px-3"><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell className="hidden md:table-cell px-3"><Skeleton className="h-4 w-16" /></TableCell>
                                    <TableCell className="px-3"><Skeleton className="h-4 w-16 mx-auto" /></TableCell>
                                    <TableCell className="hidden lg:table-cell px-3"><Skeleton className="h-4 w-16" /></TableCell>
                                </TableRow>
                            ))
                        ) : userList.length > 0 ? (
                            userList.map(u => (
                                <TableRow key={u.id}>
                                    <TableCell className="font-medium text-[10px] sm:text-xs px-3 truncate max-w-[80px] sm:max-w-none">{u.name}</TableCell>
                                    <TableCell className="text-[10px] text-muted-foreground px-3 truncate max-w-[100px] sm:max-w-none">{u.email}</TableCell>
                                    <TableCell className="text-[10px] whitespace-nowrap px-3 hidden md:table-cell">
                                        {u.createdAt instanceof Timestamp ? format(u.createdAt.toDate(), 'dd/MM/yy') : '-'}
                                    </TableCell>
                                    <TableCell className="px-3 text-center">
                                        <Badge variant="outline" className="text-[8px] h-4 sm:h-5 px-1">
                                            {u.dailyAnalysisCount || 0}/{u.plan === 'pro' ? 3 : 1}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-[10px] hidden lg:table-cell px-3 whitespace-nowrap">{u.expiresAt instanceof Timestamp ? format(u.expiresAt.toDate(), 'dd/MM/yy') : '-'}</TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center text-muted-foreground text-xs py-8 px-3">Nenhum usuário nesta categoria.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </CardContent>
    </Card>
  );

  return (
    <div className="flex-1 space-y-4 p-4 sm:p-8 pt-6 w-full max-w-[100vw] overflow-x-hidden text-foreground box-border">
        <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left px-2 w-full">
            <div className="space-y-0.5">
                <h2 className="text-xl sm:text-3xl font-bold tracking-tight font-headline">Painel Master</h2>
                <p className="text-[10px] sm:text-base text-muted-foreground">Gestão nativa da infraestrutura UniLife IA.</p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto justify-center">
                <Button variant="outline" size="sm" onClick={exportUsersToCSV} className="h-8 text-[10px] sm:h-9 sm:text-sm flex-1 sm:flex-none">
                    <Download className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4" /> Exportar
                </Button>
                <Button variant="outline" size="sm" onClick={handleBackup} disabled={isBackingUp} className="h-8 text-[10px] sm:h-9 sm:text-sm flex-1 sm:flex-none">
                    {isBackingUp ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Database className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4" />}
                    Backup
                </Button>
            </div>
        </div>

        <Tabs value={activeMainTab} onValueChange={setActiveMainTab} className="space-y-4 w-full">
          {/* Seletor Mobile */}
          <div className="block sm:hidden px-2">
            <Select value={activeMainTab} onValueChange={setActiveMainTab}>
              <SelectTrigger className="w-full bg-muted/20 border-white/10 h-10 font-bold uppercase text-[10px] tracking-widest text-primary">
                <SelectValue placeholder="Navegar Painel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auditoria" className="text-[10px] font-bold uppercase">Auditoria Financeira</SelectItem>
                <SelectItem value="usuarios" className="text-[10px] font-bold uppercase">Gestão de Usuários</SelectItem>
                <SelectItem value="conhecimento" className="text-[10px] font-bold uppercase">Base de Conhecimento</SelectItem>
                <SelectItem value="landing" className="text-[10px] font-bold uppercase">Editor de Landing</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Abas Desktop */}
          <div className="hidden sm:flex w-full overflow-x-auto scrollbar-hide px-2 justify-center">
            <TabsList className="flex min-w-max sm:grid sm:grid-cols-4 sm:w-[600px] h-9 sm:h-10 p-1 bg-muted/20 border border-white/5 rounded-lg">
                <TabsTrigger value="auditoria" className="flex-1 px-3 sm:px-4 gap-1.5 text-[10px] sm:text-xs font-bold uppercase whitespace-nowrap"><DollarSign className="h-3 w-3 sm:h-4 w-4" /> Auditoria</TabsTrigger>
                <TabsTrigger value="usuarios" className="flex-1 px-3 sm:px-4 gap-1.5 text-[10px] sm:text-xs font-bold uppercase whitespace-nowrap"><Users className="h-3 w-3 sm:h-4 w-4" /> Usuários</TabsTrigger>
                <TabsTrigger value="conhecimento" className="flex-1 px-3 sm:px-4 gap-1.5 text-[10px] sm:text-xs font-bold uppercase whitespace-nowrap"><Library className="h-3 w-3 sm:h-4 w-4" /> Conhecimento</TabsTrigger>
                <TabsTrigger value="landing" className="flex-1 px-3 sm:px-4 gap-1.5 text-[10px] sm:text-xs font-bold uppercase whitespace-nowrap"><Globe className="h-3 w-3 sm:h-4 w-4" /> Landing</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="auditoria" className="space-y-4 px-2 w-full">
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 w-full">
              <Card className="border-primary/20 p-0 shadow-none w-full">
                <CardHeader className="p-3 sm:p-4 pb-2">
                  <CardTitle className="text-[10px] sm:text-sm font-medium text-muted-foreground flex items-center justify-between">
                    Receita Bruta (MRR)
                    <TrendingUp className="h-3.5 w-3.5 text-primary" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 sm:p-4 pt-0">
                  <div className="text-lg sm:text-2xl font-bold text-center sm:text-left">{isLoadingUsers ? <Skeleton className="h-6 w-20 mx-auto sm:mx-0" /> : `R$ ${metrics.mrr.toFixed(2)}`}</div>
                  <p className="text-[8px] sm:text-[10px] text-chart-1 font-bold mt-0.5 text-center sm:text-left">CURVA POSITIVA</p>
                </CardContent>
              </Card>

              <Card className="p-0 shadow-none w-full">
                <CardHeader className="p-3 sm:p-4 pb-2">
                  <CardTitle className="text-[10px] sm:text-sm font-medium text-muted-foreground flex items-center justify-between">
                    Blindagem de IA
                    <Cpu className="h-3.5 w-3.5 text-primary" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 sm:p-4 pt-0 space-y-0.5">
                  <div className="flex justify-between text-[9px] sm:text-[10px]">
                    <span className="text-muted-foreground">Custo Trial:</span>
                    <span className="font-bold text-chart-2">R$ {operationalCosts.aiCostPerUserWeekly.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[9px] sm:text-[10px]">
                    <span className="text-muted-foreground">Custo Pro:</span>
                    <span className="font-bold text-chart-1">R$ {operationalCosts.aiCostPerUserPro.toFixed(2)}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className={cn(
                "border-2 p-0 shadow-none w-full",
                operationalCosts.healthStatus === 'good' ? "border-chart-1/30 bg-chart-1/5" :
                operationalCosts.healthStatus === 'warning' ? "border-amber-500/30 bg-amber-500/5" :
                "border-destructive/30 bg-destructive/5"
              )}>
                <CardHeader className="p-3 sm:p-4 pb-2">
                  <CardTitle className={cn(
                    "text-[10px] sm:text-sm font-medium flex items-center justify-between",
                    operationalCosts.healthStatus === 'good' ? "text-chart-1" :
                    operationalCosts.healthStatus === 'warning' ? "text-amber-500" :
                    "text-destructive"
                  )}>
                    Lucro Líquido
                    <HeartPulse className="h-3.5 w-3.5" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 sm:p-4 pt-0 text-center sm:text-left">
                  <div className="text-lg sm:text-2xl font-bold">
                    {isLoadingUsers ? <Skeleton className="h-6 w-20 mx-auto sm:mx-0" /> : `R$ ${operationalCosts.netProfit.toFixed(2)}`}
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <p className="text-[8px] sm:text-[10px] opacity-70">Margem: {operationalCosts.netMargin.toFixed(1)}%</p>
                    <Badge variant={operationalCosts.healthStatus === 'good' ? 'default' : 'outline'} className="text-[7px] h-3.5 uppercase px-1">
                        {operationalCosts.healthStatus}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="p-0 shadow-none w-full">
                <CardHeader className="p-3 sm:p-4 pb-2">
                  <CardTitle className="text-[10px] sm:text-sm font-medium text-muted-foreground flex items-center justify-between">
                    Renovações
                    <Target className="h-3.5 w-3.5 text-chart-3" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 sm:p-4 pt-0">
                  <div className="text-lg sm:text-2xl font-bold text-center sm:text-left">{isLoadingUsers ? <Skeleton className="h-6 w-10 mx-auto sm:mx-0" /> : metrics.renewalNext7Days}</div>
                  <p className="text-[8px] sm:text-[10px] text-muted-foreground mt-0.5 text-center sm:text-left">Próximos 7 dias</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-amber-500/30 bg-amber-500/5 shadow-inner w-full">
                <CardHeader className="flex flex-col items-center text-center sm:flex-row sm:text-left gap-3 p-3 sm:p-4">
                    <Rocket className="h-6 w-6 sm:h-8 sm:w-8 text-amber-500 animate-pulse shrink-0" />
                    <div className="min-w-0 flex-1">
                        <CardTitle className="text-amber-500 uppercase tracking-widest font-headline text-sm sm:text-xl">Protocolo de Lançamento</CardTitle>
                        <CardDescription className="text-[10px] sm:text-sm">Verificação de prontidão para publicação.</CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 p-3 sm:p-4 pt-0 w-full">
                    {[
                        { label: 'Gemini IA API', status: prodCheck?.gemini, desc: 'Motor de Inteligência', env: 'GEMINI_API_KEY' },
                        { label: 'Mercado Pago', status: prodCheck?.mercadoPago, desc: 'Motor de Pagamentos', env: 'MERCADOPAGO_ACCESS_TOKEN' },
                        { label: 'Cloudinary', status: prodCheck?.cloudinary, desc: 'Armazenamento de Mídia', env: 'NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME' },
                        { label: 'Admin Service Account', status: prodCheck?.serviceAccount, desc: 'Soberania de Servidor', env: 'FIREBASE_SERVICE_ACCOUNT_KEY' },
                        { label: 'Public URL', status: prodCheck?.publicUrl, desc: 'Ambiente de Borda', env: 'NEXT_PUBLIC_APP_URL' },
                    ].map((item, idx) => (
                        <div key={idx} className="flex flex-col gap-1 p-2 rounded-lg border bg-background/50 text-center sm:text-left items-center sm:items-start w-full min-w-0 box-border">
                            <div className="flex flex-col sm:flex-row items-center gap-2 w-full">
                                {item.status ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-chart-1 shrink-0" />
                                ) : (
                                    <ShieldAlert className="h-3.5 w-3.5 text-destructive shrink-0 animate-bounce" />
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="text-[9px] font-bold uppercase leading-none truncate">{item.label}</p>
                                    <p className={cn("text-[8px] font-bold mt-0.5", item.status ? "text-chart-1" : "text-destructive")}>
                                        {item.status ? 'PROTOCOLO ATIVO' : 'SINAL AUSENTE'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <div className="grid gap-4 grid-cols-1 lg:grid-cols-3 w-full overflow-hidden box-border">
                <Card className="lg:col-span-2 w-full overflow-hidden flex flex-col shadow-none box-border">
                    <CardHeader className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:justify-between space-y-0 text-center sm:text-left p-3 sm:p-4">
                        <div className="space-y-0.5">
                            <CardTitle className="text-xs sm:text-base flex items-center justify-center sm:justify-start gap-2">
                                <TrendingUp className="h-4 w-4 text-primary" />
                                Crescimento da Base
                            </CardTitle>
                            <CardDescription className="text-[10px] sm:text-sm">Aquisição e retenção segmentada.</CardDescription>
                        </div>
                        <div className="flex bg-muted/20 p-0.5 rounded-lg border border-white/5">
                            {['week', 'month', 'year'].map((r) => (
                                <Button 
                                    key={r}
                                    variant={chartRange === r ? 'default' : 'ghost'} 
                                    size="sm" 
                                    className="h-7 text-[8px] sm:text-[10px] font-bold uppercase px-2"
                                    onClick={() => setChartRange(r as any)}
                                >
                                    {r === 'week' ? 'Sem' : r === 'month' ? 'Mês' : 'Ano'}
                                </Button>
                            ))}
                        </div>
                    </CardHeader>
                    <CardContent className="p-2 sm:p-6 pt-0 w-full flex-grow min-w-0 overflow-hidden box-border">
                        <div className="h-[180px] sm:h-[300px] w-full mt-2 min-w-0 overflow-hidden box-border">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={metrics.growthData}>
                                    <defs>
                                        <linearGradient id="colorFree" x1="0" x2="0" y2="1"><stop offset="5%" stopColor="#1e3a8a" stopOpacity={0.3}/><stop offset="95%" stopColor="#1e3a8a" stopOpacity={0}/></linearGradient>
                                        <linearGradient id="colorWeekly" x1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3}/><stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/></linearGradient>
                                        <linearGradient id="colorPro" x1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3}/><stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/></linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                    <XAxis dataKey="date" fontSize={8} axisLine={false} tickLine={false} />
                                    <YAxis fontSize={8} axisLine={false} tickLine={false} />
                                    <RechartsTooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', fontSize: '9px' }} />
                                    <Legend verticalAlign="top" height={25} iconSize={6} wrapperStyle={{ fontSize: '7px' }}/>
                                    <Area type="monotone" dataKey="free" name="Free" stroke="#1e3a8a" fillOpacity={1} fill="url(#colorFree)" stackId="1" />
                                    <Area type="monotone" dataKey="weekly" name="Trial" stroke="hsl(var(--chart-2))" fillOpacity={1} fill="url(#colorWeekly)" stackId="1" />
                                    <Area type="monotone" dataKey="pro" name="Pro" stroke="hsl(var(--chart-1))" fillOpacity={1} fill="url(#colorPro)" stackId="1" />
                                    <Line type="monotone" dataKey="expired" name="Cancel" stroke="#ef4444" strokeWidth={2} dot={false} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-primary/30 shadow-xl overflow-hidden flex flex-col w-full box-border">
                    <div className="bg-primary/10 p-3 border-b border-primary/20 flex flex-col items-center justify-center gap-1.5 text-center sm:flex-row sm:text-left w-full">
                        <Settings2 className="h-4 w-4 text-primary shrink-0" />
                        <h3 className="font-headline font-bold text-[10px] sm:text-sm uppercase tracking-tighter">Console de Auditoria</h3>
                    </div>
                    <CardContent className="p-3 sm:p-4 flex-grow space-y-3 w-full box-border">
                        <div className="space-y-3 w-full">
                            <div className="p-2.5 border rounded-lg bg-muted/5 space-y-1.5 w-full box-border">
                                <Label className="text-[9px] font-bold uppercase text-primary flex items-center justify-center sm:justify-start gap-1.5">
                                    <ShieldCheck className="h-3 w-3" /> Profitability Guard
                                </Label>
                                <div className="space-y-1 w-full">
                                    <div className="flex justify-between text-[9px]">
                                        <span>Margem Segura:</span>
                                        <Badge variant="outline" className="text-[7px] h-3.5 bg-chart-1/10 text-chart-1 border-chart-1/30">ATIVO</Badge>
                                    </div>
                                    <div className="flex justify-between text-[9px]">
                                        <span>Cota IA Trial:</span>
                                        <span className="text-chart-1 font-bold">1 SYNC / DIA</span>
                                    </div>
                                    <div className="flex justify-between text-[9px]">
                                        <span>Cota IA Pro:</span>
                                        <span className="text-chart-1 font-bold">3 SYNC / DIA</span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-2 border rounded-lg bg-muted/5 space-y-1.5 w-full box-border">
                                <Label className="text-[9px] font-bold uppercase text-primary block text-center sm:text-left">Protocolo Trial</Label>
                                <div className="grid grid-cols-2 gap-2 w-full">
                                    <div className="space-y-0.5 text-center sm:text-left">
                                        <Label className="text-[8px] opacity-70">Preço (R$)</Label>
                                        <Input type="number" step="0.01" value={cmsConfig.priceWeekly || ''} onChange={(e) => setCmsConfig({...cmsConfig, priceWeekly: Number(e.target.value)})} className="h-8 sm:h-10 text-[10px] sm:text-sm text-center w-full" />
                                    </div>
                                    <div className="space-y-0.5 text-center sm:text-left">
                                        <Label className="text-[8px] opacity-70">Dias</Label>
                                        <Input type="number" value={cmsConfig.daysWeekly || ''} onChange={(e) => setCmsConfig({...cmsConfig, daysWeekly: Number(e.target.value)})} className="h-8 sm:h-10 text-[10px] sm:text-sm text-center w-full" />
                                    </div>
                                </div>
                            </div>

                            <div className="p-2 border rounded-lg bg-muted/5 space-y-1.5 w-full box-border">
                                <Label className="text-[9px] font-bold uppercase text-primary block text-center sm:text-left">Protocolo Pro</Label>
                                <div className="grid grid-cols-2 gap-2 w-full">
                                    <div className="space-y-0.5 text-center sm:text-left">
                                        <Label className="text-[8px] opacity-70">Preço (R$)</Label>
                                        <Input type="number" step="0.01" value={cmsConfig.pricePro || ''} onChange={(e) => setCmsConfig({...cmsConfig, pricePro: Number(e.target.value)})} className="h-8 sm:h-10 text-[10px] sm:text-sm text-center w-full" />
                                    </div>
                                    <div className="space-y-0.5 text-center sm:text-left">
                                        <Label className="text-[8px] opacity-70">Dias</Label>
                                        <Input type="number" value={cmsConfig.daysPro || ''} onChange={(e) => setCmsConfig({...cmsConfig, daysPro: Number(e.target.value)})} className="h-8 sm:h-10 text-[10px] sm:text-sm text-center w-full" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="p-3 sm:p-4 bg-muted/10 border-t mt-auto w-full">
                        <Button onClick={handleSaveCMS} className="w-full h-10 text-[10px] sm:text-xs font-bold" disabled={isSavingConfig}>
                            {isSavingConfig ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Database className="mr-1.5 h-3.5 w-3.5" />}
                            SALVAR CONFIGURAÇÕES
                        </Button>
                    </CardFooter>
                </Card>
            </div>

            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 w-full box-border">
                <Card className="border-primary/20 bg-primary/5 w-full overflow-hidden shadow-none box-border">
                    <CardHeader className="text-center sm:text-left p-3 sm:p-4">
                        <CardTitle className="flex items-center justify-center sm:justify-start gap-2 text-xs sm:text-base">
                            <Activity className="h-4 w-4 text-muted-foreground shrink-0" />
                            Custos Plataformas
                        </CardTitle>
                        <CardDescription className="text-[10px] sm:text-sm">Custo variável e fixo projetado.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center sm:text-left p-3 pt-0 w-full box-border">
                        {[
                            { label: 'Mercado Pago', val: operationalCosts.mpFeesTotal, icon: Wallet },
                            { label: 'IA Gemini', val: operationalCosts.aiTotalCost, icon: Cpu },
                            { label: 'Cloudinary', val: operationalCosts.imageTotalCost, icon: Cloud },
                            { label: 'Firebase', val: operationalCosts.infraTotalCost, icon: Server },
                            { label: 'Impostos (6%)', val: operationalCosts.totalTaxes, icon: Scale, color: 'text-destructive/80' },
                            { label: 'Domínio/SSL', val: operationalCosts.fixedCosts, icon: Lock },
                        ].map((c, i) => (
                            <div key={i} className="space-y-0.5 p-2 rounded-lg bg-background/40 border border-white/5 flex flex-col items-center sm:items-start min-w-0 w-full box-border">
                                <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground truncate w-full justify-center sm:justify-start">
                                    <c.icon className="h-2.5 w-2.5 shrink-0" /> 
                                    <span className="truncate">{c.label}</span>
                                </div>
                                <span className={cn("text-xs sm:text-lg font-bold truncate", c.color)}>R${c.val.toFixed(2)}</span>
                            </div>
                        ))}
                    </CardContent>
                    <CardFooter className="bg-muted/10 p-3 flex flex-col sm:flex-row justify-between items-center text-[8px] sm:text-[10px] text-muted-foreground italic gap-2 text-center sm:text-left border-t border-white/5 w-full">
                        <span className="truncate">Total Despesas: R$ {operationalCosts.totalExpenses.toFixed(2)}</span>
                        <span className="font-bold text-chart-1 uppercase shrink-0">Sincronia Financeira OK</span>
                    </CardFooter>
                </Card>

                <Card className="w-full overflow-hidden shadow-none box-border">
                    <CardHeader className="text-center sm:text-left p-3 sm:p-4">
                        <CardTitle className="flex items-center justify-center sm:justify-start gap-2 text-xs sm:text-base">
                            <BarChart3 className="h-4 w-4 text-chart-3 shrink-0" />
                            Gestão de Marketing
                        </CardTitle>
                        <CardDescription className="text-[10px] sm:text-sm">CAC & ROI do período.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 p-3 pt-0 w-full box-border">
                        <div className="flex flex-col gap-2 w-full">
                            <div className="w-full space-y-1">
                                <Label className="text-[9px] text-center sm:text-left block font-bold uppercase text-primary/60">Investimento (R$)</Label>
                                <div className="flex gap-2 w-full">
                                    <Input type="number" placeholder="0.00" value={marketingSpend} onChange={(e) => setMarketingSpend(Number(e.target.value))} className="h-9 text-xs text-center font-bold bg-muted/10 flex-1" />
                                    <Button size="icon" variant="outline" onClick={handleSaveCMS} disabled={isSavingConfig} className="h-9 w-9 border-primary/30 shrink-0">
                                        <ShieldCheck className="h-4 w-4 text-primary" />
                                    </Button>
                                </div>
                            </div>
                            <div className="text-center sm:text-left p-2 rounded-lg bg-muted/5 border border-white/5 w-full box-border">
                                <Label className="text-[9px] font-bold uppercase opacity-60">Retorno sobre Investimento (ROI)</Label>
                                <div className={cn("text-lg sm:text-3xl font-bold mt-0.5 truncate", operationalCosts.roi > 0 ? "text-chart-1" : "text-destructive")}>
                                    {operationalCosts.roi.toFixed(1)}%
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1 w-full">
                            <div className="rounded-lg border p-2 bg-muted/5 text-center sm:text-left min-w-0 w-full">
                                <p className="text-[7px] text-muted-foreground uppercase font-bold truncate">CAC</p>
                                <p className="text-xs sm:text-lg font-bold truncate">R$ {operationalCosts.cac.toFixed(2)}</p>
                            </div>
                            <div className="rounded-lg border p-2 bg-muted/5 text-center sm:text-left min-w-0 w-full">
                                <p className="text-[7px] text-muted-foreground uppercase font-bold truncate">LTV (3m)</p>
                                <p className="text-xs sm:text-lg font-bold truncate">R$ {operationalCosts.ltv.toFixed(2)}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
          </TabsContent>

          <TabsContent value="usuarios" className="space-y-4 px-2 w-full">
            <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left px-2 w-full">
                <div className="space-y-0.5">
                    <h3 className="text-base sm:text-xl font-bold font-headline">Gestão de Base</h3>
                    <p className="text-[10px] sm:text-sm text-muted-foreground">Monitoramento de consumo de IA por usuário.</p>
                </div>
                <Button size="sm" variant="outline" onClick={exportUsersToCSV} className="h-8 text-[10px] w-full sm:w-auto border-primary/20">
                    <Download className="h-3.5 w-3.5 mr-1.5 text-primary" /> Exportar Tudo (CSV)
                </Button>
            </div>

            <Tabs defaultValue="pro" className="w-full">
              <div className="flex justify-center sm:justify-start w-full overflow-x-auto scrollbar-hide">
                <TabsList className="flex min-w-max h-9 p-1 bg-muted/20 rounded-lg">
                    <TabsTrigger value="pro" className="text-[10px] sm:text-xs">Pro <Badge variant="secondary" className="ml-1 h-3 px-1 text-[7px]">{groupedUsers.pro.length}</Badge></TabsTrigger>
                    <TabsTrigger value="trial" className="text-[10px] sm:text-xs">Trial <Badge variant="secondary" className="ml-1 h-3 px-1 text-[7px]">{groupedUsers.trial.length}</Badge></TabsTrigger>
                    <TabsTrigger value="free" className="text-[10px] sm:text-xs">Free <Badge variant="secondary" className="ml-1 h-3 px-1 text-[7px]">{groupedUsers.free.length}</Badge></TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="pro" className="space-y-4 w-full">{renderUserTable(groupedUsers.pro, 'Protocolo Core Pro', 'Cota de 3 syncs/dia.', 'bg-chart-1')}</TabsContent>
              <TabsContent value="trial" className="space-y-4 w-full">{renderUserTable(groupedUsers.trial, 'Protocolo Trial', 'Cota de 1 sync/dia.', 'bg-chart-2')}</TabsContent>
              <TabsContent value="free" className="space-y-4 w-full">{renderUserTable(groupedUsers.free, 'Base Gratuita', 'Aguardando conversão.', 'bg-blue-900')}</TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="conhecimento" className="space-y-4 px-2 w-full">
            <Card className="w-full overflow-hidden shadow-none box-border">
                <CardHeader className="text-center sm:text-left p-3 sm:p-6">
                    <CardTitle className="flex items-center justify-center sm:justify-start gap-2 text-base sm:text-2xl">
                        <Library className="h-5 w-5 text-primary shrink-0" />
                        Gestão de Conhecimento
                    </CardTitle>
                    <CardDescription className="text-[10px] sm:text-sm">Visualize e adicione novos comportamentos.</CardDescription>
                </CardHeader>
                <CardContent className="p-2 sm:p-6 pt-0 w-full overflow-hidden box-border">
                    <Tabs defaultValue="chat" className="w-full">
                        <div className="w-full overflow-x-auto scrollbar-hide mb-4 sm:mb-6">
                            <TabsList className="flex min-w-max h-9 p-1 bg-muted/20 rounded-lg">
                                <TabsTrigger value="chat" className="flex-1 px-3 sm:px-4 flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase whitespace-nowrap">
                                    <MessageSquare className="h-3.5 w-3.5" /> Chat
                                    {keywords && <Badge variant="secondary" className="ml-1 text-[7px] h-3 px-1">{keywords.length}</Badge>}
                                </TabsTrigger>
                                <TabsTrigger value="dashboard" className="flex-1 px-3 sm:px-4 flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase whitespace-nowrap">
                                    <Activity className="h-3.5 w-3.5" /> Dash
                                    {diagnostics && <Badge variant="secondary" className="ml-1 text-[7px] h-3 px-1">{diagnostics.length}</Badge>}
                                </TabsTrigger>
                                <TabsTrigger value="general" className="flex-1 px-3 sm:px-4 flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase whitespace-nowrap">
                                    <FileText className="h-3.5 w-3.5" /> Base
                                    {generalKnowledge && <Badge variant="secondary" className="ml-1 text-[7px] h-3 px-1">{generalKnowledge.length}</Badge>}
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <TabsContent value="chat" className="space-y-4 w-full overflow-hidden box-border">
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
                                <div className="relative flex-1 w-full">
                                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <input 
                                        placeholder="Filtrar..." 
                                        className="pl-9 h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-xs" 
                                        value={keywordFilter}
                                        onChange={(e) => setKeywordFilter(e.target.value)}
                                    />
                                </div>
                                <Button onClick={() => handleOpenKeywordDialog()} size="sm" className="w-full sm:w-auto h-9 text-[10px] font-bold shadow-lg shadow-primary/20">
                                    <PlusCircle className="mr-1.5 h-3.5 w-3.5" /> Novo Registro
                                </Button>
                            </div>

                            <div className="rounded-md border bg-muted/5 w-full overflow-hidden box-border">
                                <div className="overflow-x-auto w-full scrollbar-hide">
                                    <Table className="w-full">
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="px-3 h-10 text-[10px] sm:text-xs">Título</TableHead>
                                                <TableHead className="hidden md:table-cell h-10 text-[10px] sm:text-xs">Data</TableHead>
                                                <TableHead className="text-right px-3 h-10 text-[10px] sm:text-xs">Ações</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {isLoadingKeywords ? (
                                                [1, 2, 3].map((i) => <TableRow key={`skel-kw-${i}`}><TableCell colSpan={3} className="p-3"><Skeleton className="h-8 w-full" /></TableCell></TableRow>)
                                            ) : filteredKeywords.length > 0 ? (
                                                filteredKeywords.map(kw => (
                                                    <TableRow key={kw.id} className={cn(kw._isPending && "opacity-50")}>
                                                        <TableCell className="font-bold text-[10px] sm:text-xs px-3 truncate max-w-[120px] sm:max-w-none">
                                                            <span>{kw.palavra_chave}</span>
                                                            <div className="text-[7px] text-muted-foreground mt-0.5 uppercase">Status: {kw._isPending ? 'Sincronizando...' : 'Ativo'}</div>
                                                        </TableCell>
                                                        <TableCell className="hidden md:table-cell text-[10px] text-muted-foreground whitespace-nowrap">
                                                            {kw.createdAt instanceof Timestamp ? format(kw.createdAt.toDate(), 'dd/MM/yy') : '---'}
                                                        </TableCell>
                                                        <TableCell className="text-right px-3">
                                                            <div className="flex justify-end gap-1">
                                                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenKeywordDialog(kw)}>
                                                                    <Edit className="h-3.5 w-3.5" />
                                                                </Button>
                                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteKeyword(kw.id)}>
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                </Button>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            ) : (
                                                <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground text-[10px]">Nenhuma palavra-chave encontrada.</TableCell></TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="dashboard" className="space-y-4 w-full box-border">
                            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:justify-between w-full">
                                <p className="text-[10px] sm:text-sm text-muted-foreground text-center sm:text-left">Diagnósticos clínicos por pilar vital.</p>
                                <Button onClick={() => handleOpenDiagnosticDialog()} size="sm" className="w-full sm:w-auto h-9 text-[10px] font-bold">
                                    <PlusCircle className="mr-1.5 h-3.5 w-3.5" /> Novo Diagnóstico
                                </Button>
                            </div>
                            <div className="rounded-md border bg-muted/5 overflow-hidden w-full box-border">
                                <div className="overflow-x-auto w-full scrollbar-hide">
                                    <Table className="w-full">
                                        <TableHeader><TableRow><TableHead className="px-3 h-10 text-[10px] sm:text-xs">Tópico</TableHead><TableHead className="hidden md:table-cell h-10 text-[10px] sm:text-xs">Data</TableHead><TableHead className="text-right px-3 h-10 text-[10px] sm:text-xs">Ações</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {isLoadingDiagnostics ? ( [1, 2].map((i) => <TableRow key={`skel-diag-${i}`}><TableCell colSpan={3} className="p-3"><Skeleton className="h-8 w-full" /></TableCell></TableRow>)
                                            ) : diagnostics && diagnostics.length > 0 ? (
                                                diagnostics.map(diag => (
                                                    <TableRow key={diag.id} className={cn(diag._isPending && "opacity-50")}>
                                                        <TableCell className="font-bold text-[10px] sm:text-xs uppercase text-primary px-3">{diag.topico}<div className="text-[7px] text-muted-foreground mt-0.5">Status: {diag._isPending ? 'Sincronizando...' : 'Ativo'}</div></TableCell>
                                                        <TableCell className="hidden md:table-cell text-[10px] text-muted-foreground">{diag.createdAt instanceof Timestamp ? format(diag.createdAt.toDate(), 'dd/MM/yy') : '---'}</TableCell>
                                                        <TableCell className="text-right px-3"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenDiagnosticDialog(diag)}><Edit className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteDiagnostic(diag.id)}><Trash2 className="h-3.5 w-3.5" /></Button></div></TableCell>
                                                    </TableRow>
                                                ))
                                            ) : ( <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground text-[10px]">Nenhum diagnóstico registrado.</TableCell></TableRow> )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="general" className="space-y-4 w-full box-border">
                            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:justify-between w-full">
                                <p className="text-[10px] sm:text-sm text-muted-foreground text-center sm:text-left">Base documental expandida.</p>
                                <Button onClick={() => handleOpenGeneralDialog()} size="sm" className="w-full sm:w-auto h-9 text-[10px] font-bold">
                                    <PlusCircle className="mr-1.5 h-3.5 w-3.5" /> Novo Documento
                                </Button>
                            </div>
                            <div className="rounded-md border bg-muted/5 overflow-hidden w-full box-border">
                                <div className="overflow-x-auto w-full scrollbar-hide">
                                    <Table className="w-full">
                                        <TableHeader><TableRow><TableHead className="px-3 h-10 text-[10px] sm:text-xs">Título</TableHead><TableHead className="hidden md:table-cell h-10 text-[10px] sm:text-xs">Data</TableHead><TableHead className="text-right px-3 h-10 text-[10px] sm:text-xs">Ações</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {isLoadingGeneral ? ( [1, 2].map((i) => <TableRow key={`skel-gen-${i}`}><TableCell colSpan={3} className="p-3"><Skeleton className="h-8 w-full" /></TableCell></TableRow>)
                                            ) : generalKnowledge && generalKnowledge.length > 0 ? (
                                                generalKnowledge.map(gen => (
                                                    <TableRow key={gen.id} className={cn(gen._isPending && "opacity-50")}>
                                                        <TableCell className="font-bold text-[10px] sm:text-xs px-3 truncate max-w-[120px] sm:max-w-none">{gen.title}<div className="text-[7px] text-muted-foreground mt-0.5">Status: {gen._isPending ? 'Sincronizando...' : 'Ativo'}</div></TableCell>
                                                        <TableCell className="hidden md:table-cell text-[10px] text-muted-foreground">{gen.createdAt instanceof Timestamp ? format(gen.createdAt.toDate(), 'dd/MM/yy') : '---'}</TableCell>
                                                        <TableCell className="text-right px-3"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenGeneralDialog(gen)}><Edit className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteGeneral(gen.id)}><Trash2 className="h-3.5 w-3.5" /></Button></div></TableCell>
                                                    </TableRow>
                                                ))
                                            ) : ( <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground text-[10px]">Nenhuma base documental registrada.</TableCell></TableRow> )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="landing" className="space-y-4 pb-20 w-full overflow-hidden px-2 box-border">
            <Card className="w-full overflow-hidden shadow-none border-primary/10 box-border">
              <CardHeader className="flex flex-col items-center text-center gap-3 sm:flex-row sm:justify-between sm:text-left p-3 sm:p-6 bg-muted/5 w-full">
                <div className="flex-1 min-w-0">
                  <CardTitle className="flex items-center justify-center sm:justify-start gap-2 text-base sm:text-2xl"><LayoutIcon className="h-5 w-5 text-primary shrink-0" /> Editor de Landing Page</CardTitle>
                  <CardDescription className="text-[10px] sm:text-sm text-center sm:text-left">Personalize a identidade visual do ecossistema.</CardDescription>
                </div>
                <Button variant="outline" className="w-full sm:w-auto h-9 text-[10px] gap-1.5 border-primary/40" onClick={() => setIsPreviewOpen(true)}>
                  <Eye className="h-4 w-4" /> Visualizar Mobile
                </Button>
              </CardHeader>
              <CardContent className="space-y-6 p-3 sm:p-6 w-full overflow-hidden box-border">
                <div className="grid gap-6 grid-cols-1 lg:grid-cols-2 w-full box-border">
                  <div className="space-y-4 p-3 border rounded-xl bg-muted/5 flex flex-col items-center sm:items-start w-full min-w-0 box-border">
                    <h3 className="font-bold text-xs sm:text-lg flex items-center justify-center sm:justify-start gap-2 border-b pb-2 w-full uppercase tracking-tighter"><ImageIcon className="h-4 w-4 text-primary" /> Identidade Visual</h3>
                    <div className="grid gap-4 text-center sm:text-left w-full">
                      <div className="space-y-2 w-full">
                        <Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">Logotipo Principal</Label>
                        <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-4 w-full">
                          <div className="h-14 w-14 sm:h-16 sm:w-16 bg-background rounded-lg border flex items-center justify-center p-2 shrink-0">
                            {cmsConfig.logoUrl ? <img src={cmsConfig.logoUrl} className="h-full w-full object-contain" /> : <Icons.logo className="h-8 w-8 text-primary" />}
                          </div>
                          <Button variant="outline" size="sm" className="w-full sm:w-auto h-8 text-[10px] border-primary/20" onClick={() => inputRefs.logoUrl.current?.click()}>
                            {uploadStates.logoUrl ? <Loader2 className="animate-spin h-3.5 w-3.5" /> : 'Alterar Marca'}
                          </Button>
                          <input type="file" ref={inputRefs.logoUrl} hidden onChange={(e) => handleImageUpload(e, 'logoUrl')} />
                        </div>
                      </div>
                      <div className="space-y-2 w-full">
                        <Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">Nome da Plataforma</Label>
                        <Input value={cmsConfig.appName || ''} onChange={(e) => setCmsConfig({...cmsConfig, appName: e.target.value})} className="h-9 text-[10px] sm:text-sm bg-muted/10 w-full" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4 p-3 border rounded-xl bg-muted/5 flex flex-col items-center sm:items-start w-full min-w-0 box-border">
                    <h3 className="font-bold text-xs sm:text-lg flex items-center justify-center sm:justify-start gap-2 border-b pb-2 w-full uppercase tracking-tighter"><LayoutIcon className="h-4 w-4 text-primary" /> Seção de Impacto (Hero)</h3>
                    <div className="grid gap-4 text-center sm:text-left w-full">
                      <div className="space-y-2 w-full"><Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">Título de Chamada</Label><Textarea value={cmsConfig.landingHeroTitle || ''} onChange={(e) => setCmsConfig({...cmsConfig, landingHeroTitle: e.target.value})} className="text-[10px] sm:text-sm h-16 bg-muted/10 w-full" /></div>
                      <div className="space-y-2 w-full"><Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">Subtítulo Explicativo</Label><Textarea value={cmsConfig.landingHeroSubtitle || ''} onChange={(e) => setCmsConfig({...cmsConfig, landingHeroSubtitle: e.target.value})} className="text-[10px] sm:text-sm h-16 bg-muted/10 w-full" /></div>
                      <div className="space-y-2 w-full">
                        <Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">Imagem de Fundo (Hero)</Label>
                        <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-4 w-full">
                          <div className="h-14 w-28 bg-background rounded-lg border overflow-hidden flex items-center justify-center shrink-0">
                            {cmsConfig.landingHeroImage ? <img src={cmsConfig.landingHeroImage} className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 opacity-20" />}
                          </div>
                          <Button variant="outline" size="sm" className="w-full sm:w-auto h-8 text-[10px] border-primary/20" onClick={() => inputRefs.landingHeroImage.current?.click()}>
                            {uploadStates.landingHeroImage ? <Loader2 className="animate-spin h-3.5 w-3.5" /> : 'Trocar Fundo'}
                          </Button>
                          <input type="file" ref={inputRefs.landingHeroImage} hidden onChange={(e) => handleImageUpload(e, 'landingHeroImage')} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4 p-3 border rounded-xl bg-muted/5 w-full overflow-hidden box-border">
                  <h3 className="font-bold text-xs sm:text-lg border-b pb-2 w-full uppercase tracking-tighter text-center sm:text-left">Pilares Funcionais (Destaques)</h3>
                  <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 w-full">
                    {[1, 2, 3, 4].map(num => (
                      <div key={num} className="space-y-2 p-2.5 border rounded-lg bg-background flex flex-col w-full shadow-none min-w-0 box-border">
                        <Label className="text-[8px] font-bold uppercase text-primary block">Pilar {num}</Label>
                        <Input placeholder="Título" value={(cmsConfig as any)[`landingFeature${num}Title`] || ''} onChange={(e) => setCmsConfig({...cmsConfig, [`landingFeature${num}Title`]: e.target.value})} className="h-7 text-[10px] font-bold bg-muted/5 w-full" />
                        <Textarea className="text-[9px] h-16 bg-muted/5 leading-tight w-full" placeholder="Descrição..." value={(cmsConfig as any)[`landingFeature${num}Desc`] || ''} onChange={(e) => setCmsConfig({...cmsConfig, [`landingFeature${num}Desc`]: e.target.value})} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-6 grid-cols-1 lg:grid-cols-2 w-full box-border">
                  <div className="space-y-4 p-3 border rounded-xl bg-muted/5 flex flex-col items-center sm:items-start w-full min-w-0 box-border">
                    <h3 className="font-bold text-xs sm:text-lg border-b pb-2 w-full uppercase tracking-tighter"><Smartphone className="h-4 w-4 text-primary inline-block mr-2" /> Mobile Focus</h3>
                    <div className="space-y-4 text-center sm:text-left w-full">
                      <div className="space-y-2 w-full"><Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">Título da Seção Mobile</Label><Input value={cmsConfig.landingMobileTitle || ''} onChange={(e) => setCmsConfig({...cmsConfig, landingMobileTitle: e.target.value})} className="h-9 text-[10px] sm:text-sm bg-muted/10 w-full" /></div>
                      <div className="space-y-2 w-full"><Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">Descrição Detalhada</Label><Textarea value={cmsConfig.landingMobileDesc || ''} onChange={(e) => setCmsConfig({...cmsConfig, landingMobileDesc: e.target.value})} className="text-[10px] sm:text-sm h-20 bg-muted/10 leading-tight w-full" /></div>
                      <div className="space-y-3 pt-4 border-t border-white/5 w-full">
                        <Label className="text-primary font-bold block text-[9px] uppercase tracking-widest text-center sm:text-left">Galeria de Previsualização (Carrossel)</Label>
                        <ScrollArea className="w-full whitespace-nowrap pb-2">
                          <div className="flex gap-3 p-1">
                            {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                              <div key={`carousel-slot-${idx}`} className="space-y-2 flex flex-col items-center shrink-0 w-24">
                                <div className="h-16 w-full rounded-lg border-2 border-primary/10 bg-black overflow-hidden flex items-center justify-center relative shadow-inner box-border">
                                  {cmsConfig.landingMobileCarousel?.[idx] ? ( <img src={cmsConfig.landingMobileCarousel[idx]} className="h-full w-full object-cover" /> ) : ( <span className="text-[8px] text-muted-foreground uppercase font-bold opacity-30">Slot {idx + 1}</span> )}
                                  {uploadStates[`landingMobileCarousel_${idx}`] && ( <div className="absolute inset-0 bg-background/80 flex items-center justify-center backdrop-blur-sm"><Loader2 className="h-4 w-4 animate-spin text-primary" /></div> )}
                                </div>
                                <Button variant="outline" size="sm" className="w-full text-[8px] h-6 px-0 font-bold border-primary/20 hover:bg-primary/5" onClick={() => inputRefs.carouselSlot.current[idx]?.click()}> {cmsConfig.landingMobileCarousel?.[idx] ? 'TROCAR' : 'SUBIR'} </Button>
                                <input type="file" ref={(el) => { if (inputRefs.carouselSlot.current) inputRefs.carouselSlot.current[idx] = el; }} style={{ display: 'none' }} onChange={(e) => handleImageUpload(e, 'landingMobileCarousel', idx)} />
                              </div>
                            ))}
                          </div>
                          <ScrollBar orientation="horizontal" />
                        </ScrollArea>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4 p-3 border rounded-xl bg-muted/5 flex flex-col items-center sm:items-start w-full min-w-0 box-border">
                    <h3 className="font-bold text-xs sm:text-lg border-b pb-2 w-full uppercase tracking-tighter"><Globe2 className="h-4 w-4 text-primary inline-block mr-2" /> Canais & Legais</h3>
                    <div className="space-y-4 text-center sm:text-left w-full">
                      <div className="space-y-2 w-full"><Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">Informações de Contato</Label><Input value={cmsConfig.footerContact || ''} onChange={(e) => setCmsConfig({...cmsConfig, footerContact: e.target.value})} className="h-9 text-[10px] sm:text-sm bg-muted/10 w-full" /></div>
                      <div className="space-y-2 w-full"><Label className="block text-[10px] sm:text-sm uppercase font-bold opacity-60">CNPJ / Registro Legal</Label><Input value={cmsConfig.footerCnpj || ''} onChange={(e) => setCmsConfig({...cmsConfig, footerCnpj: e.target.value})} className="h-9 text-[10px] sm:text-sm bg-muted/10 w-full" /></div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 p-3 border rounded-xl bg-muted/5 w-full overflow-hidden box-border">
                  <h3 className="font-headline text-xs sm:text-lg border-b pb-2 w-full uppercase tracking-widest text-center sm:text-left">Ativos Visuais (Hologramas)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full box-border">
                    <div className="space-y-4 border-r-0 md:border-r border-white/5 pr-0 md:pr-6 w-full box-border">
                      <h4 className="text-[9px] font-bold uppercase text-primary/60 flex items-center justify-center sm:justify-start gap-2"><Zap className="h-3 w-3" /> Silhuetas Dashboard</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                        <div className="space-y-2 text-center w-full box-border">
                            <Label className="text-[8px] uppercase font-bold opacity-50">Masc.</Label>
                            <div className="h-24 w-full bg-black/40 rounded-xl border border-white/5 p-1 flex items-center justify-center shadow-inner box-border">
                                {cmsConfig.hologramImageUrlMale ? <img src={cmsConfig.hologramImageUrlMale} className="h-full w-auto object-contain drop-shadow-[0_0_8px_cyan]" /> : <Icons.logo className="h-6 w-6 opacity-10" />}
                            </div>
                            <Button variant="outline" size="sm" className="w-full h-7 text-[8px] font-bold border-primary/20" onClick={() => inputRefs.hologramImageUrlMale.current?.click()}> {uploadStates.hologramImageUrlMale ? <Loader2 className="animate-spin h-3 w-3" /> : 'UPLOAD'} </Button>
                            <input type="file" ref={inputRefs.hologramImageUrlMale} style={{ display: 'none' }} onChange={(e) => handleImageUpload(e, 'hologramImageUrlMale')} />
                        </div>
                        <div className="space-y-2 text-center w-full box-border">
                            <Label className="text-[8px] uppercase font-bold opacity-50">Fem.</Label>
                            <div className="h-24 w-full bg-black/40 rounded-xl border border-white/5 p-1 flex items-center justify-center shadow-inner box-border">
                                {cmsConfig.hologramImageUrlFemale ? <img src={cmsConfig.hologramImageUrlFemale} className="h-full w-auto object-contain drop-shadow-[0_0_8px_pink]" /> : <Icons.logo className="h-6 w-6 opacity-10" />}
                            </div>
                            <Button variant="outline" size="sm" className="w-full h-7 text-[8px] font-bold border-primary/20" onClick={() => inputRefs.hologramImageUrlFemale.current?.click()}> {uploadStates.hologramImageUrlFemale ? <Loader2 className="animate-spin h-3 w-3" /> : 'UPLOAD'} </Button>
                            <input type="file" ref={inputRefs.hologramImageUrlFemale} style={{ display: 'none' }} onChange={(e) => handleImageUpload(e, 'hologramImageUrlFemale')} />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4 w-full box-border">
                      <h4 className="text-[9px] font-bold uppercase text-primary/60 flex items-center justify-center sm:justify-start gap-2"><MessageSquare className="h-3 w-3" /> Avatares Chat</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                        <div className="space-y-2 text-center w-full box-border">
                            <Label className="text-[8px] uppercase font-bold opacity-50">Versão M</Label>
                            <div className="h-24 w-full bg-black/40 rounded-xl border border-white/5 p-1 flex items-center justify-center box-border">
                                {cmsConfig.assistantImageUrl ? <Avatar className="h-12 w-12 border-2 border-primary shadow-lg"><AvatarImage src={cmsConfig.assistantImageUrl} className="object-cover" /><AvatarFallback>M</AvatarFallback></Avatar> : <Icons.logo className="h-6 w-6 opacity-10" />}
                            </div>
                            <Button variant="outline" size="sm" className="w-full h-7 text-[8px] font-bold border-primary/20" onClick={() => inputRefs.assistantImageUrl.current?.click()}> {uploadStates.assistantImageUrl ? <Loader2 className="animate-spin h-3 w-3" /> : 'UPLOAD'} </Button>
                            <input type="file" ref={inputRefs.assistantImageUrl} style={{ display: 'none' }} onChange={(e) => handleImageUpload(e, 'assistantImageUrl')} />
                        </div>
                        <div className="space-y-2 text-center w-full box-border">
                            <Label className="text-[8px] uppercase font-bold opacity-50">Versão F</Label>
                            <div className="h-24 w-full bg-black/40 rounded-xl border border-white/5 p-1 flex items-center justify-center box-border">
                                {cmsConfig.assistantImageUrlFemale ? <Avatar className="h-12 w-12 border-2 border-primary shadow-lg"><AvatarImage src={cmsConfig.assistantImageUrlFemale} className="object-cover" /><AvatarFallback>F</AvatarFallback></Avatar> : <Icons.logo className="h-6 w-6 opacity-10" />}
                            </div>
                            <Button variant="outline" size="sm" className="w-full h-7 text-[8px] font-bold border-primary/20" onClick={() => inputRefs.assistantImageUrlFemale.current?.click()}> {uploadStates.assistantImageUrlFemale ? <Loader2 className="animate-spin h-3 w-3" /> : 'UPLOAD'} </Button>
                            <input type="file" ref={inputRefs.assistantImageUrlFemale} style={{ display: 'none' }} onChange={(e) => handleImageUpload(e, 'assistantImageUrlFemale')} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="sticky bottom-0 bg-background/90 backdrop-blur-xl border-t p-3 sm:p-6 z-50 flex justify-center w-full">
                <Button onClick={handleSaveCMS} className="w-full h-10 text-xs sm:text-lg font-bold shadow-2xl shadow-primary/20 animate-neon-pulse !text-white" disabled={isSavingConfig}>
                  {isSavingConfig ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Database className="mr-2 h-4 w-4" />}
                  SALVAR PROTOCOLO GLOBAL
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
        
        <KeywordFormDialog open={isKeywordDialogOpen} onOpenChange={setIsKeywordDialogOpen} keywordToEdit={keywordToEdit} onSave={handleSaveKeyword} />
        <DiagnosticFormDialog open={isDiagnosticDialogOpen} onOpenChange={setIsDiagnosticDialogOpen} diagnosticToEdit={diagnosticToEdit} onSave={handleSaveDiagnostic} />
        <GeneralKnowledgeDialog open={isGeneralDialogOpen} onOpenChange={setIsGeneralDialogOpen} knowledgeToEdit={knowledgeToEdit} onSave={handleSaveGeneral} />
        
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-[400px] p-0 overflow-hidden border-none bg-background shadow-2xl rounded-[3rem] scrollbar-hide box-border">
            <DialogHeader className="sr-only"><DialogTitle>Preview Mobile</DialogTitle></DialogHeader>
            <div className="relative p-4 sm:p-8 flex items-center justify-center overflow-hidden scrollbar-hide min-h-[620px] sm:min-h-[700px] bg-background w-full box-border">
                <MobilePreview config={cmsConfig} />
            </div>
          </DialogContent>
        </Dialog>
    </div>
  );
}
