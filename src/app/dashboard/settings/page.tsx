'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { profileSchema, type ProfileSchema } from '@/lib/schemas';
import { useAuth } from '@/context/auth-provider';
import { usePlan } from '@/hooks/use-plan';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { ALL_BADGES } from '@/lib/badges';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useSearchParams, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAppConfig } from '@/hooks/use-app-config';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Loader2, 
  ShieldCheck, 
  Trophy, 
  ShieldAlert, 
  Zap, 
  PartyPopper, 
  Bot, 
  Trash2, 
  Mic, 
  UserCircle,
  Smartphone,
  Download,
  Info
} from 'lucide-react';
import { useState, useRef, useMemo, useEffect, Suspense } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, TooltipPortal } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

function SettingsContent() {
  const { user, updateUserProfile, deleteUserAccount } = useAuth();
  const { upgradeToWeekly, upgradeToPro, isAdmin, hasFullAccess, isMaster } = usePlan();
  const { config: appConfig } = useAppConfig();
  const { toast } = useToast();
  const db = useFirestore();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const form = useForm<ProfileSchema>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      age: user?.age || undefined,
      gender: user?.gender || undefined,
      weight: user?.weight || undefined,
      height: user?.height || undefined,
      assistantName: user?.assistantName || 'Uni',
      assistantGender: user?.assistantGender || 'female',
      assistantVoice: user?.assistantVoice || 'female',
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name || '',
        age: user.age,
        gender: user.gender,
        weight: user.weight,
        height: user.height,
        assistantName: user.assistantName || 'Uni',
        assistantGender: user.assistantGender || 'female',
        assistantVoice: user.assistantVoice || 'female',
      });
    }
  }, [user, form]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallApp = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstallPrompt(null);
        toast({ title: "UniLife Instalado!", description: "Aproveite seu assistente agora na tela inicial." });
      }
    } else {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
      if (isIOS) {
        setShowIOSInstructions(true);
      } else {
        toast({ title: "Já Instalado", description: "O UniLife já está pronto para uso ou seu navegador não suporta a instalação direta." });
      }
    }
  };

  useEffect(() => {
    const status = searchParams.get('status');
    if (status === 'success') {
      toast({
        title: 'Assinatura Ativada! 🎉',
        description: 'Parabéns! Seu acesso total foi liberado com sucesso.',
      });
      const newUrl = window.location.pathname;
      router.replace(newUrl);
    }
  }, [status, searchParams, toast, router]);

  const userId = user?.id;
  const badgesQuery = useMemoFirebase(() => {
    if (!userId || !db) return null;
    return collection(db, 'users', userId, 'user_badges');
  }, [userId, db]);

  const { data: earnedBadges } = useCollection<{id: string}>(badgesQuery);

  const userBadges = useMemo(() => {
    const earnedIds = new Set(earnedBadges?.map(b => b.id) || []);
    return ALL_BADGES.map(badge => ({
      ...badge,
      isEarned: earnedIds.has(badge.id),
    }));
  }, [earnedBadges]);

  const onSubmit = async (values: ProfileSchema) => {
    setIsSubmitting(true);
    try {
      const success = await updateUserProfile(values);
      if (success) {
        toast({ title: 'Perfil Sincronizado', description: 'Suas preferências foram salvas com sucesso.' });
      } else {
        throw new Error('Falha ao atualizar perfil');
      }
    } catch (error) {
      toast({ variant: 'destructive', title: 'Erro na Sincronização', description: 'Não foi possível salvar suas alterações agora.' });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!hasFullAccess) {
        toast({ variant: 'destructive', title: 'Acesso Restrito', description: 'O upload de fotos de perfil é exclusivo para planos pagos.' });
        return;
    }
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploading(true);

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dyywattlc';
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'ml_default';

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    try {
        const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: formData });
        if (!response.ok) throw new Error('Falha no upload Cloudinary.');
        const data = await response.json();
        await updateUserProfile({ avatarUrl: data.secure_url });
        toast({ title: 'Bio-Foto Atualizada', description: 'Sua nova imagem está ativa em todo o sistema.' });
    } catch (error) {
        toast({ variant: 'destructive', title: 'Erro no Upload', description: 'Não foi possível enviar sua imagem.' });
    } finally {
        setIsUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    setIsUploading(true);
    try {
      await updateUserProfile({ avatarUrl: '' });
      toast({ title: 'Foto Removida', description: 'Sua bio-foto foi removida com sucesso.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível remover sua imagem.' });
    } finally {
      setIsUploading(false);
    }
  };

  const expirationDate = user?.expiresAt ? format(user.expiresAt.toDate(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : null;

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 md:p-8 pt-6 max-w-full overflow-x-hidden">
      <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <h2 className="text-xl sm:text-3xl font-bold tracking-tight font-headline text-primary">Centro de Comando</h2>
      </div>
      
      {isMaster && (
          <Alert className="bg-primary/10 border-primary shadow-[0_0_20px_hsl(var(--primary)/0.2)] text-center sm:text-left">
            <ShieldCheck className="h-5 w-5 text-primary mx-auto sm:mx-0" />
            <AlertTitle className="font-headline text-primary text-sm sm:text-lg">ADMIN MASTER SESSIONS</AlertTitle>
            <AlertDescription className="text-[10px] sm:text-sm font-code dark:text-white text-foreground">AUTORIDADE SUPREMA DETECTADA. ACESSO VITALÍCIO TOTAL ATIVO.</AlertDescription>
          </Alert>
      )}

      {user?.role === 'premium' && expirationDate && !isMaster && (
          <Alert className="bg-chart-1/10 border-chart-1/50 text-chart-1 shadow-lg animate-in fade-in text-center sm:text-left">
            <PartyPopper className="h-5 w-5 mx-auto sm:mx-0" />
            <AlertTitle className="font-bold text-sm sm:text-base">Assinatura Ativa</AlertTitle>
            <AlertDescription className="text-[10px] sm:text-sm dark:text-white text-foreground">Seu protocolo de acesso está garantido até <b>{expirationDate}</b>.</AlertDescription>
          </Alert>
      )}

      <div className="grid gap-6 sm:gap-8 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6 sm:space-y-8">
              <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 sm:space-y-8">
                      <Card className="border-primary/10">
                          <CardHeader className="border-b border-white/5 bg-white/5 flex flex-col items-center text-center sm:items-start sm:text-left p-4 sm:p-6">
                              <CardTitle className="flex items-center gap-2 text-primary text-base sm:text-xl">
                                <UserCircle className="h-5 w-5" />
                                Perfil Biométrico
                              </CardTitle>
                              <CardDescription className="text-[10px] sm:text-sm">Mantenha sua base de dados atualizada para diagnósticos de alta precisão.</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-6 sm:space-y-8 pt-6">
                              <div className="flex flex-col items-center space-y-4 sm:flex-row sm:space-x-6 sm:space-y-0">
                                  <div className="relative group">
                                      <div className="absolute -inset-1 bg-primary/20 rounded-full blur opacity-0 group-hover:opacity-100 transition duration-500" />
                                      <Avatar className="h-20 w-20 sm:h-24 sm:w-24 border-2 border-primary/20 ring-4 ring-black shadow-xl">
                                          <AvatarImage src={user?.avatarUrl || undefined} className="object-cover" />
                                          <AvatarFallback className="text-xl sm:text-2xl font-bold bg-muted">{user?.name ? user.name[0] : 'U'}</AvatarFallback>
                                      </Avatar>
                                  </div>
                                  <div className="space-y-2 text-center sm:text-left">
                                      <input type="file" ref={fileInputRef} onChange={handleImageUpload} hidden accept="image/*" />
                                      <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                                          <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={!hasFullAccess} className="h-8 sm:h-10 text-[10px] sm:text-sm border-primary/20 text-primary hover:bg-primary/10">
                                              {isUploading ? <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin mr-1 sm:mr-2" /> : <Zap className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />}
                                              Alterar Foto {!hasFullAccess && '(PRO)'}
                                          </Button>
                                          {user?.avatarUrl && (
                                              <Button type="button" variant="ghost" size="sm" onClick={handleRemoveImage} disabled={isUploading} className="h-8 sm:h-10 text-[10px] sm:text-sm text-destructive hover:text-destructive hover:bg-destructive/10">
                                                  <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                                                  Remover
                                              </Button>
                                          )}
                                      </div>
                                      <p className="text-[8px] sm:text-[10px] text-muted-foreground uppercase tracking-widest">Resolução ideal: 512x512px</p>
                                  </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                  <FormField name="name" control={form.control} render={({ field }) => (
                                      <FormItem>
                                          <FormLabel className="block text-center sm:text-left text-[10px] sm:text-xs">Nome Completo</FormLabel>
                                          <FormControl><Input {...field} className="h-8 sm:h-10 text-xs sm:text-sm text-center sm:text-left bg-black/5 dark:bg-black/20 focus:border-primary" value={field.value ?? ""} /></FormControl>
                                          <FormMessage />
                                      </FormItem>
                                  )} />
                                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                      <FormField name="age" control={form.control} render={({ field }) => (
                                          <FormItem>
                                              <FormLabel className="block text-center sm:text-left text-[10px] sm:text-xs">Idade</FormLabel>
                                              <FormControl><Input type="number" {...field} className="h-8 sm:h-10 text-xs sm:text-sm text-center sm:text-left bg-black/5 dark:bg-black/20 focus:border-primary" value={field.value ?? ""} /></FormControl>
                                          </FormItem>
                                      )} />
                                      <FormField name="gender" control={form.control} render={({ field }) => (
                                          <FormItem>
                                              <FormLabel className="block text-center sm:text-left text-[10px] sm:text-xs">Gênero</FormLabel>
                                              <Select onValueChange={field.onChange} value={field.value}>
                                                  <FormControl><SelectTrigger className="h-8 sm:h-10 text-xs sm:text-sm bg-black/5 dark:bg-black/20 focus:border-primary"><SelectValue /></SelectTrigger></FormControl>
                                                  <SelectContent>
                                                      <SelectItem value="male">Masculino</SelectItem>
                                                      <SelectItem value="female">Feminino</SelectItem>
                                                      <SelectItem value="other">Outro</SelectItem>
                                                  </SelectContent>
                                              </Select>
                                          </FormItem>
                                      )} />
                                  </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3 sm:gap-6">
                                  <FormField name="weight" control={form.control} render={({ field }) => (
                                      <FormItem>
                                          <FormLabel className="block text-center sm:text-left text-[10px] sm:text-xs">Peso (kg)</FormLabel>
                                          <FormControl><Input type="number" step="0.1" {...field} className="h-8 sm:h-10 text-xs sm:text-sm text-center sm:text-left bg-black/5 dark:bg-black/20 focus:border-primary" value={field.value ?? ""} /></FormControl>
                                      </FormItem>
                                  )} />
                                  <FormField name="height" control={form.control} render={({ field }) => (
                                      <FormItem>
                                          <FormLabel className="block text-center sm:text-left text-[10px] sm:text-xs">Altura (m)</FormLabel>
                                          <FormControl><Input type="number" step="0.01" {...field} className="h-8 sm:h-10 text-xs sm:text-sm text-center sm:text-left bg-black/5 dark:bg-black/20 focus:border-primary" value={field.value ?? ""} /></FormControl>
                                      </FormItem>
                                  )} />
                              </div>

                              <Separator className="bg-white/5" />

                              <div className="space-y-4 sm:space-y-6">
                                  <div className="space-y-1 text-center sm:text-left">
                                      <h3 className="font-headline text-base sm:text-lg font-bold flex items-center justify-center sm:justify-start gap-2 text-primary">
                                          <Bot className="h-4 w-4 sm:h-5 sm:w-5" />
                                          Configuração do Assistente
                                      </h3>
                                      <p className="text-[10px] sm:text-sm text-muted-foreground">Personalize a identidade da sua interface de IA.</p>
                                  </div>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                      <FormField name="assistantGender" control={form.control} render={({ field }) => (
                                          <FormItem>
                                              <FormLabel className="block text-center sm:text-left text-[10px] sm:text-xs">Identidade Visual</FormLabel>
                                              <Select onValueChange={field.onChange} value={field.value}>
                                                  <FormControl><SelectTrigger className="h-8 sm:h-10 text-xs sm:text-sm bg-black/5 dark:bg-black/20 focus:border-primary"><SelectValue /></SelectTrigger></FormControl>
                                                  <SelectContent>
                                                      <SelectItem value="male">Masculino (Avatar)</SelectItem>
                                                      <SelectItem value="female">Feminino (Avatar)</SelectItem>
                                                  </SelectContent>
                                              </Select>
                                              <FormDescription className="text-[8px] sm:text-[10px] text-center sm:text-left">Altera o holograma e avatar do chat.</FormDescription>
                                          </FormItem>
                                      )} />

                                      <FormField name="assistantVoice" control={form.control} render={({ field }) => (
                                          <FormItem>
                                              <FormLabel className="flex items-center justify-center sm:justify-start gap-2 text-[10px] sm:text-xs">
                                                  Voz
                                                  <Mic className="h-3 w-3 text-muted-foreground" />
                                              </FormLabel>
                                              <Select onValueChange={field.onChange} value={field.value}>
                                                  <FormControl><SelectTrigger className="h-8 sm:h-10 text-xs sm:text-sm bg-black/5 dark:bg-black/20 focus:border-primary"><SelectValue /></SelectTrigger></FormControl>
                                                  <SelectContent>
                                                      <SelectItem value="male">Masculino (Puck)</SelectItem>
                                                      <SelectItem value="female">Feminino (Aoede)</SelectItem>
                                                  </SelectContent>
                                              </Select>
                                              <FormDescription className="text-[8px] sm:text-[10px] text-center sm:text-left">Exclusivo para interação por áudio.</FormDescription>
                                          </FormItem>
                                      )} />
                                  </div>
                                  
                                  <FormField name="assistantName" control={form.control} render={({ field }) => (
                                      <FormItem>
                                          <FormLabel className="block text-center sm:text-left text-[10px] sm:text-xs">Protocolo de Nome</FormLabel>
                                          <FormControl><Input {...field} className="h-8 sm:h-10 text-xs sm:text-sm text-center sm:text-left bg-black/5 dark:bg-black/20 focus:border-primary" value={field.value ?? ""} placeholder="Como você deseja chamar seu assistente?" /></FormControl>
                                          <FormMessage />
                                      </FormItem>
                                  )} />
                              </div>
                          </CardContent>
                          <CardFooter className="bg-white/5 border-t border-white/5 p-4 sm:p-6">
                              <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto font-bold px-8 h-9 sm:h-10 text-xs sm:text-sm bg-primary !text-white hover:bg-primary/90">
                                  {isSubmitting && <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin mr-2" />}
                                  SALVAR PREFERÊNCIAS
                              </Button>
                          </CardFooter>
                      </Card>
                  </form>
              </Form>

              <Card className="border-primary/10 overflow-hidden">
                  <CardHeader className="bg-white/5 border-b border-white/5 flex flex-col items-center text-center sm:items-start sm:text-left p-4 sm:p-6">
                    <CardTitle className="flex items-center gap-2 text-primary text-base sm:text-xl">
                        <Trophy className="text-amber-500 h-5 w-5" />
                        Arquivo de Conquistas
                    </CardTitle>
                    <CardDescription className="text-[10px] sm:text-sm">Badges desbloqueadas através da Maestria de Sincronia.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 sm:p-8">
                      <div className="flex flex-wrap gap-4 sm:gap-6 justify-center sm:justify-start">
                          {userBadges.map((badge) => (
                              <TooltipProvider key={badge.id} delayDuration={300}>
                                  <Tooltip>
                                      <TooltipTrigger asChild>
                                          <div className={cn(
                                              "relative p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 transition-all duration-500 flex items-center justify-center cursor-help",
                                              badge.isEarned 
                                                ? 'bg-amber-500/10 border-amber-500 text-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.2)]' 
                                                : 'bg-muted/30 border-white/5 text-muted-foreground opacity-30 grayscale'
                                          )}>
                                              <badge.icon className={cn("h-8 w-8 sm:h-10 sm:w-10", badge.isEarned && "animate-pulse")} />
                                              {badge.isEarned && <div className="absolute -top-1 -right-1 h-2 w-2 sm:h-3 sm:w-3 bg-amber-500 rounded-full border-2 border-black" />}
                                          </div>
                                      </TooltipTrigger>
                                      <TooltipPortal>
                                        <TooltipContent side="top" className="z-[100] bg-black/95 border-amber-500/50 p-3 max-w-[200px] text-white">
                                            <p className="font-bold text-amber-500 mb-1">{badge.title}</p>
                                            <p className="text-xs leading-tight text-white/90">{badge.description}</p>
                                            {badge.isEarned && <p className="text-[10px] mt-2 font-code text-amber-500/60">STATUS: CONQUISTADO</p>}
                                        </TooltipContent>
                                      </TooltipPortal>
                                  </Tooltip>
                              </TooltipProvider>
                          ))}
                      </div>
                  </CardContent>
              </Card>
          </div>

          <div className="space-y-4 sm:space-y-6">
              <Card className="border-primary/30 shadow-2xl shadow-primary/5 overflow-hidden">
                  <div className="bg-primary p-4 sm:p-6 text-center">
                      <Smartphone className="h-8 w-8 sm:h-10 sm:w-10 mx-auto mb-2 drop-shadow-[0_0_10px_white] text-white !text-white" />
                      <h3 className="font-headline text-lg sm:text-xl font-bold uppercase tracking-tighter text-white !text-white">Acesso Mobile</h3>
                      <p className="text-[10px] opacity-80 font-medium text-white !text-white">USE O UNILIFE COMO UM APP NATIVO</p>
                  </div>
                  <CardContent className="p-4 sm:p-6 space-y-4 bg-background/50 text-center sm:text-left">
                      <div className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          Adicione o UniLife à sua tela inicial para um acesso instantâneo e uma experiência imersiva.
                      </div>
                      <Button onClick={handleInstallApp} className="w-full font-bold h-9 sm:h-10 text-xs sm:text-sm bg-primary !text-white hover:bg-primary/90">
                          <Download className="mr-2 h-4 w-4" />
                          INSTALAR NO CELULAR
                      </Button>
                      <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/30 border border-white/5 text-left">
                          <Info className="h-3 w-3 sm:h-4 sm:w-4 text-primary shrink-0 mt-0.5" />
                          <p className="text-[8px] sm:text-[10px] text-muted-foreground">
                              Após instalar, você será direcionado para o login automaticamente.
                          </p>
                      </div>
                  </CardContent>
              </Card>

              <Card className="border-primary/30 shadow-2xl shadow-primary/5 overflow-hidden">
                  <div className="bg-primary p-4 sm:p-6 text-center">
                      <Zap className="h-8 w-8 sm:h-10 sm:w-10 mx-auto mb-2 drop-shadow-[0_0_10px_white] text-white !text-white" />
                      <h3 className="font-headline text-lg sm:text-xl font-bold uppercase tracking-tighter text-white !text-white">Plano Ativo</h3>
                      <p className="text-[10px] opacity-80 font-medium text-white !text-white">POTENCIALIZE SUA EVOLUÇÃO</p>
                  </div>
                  <CardContent className="p-4 sm:p-6 space-y-4 bg-background/50">
                      <div className="space-y-3">
                          <div className={cn(
                              "p-3 rounded-xl border-2 transition-all",
                              user?.plan === 'weekly' ? 'border-chart-1 bg-primary/5' : 'border-white/5 hover:border-primary/20'
                          )}>
                              <div className="flex justify-between items-start mb-1.5">
                                  <div className="text-left">
                                      <h4 className="font-bold text-xs text-foreground">Protocolo Trial</h4>
                                      <p className="text-[8px] sm:text-[10px] text-muted-foreground">{appConfig.daysWeekly || 7} dias totais</p>
                                  </div>
                                  <span className="text-sm sm:text-lg font-headline text-primary">R$ {(appConfig.priceWeekly || 4.90).toFixed(2)}</span>
                              </div>
                              <Button className={cn("w-full h-8 text-[10px] font-bold", user?.plan === 'weekly' ? 'bg-chart-1 !text-white' : 'bg-primary !text-white hover:bg-primary/90')} size="sm" onClick={upgradeToWeekly} disabled={isMaster || user?.plan === 'pro'}>
                                  {user?.plan === 'weekly' ? 'ATIVA' : 'SELECIONAR'}
                              </Button>
                          </div>

                          <div className={cn(
                              "p-3 rounded-xl border-2 relative transition-all",
                              user?.plan === 'pro' ? 'border-chart-1 bg-primary/5' : 'border-white/5 hover:border-primary/40 shadow-lg'
                          )}>
                              {user?.plan !== 'pro' && (
                                <div className="absolute -top-2.5 right-3 bg-amber-500 text-[8px] font-bold px-2 py-0.5 rounded-full text-white uppercase tracking-widest shadow-lg">CORE PRO</div>
                              )}
                              <div className="flex justify-between items-start mb-1.5">
                                  <div className="text-left">
                                      <h4 className="font-bold text-xs text-foreground">Protocolo Pro</h4>
                                      <p className="text-[8px] sm:text-[10px] text-muted-foreground">{appConfig.daysPro || 30} dias + Bio-Voz</p>
                                  </div>
                                  <span className="text-sm sm:text-lg font-headline text-primary">R$ {(appConfig.pricePro || 14.90).toFixed(2)}</span>
                              </div>
                              <Button className={cn("w-full h-8 text-[10px] font-bold", user?.plan === 'pro' ? 'bg-chart-1 !text-white' : 'bg-primary !text-white hover:bg-primary/90')} size="sm" onClick={upgradeToPro} disabled={isMaster}>
                                  {user?.plan === 'pro' ? 'ATIVA' : 'UPGRADE AGORA'}
                              </Button>
                          </div>
                      </div>

                      <div className="text-[8px] sm:text-[10px] text-muted-foreground/60 space-y-1 border-t border-white/5 pt-3 text-center sm:text-left">
                          <div className="flex items-center justify-center sm:justify-start gap-1.5"><div className="h-1 w-1 bg-primary rounded-full" /> <span>Pagamento via Mercado Pago.</span></div>
                          <div className="flex items-center justify-center sm:justify-start gap-1.5"><div className="h-1 w-1 bg-primary rounded-full" /> <span>Liberação imediata.</span></div>
                      </div>
                  </CardContent>
              </Card>

              <Card className="border-destructive/20 bg-destructive/5 hover:bg-destructive/10 transition-colors">
                  <CardHeader className="flex flex-col items-center text-center sm:items-start sm:text-left p-4 sm:p-6">
                    <CardTitle className="text-xs sm:text-sm text-destructive flex items-center gap-2 font-headline uppercase tracking-tighter">
                      <ShieldAlert className="h-4 w-4" />
                      Zona de Expurgo
                    </CardTitle>
                    <CardDescription className="text-[10px]">Ações irreversíveis de exclusão de dados.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 pt-0">
                      <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" className="w-full gap-2 h-9 sm:h-10 text-xs sm:text-sm font-bold opacity-80 hover:opacity-100 !text-white">
                              <Trash2 className="h-4 w-4" />
                              EXCLUIR CONTA
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="max-w-[90vw] sm:max-w-lg border-destructive/20 bg-black/95 backdrop-blur-xl">
                              <AlertDialogHeader className="text-center sm:text-left">
                                  <AlertDialogTitle className="flex items-center justify-center sm:justify-start gap-2 text-destructive font-headline text-base sm:text-lg">
                                    <ShieldAlert className="h-5 w-5 sm:h-6 sm:w-6" />
                                    CONFIRMAR EXCLUSÃO?
                                  </AlertDialogTitle>
                                  <AlertDialogDescription className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                                      Esta operação irá <b>apagar permanentemente</b> todos os seus registros biométricos, diários e metas. 
                                      <br /><br />
                                      <span className="text-destructive font-bold">Ação irreversível.</span>
                                  </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="mt-4 sm:mt-6 flex flex-col-reverse sm:flex-row gap-2">
                                  <AlertDialogCancel className="h-9 text-xs sm:h-10 sm:text-sm border-white/10 hover:bg-white/5 w-full sm:w-auto">ABORTAR</AlertDialogCancel>
                                  <AlertDialogAction onClick={deleteUserAccount} className="h-9 text-xs sm:h-10 sm:text-sm bg-destructive hover:bg-destructive/90 !text-white font-bold w-full sm:w-auto">
                                      SIM, EXCLUIR
                                  </AlertDialogAction>
                              </AlertDialogFooter>
                          </AlertDialogContent>
                      </AlertDialog>
                  </CardContent>
              </Card>
          </div>
      </div>

      <Dialog open={showIOSInstructions} onOpenChange={setShowIOSInstructions}>
        <DialogContent className="max-w-xs border-primary/20 bg-background/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="font-headline text-primary text-center">Instalar no iPhone</DialogTitle>
            <DialogDescription className="text-xs text-center">Siga os passos abaixo:</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/20 h-6 w-6 rounded-full flex items-center justify-center font-bold text-primary text-[10px]">1</div>
              <p className="text-xs">Toque no ícone de <b>Compartilhar</b>.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-primary/20 h-6 w-6 rounded-full flex items-center justify-center font-bold text-primary text-[10px]">2</div>
              <p className="text-xs">Toque em <b>Adicionar à Tela de Início</b>.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-primary/20 h-6 w-6 rounded-full flex items-center justify-center font-bold text-primary text-[10px]">3</div>
              <p className="text-xs">Toque em <b>Adicionar</b> no canto superior.</p>
            </div>
          </div>
          <Button onClick={() => setShowIOSInstructions(false)} className="w-full mt-4 font-bold bg-primary !text-white text-xs">ENTENDI</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center bg-background"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
      <SettingsContent />
    </Suspense>
  );
}
