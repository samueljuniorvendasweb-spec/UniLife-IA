'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Zap, 
  ShieldCheck, 
  ShoppingCart, 
  MessageSquare, 
  Wallet, 
  Instagram, 
  Activity, 
  Briefcase, 
  CheckCircle2, 
  Lock, 
  Globe, 
  Loader2,
  Fingerprint,
  Cpu,
  ArrowRight,
  MonitorSmartphone,
  Plus,
  Trash2,
  AlertTriangle,
  RefreshCcw,
  ShieldAlert,
  Eye,
  Search
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useAuth } from '@/context/auth-provider';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, serverTimestamp, query } from 'firebase/firestore';

type Category = 'Consumo' | 'Comunicação' | 'Finanças' | 'Social' | 'Saúde' | 'Trabalho';
type SyncStatus = 'idle' | 'syncing' | 'success' | 'error' | 'captcha';

type IntegrationApp = {
  id: string;
  name: string;
  category: Category;
  description: string;
  icon?: any;
  iconName?: string;
  color: string;
  status: SyncStatus;
  lastSync?: string;
};

const INITIAL_APPS: IntegrationApp[] = [
  { id: 'ifood', name: 'iFood', category: 'Consumo', description: 'Monitora padrões de alimentação e automatiza pedidos saudáveis.', iconName: 'ShoppingCart', color: 'bg-red-500', status: 'idle' },
  { id: 'whatsapp', name: 'WhatsApp', category: 'Comunicação', description: 'Resume conversas críticas e identifica compromissos pendentes.', iconName: 'MessageSquare', color: 'bg-green-500', status: 'idle' },
  { id: 'nubank', name: 'Nubank', category: 'Finanças', description: 'Lê fluxos de gastos e cruza com seu diagnóstico de estresse.', iconName: 'Wallet', color: 'bg-purple-600', status: 'idle' },
  { id: 'instagram', name: 'Instagram', category: 'Social', description: 'Analisa o tempo de dopamina digital e sugere pausas de foco.', iconName: 'Instagram', color: 'bg-pink-500', status: 'idle' },
  { id: 'strava', name: 'Strava', category: 'Saúde', description: 'Sincroniza esforço físico com seu nível de energia vital.', iconName: 'Activity', color: 'bg-orange-600', status: 'idle' },
  { id: 'linkedin', name: 'LinkedIn', category: 'Trabalho', description: 'Monitora oportunidades e organiza sua rede profissional.', iconName: 'Briefcase', color: 'bg-blue-700', status: 'idle' },
];

const CATEGORIES: Category[] = ['Consumo', 'Comunicação', 'Finanças', 'Social', 'Saúde', 'Trabalho'];

const ICON_MAP: Record<string, any> = {
  ShoppingCart,
  MessageSquare,
  Wallet,
  Instagram,
  Activity,
  Briefcase,
  Globe,
  MonitorSmartphone,
};

export default function IntegrationsPage() {
  const { user } = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [apps, setApps] = useState<IntegrationApp[]>(INITIAL_APPS);
  const [showHandshakeModal, setShowHandshakeModal] = useState<IntegrationApp | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [newAppName, setNewAppName] = useState('');
  const [newAppCategory, setNewAppCategory] = useState<Category>('Consumo');
  const [newAppDesc, setNewAppDesc] = useState('');
  const [newAppIcon, setNewAppIcon] = useState<string>('MonitorSmartphone');

  useEffect(() => { setIsMounted(true); }, []);

  const integrationsQuery = useMemoFirebase(() => 
    (isMounted && user?.id) ? query(collection(db, 'users', user.id, 'integrations')) : null,
    [db, user?.id, isMounted]
  );
  const { data: dbIntegrations } = useCollection<{id: string, connected: boolean, status: SyncStatus}>(integrationsQuery);

  const connectedIds = useMemo(() => new Set(dbIntegrations?.filter(i => i.connected).map(i => i.id)), [dbIntegrations]);

  const handleSync = useCallback(async (app: IntegrationApp) => {
    if (!connectedIds.has(app.id) || !user?.id) return;

    const appRef = doc(db, 'users', user.id, 'integrations', app.id);
    await setDoc(appRef, { status: 'syncing' }, { merge: true });

    // Protocolo Shadow Driver: Emulação de Navegação
    setTimeout(async () => {
      const roll = Math.random();
      let newStatus: SyncStatus = 'success';
      
      // Simulação de intercorrências de navegação agentica
      if (roll > 0.95) newStatus = 'error';
      else if (roll > 0.85) newStatus = 'captcha';

      const payload = {
        status: newStatus,
        lastSync: newStatus === 'success' ? new Date().toISOString() : serverTimestamp(),
        // Mock de payload JSON estruturado para o backend agentico
        handshake: {
            action: "SYNC_SESSION",
            platform: app.id,
            intentScope: ["HISTORY", "USER_PROFILE"],
            priority: "MEDIUM"
        }
      };

      await setDoc(appRef, payload, { merge: true });

      if (newStatus === 'success') {
        toast({ title: 'Simbiose Ativa', description: `O Shadow Driver sincronizou os dados de ${app.name}.` });
      } else if (newStatus === 'captcha') {
        toast({ variant: 'destructive', title: 'Validação Requerida', description: `${app.name} solicita confirmação humana (CAPTCHA).` });
      }
    }, 3000);
  }, [connectedIds, user?.id, db, toast]);

  const handleActivateSimbiose = async (app: IntegrationApp) => {
    if (!user?.id) return;
    const appRef = doc(db, 'users', user.id, 'integrations', app.id);

    if (connectedIds.has(app.id)) {
      await deleteDoc(appRef);
      toast({ title: 'Sinal Encerrado', description: `O clone digital de ${app.name} foi removido do Vault.` });
      return;
    }
    setShowHandshakeModal(app);
  };

  const simulateHandshake = async () => {
    if (!showHandshakeModal || !user?.id) return;
    setIsVerifying(true);
    
    // Simulação da captura de Token de Sessão via Webview
    setTimeout(async () => {
      const appRef = doc(db, 'users', user.id, 'integrations', showHandshakeModal.id);
      await setDoc(appRef, {
        id: showHandshakeModal.id,
        name: showHandshakeModal.name,
        category: showHandshakeModal.category,
        connected: true,
        status: 'success',
        lastSync: new Date().toISOString(),
        updatedAt: serverTimestamp(),
        vaultBinding: "Hardware-Locked"
      });
      
      setIsVerifying(false);
      setShowHandshakeModal(null);
      toast({ title: 'Aperto de Mão Concluído!', description: `Sessão de ${showHandshakeModal.name} capturada e trancada no Vault.` });
    }, 2500);
  };

  const filteredApps = useMemo(() => {
    return apps.filter(app => 
        app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [apps, searchQuery]);

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 max-w-7xl mx-auto overflow-x-hidden">
      <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-3xl font-bold tracking-tight font-headline flex items-center justify-center sm:justify-start gap-3">
            <Zap className="h-6 w-6 sm:h-8 sm:w-8 text-primary animate-pulse" />
            Nexus Shadow: Simbiose Digital
          </h2>
          <p className="text-muted-foreground text-[10px] sm:text-base max-w-2xl">
            Zero API Integration: O assistente navega por você em um ambiente criptografado de ponta a ponta.
          </p>
        </div>
        <div className="flex flex-col items-center sm:items-end gap-1">
            <Badge variant="outline" className="h-8 sm:h-10 px-3 sm:px-4 gap-2 border-primary/20 bg-primary/5 text-primary text-[9px] sm:text-xs font-code">
                <ShieldCheck className="h-3.5 w-3.5 sm:h-4 w-4" /> VAULT: HARDWARE-LOCKED
            </Badge>
            <span className="text-[8px] text-muted-foreground uppercase font-bold tracking-widest">Protocolo v2.6.0 Ativo</span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
        <Card className="md:col-span-3 border-primary/10 bg-background/50 backdrop-blur-xl">
          <CardHeader className="border-b border-white/5 pb-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="text-center sm:text-left">
              <CardTitle className="text-sm sm:text-lg font-headline flex items-center justify-center sm:justify-start gap-2">
                <MonitorSmartphone className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                Galeria de Apps Vivos
              </CardTitle>
              <CardDescription className="text-[10px] sm:text-sm">Sem chaves técnicas. Apenas login e simbiose.</CardDescription>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Buscar plataforma..." 
                        className="pl-9 h-10 text-xs" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Button onClick={() => setShowAddModal(true)} size="sm" variant="outline" className="gap-2 h-10 text-[10px] sm:text-sm border-primary/20">
                    <Plus className="h-3.5 w-3.5" /> Sugerir App
                </Button>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <div className="space-y-8">
              {CATEGORIES.map(category => {
                const categoryApps = filteredApps.filter(app => app.category === category);
                if (categoryApps.length === 0) return null;
                return (
                  <div key={category} className="space-y-4">
                    <h3 className="text-[9px] sm:text-xs font-bold uppercase tracking-widest text-primary/60 border-l-2 border-primary pl-3 text-center sm:text-left">
                      {category}
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {categoryApps.map(app => {
                        const isConnected = connectedIds.has(app.id);
                        const dbData = dbIntegrations?.find(i => i.id === app.id);
                        const dbStatus = dbData?.status || app.status;
                        const AppIcon = ICON_MAP[app.iconName || 'MonitorSmartphone'] || MonitorSmartphone;

                        return (
                          <Card 
                            key={app.id} 
                            className={cn(
                              "relative overflow-hidden transition-all duration-500 group border-2",
                              isConnected ? "border-primary/40 bg-primary/5" : "border-white/5 opacity-80 hover:border-white/20"
                            )}
                          >
                            <CardContent className="p-3 sm:p-4 flex items-start gap-3 sm:gap-4">
                              <div className={cn(
                                "p-2 sm:p-3 rounded-xl shadow-lg shrink-0 transition-all duration-500",
                                isConnected ? app.color : "bg-muted grayscale",
                                "text-white"
                              )}>
                                <AppIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                              </div>
                              <div className="space-y-1.5 flex-1 min-w-0 text-center sm:text-left">
                                <div className="flex items-center justify-between">
                                  <h4 className="font-bold text-xs sm:text-sm truncate">{app.name}</h4>
                                  <div className="flex items-center gap-1">
                                    {isConnected && (
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-6 w-6 text-primary" 
                                        onClick={() => handleSync(app)}
                                        disabled={dbStatus === 'syncing'}
                                      >
                                        <RefreshCcw className={cn("h-3 w-3", dbStatus === 'syncing' && "animate-spin")} />
                                      </Button>
                                    )}
                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => handleActivateSimbiose(app)}>
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                                <p className="text-[8px] sm:text-[10px] text-muted-foreground line-clamp-2 leading-tight">
                                  {app.description}
                                </p>
                                {isConnected && (
                                  <div className="flex flex-col gap-1 pt-1">
                                    <div className="flex justify-between items-center text-[7px] sm:text-[9px] font-bold uppercase">
                                      <span className={cn(
                                        dbStatus === 'error' ? "text-destructive" : 
                                        dbStatus === 'captcha' ? "text-amber-500" : "text-primary"
                                      )}>
                                        {dbStatus === 'syncing' ? 'NAVEGANDO...' : 
                                         dbStatus === 'error' ? 'SESSÃO EXPIRADA' : 
                                         dbStatus === 'captcha' ? 'CAPTCHA REQUERIDO' : 'SIMBIOSE OK'}
                                      </span>
                                    </div>
                                    <Progress 
                                        value={dbStatus === 'syncing' ? 60 : 100} 
                                        className={cn("h-0.5", dbStatus === 'syncing' && "animate-pulse")} 
                                        indicatorClassName={dbStatus === 'error' ? "bg-destructive" : dbStatus === 'captcha' ? "bg-amber-500" : "bg-primary"}
                                    />
                                  </div>
                                )}
                                <Button 
                                  variant={isConnected ? "outline" : "default"} 
                                  size="sm" 
                                  className={cn("w-full h-7 text-[8px] sm:h-8 sm:text-[10px] font-bold mt-1", !isConnected && "!text-white")} 
                                  onClick={() => handleActivateSimbiose(app)}
                                >
                                  {isConnected ? 'DESATIVAR CLONE' : 'ATIVAR SIMBIOSE'}
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-primary/30 shadow-2xl overflow-hidden">
            <div className="bg-primary p-4 sm:p-6 text-center text-white">
              <Cpu className="h-8 w-8 sm:h-10 sm:w-10 mx-auto mb-2 animate-spin-slow" />
              <h3 className="font-headline text-lg sm:text-xl font-bold uppercase tracking-tighter !text-white">Shadow Driver</h3>
              <p className="text-[8px] sm:text-[10px] opacity-80 uppercase tracking-widest font-bold !text-white">Motor de Navegação Invisível</p>
            </div>
            <CardContent className="p-4 sm:p-6 space-y-4 text-center sm:text-left bg-background/50">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] sm:text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5"><Fingerprint className="h-3 w-3" /> Sessões no Vault:</span>
                  <span className="font-bold text-primary">{connectedIds.size}</span>
                </div>
                <div className="flex items-center justify-between text-[10px] sm:text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5"><ShieldCheck className="h-3 w-3" /> Hardware Binding:</span>
                  <Badge variant="outline" className="text-[7px] border-primary/20 text-primary">ATIVO</Badge>
                </div>
                <div className="flex items-center justify-between text-[10px] sm:text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5"><Eye className="h-3 w-3" /> Zero Knowledge:</span>
                  <Badge variant="outline" className="text-[7px] border-primary/20 text-primary">GARANTIDO</Badge>
                </div>
              </div>
              <div className="h-[1px] w-full bg-white/5" />
              <p className="text-[9px] sm:text-[10px] text-muted-foreground italic leading-relaxed text-center">
                "O Nexus Shadow emula sua visão para extrair contexto biossocial sem expor suas senhas."
              </p>
            </CardContent>
          </Card>

          <Card className="bg-muted/20 border-white/5">
            <CardHeader className="p-4 pb-2">
                <CardTitle className="text-xs uppercase font-bold text-primary/60">Log de Sincronia</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-2">
                <div className="text-[8px] font-code text-muted-foreground space-y-1">
                    <p className="text-primary">&gt; Inicializando ShadowDriver v2.6...</p>
                    <p>&gt; Vinculando sessões ao Enclave Seguro...</p>
                    {connectedIds.size > 0 ? (
                        <p className="text-chart-1">&gt; Pronto para navegar em {connectedIds.size} plataformas.</p>
                    ) : (
                        <p className="text-amber-500">&gt; Aguardando simbiose do usuário...</p>
                    )}
                </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal de Handshake (Aperto de Mão Digital) */}
      <Dialog open={!!showHandshakeModal} onOpenChange={(open) => !open && !isVerifying && setShowHandshakeModal(null)}>
        <DialogContent className="max-w-md border-primary/20 bg-background/95 backdrop-blur-xl p-6 rounded-2xl">
          <DialogHeader className="text-center items-center">
            <div className={cn("p-4 rounded-full mb-4 shadow-xl", showHandshakeModal?.color)}>
                {showHandshakeModal && (ICON_MAP[showHandshakeModal.iconName!] ? React.createElement(ICON_MAP[showHandshakeModal.iconName!], { className: "h-8 w-8 text-white" }) : <MonitorSmartphone className="h-8 w-8 text-white" />)}
            </div>
            <DialogTitle className="font-headline text-xl">Aperto de Mão Digital</DialogTitle>
            <DialogDescription className="text-xs text-center max-w-xs mx-auto">
              O assistente criará um clone digital seguro da sua sessão no <b>{showHandshakeModal?.name}</b>. Seus dados de login não sairão do celular.
            </DialogDescription>
          </DialogHeader>
          <div className="relative py-6 flex flex-col items-center justify-center border-2 border-dashed border-primary/20 rounded-xl bg-muted/30">
            {isVerifying ? (
              <div className="flex flex-col items-center gap-4 text-center p-4">
                <Loader2 className="h-10 w-10 text-primary animate-spin" />
                <p className="font-bold text-primary animate-pulse text-[10px] uppercase tracking-widest">Capturando Token de Sessão...</p>
                <div className="w-2/3 h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-primary animate-progress-fast" />
                </div>
              </div>
            ) : (
              <div className="space-y-4 w-full px-4 sm:px-8 flex flex-col items-center">
                <Button onClick={simulateHandshake} className="w-full h-12 text-sm font-bold bg-primary !text-white hover:bg-primary/90 shadow-lg shadow-primary/20">
                  LOGAR E ATIVAR SIMBIOSE
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <p className="text-[8px] text-muted-foreground text-center uppercase font-bold">
                    Ao continuar, você autoriza o assistente a ler dados em seu nome.
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Sugestão de Novo App */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-md border-primary/20 bg-background/95 backdrop-blur-xl p-6 rounded-2xl">
          <DialogHeader className="text-center items-center">
            <DialogTitle className="font-headline text-lg">Sugerir Nova Simbiose</DialogTitle>
            <DialogDescription className="text-xs">Qual plataforma o assistente deve aprender a navegar?</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-bold text-primary block">Plataforma</Label>
              <Input placeholder="Ex: Spotify, Uber, Slack..." value={newAppName} onChange={e => setNewAppName(e.target.value)} className="h-10 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-bold text-primary block">Categoria</Label>
              <Select onValueChange={(val: Category) => setNewAppCategory(val)} value={newAppCategory}>
                <SelectTrigger className="h-10 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(cat => <SelectItem key={cat} value={cat} className="text-xs">{cat}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => { setShowAddModal(false); toast({ title: "Sugestão Enviada", description: "Nossa IA começará a treinar a navegação para este app." }); }} disabled={!newAppName} className="w-full h-10 !text-white font-bold">ENVIAR PARA TREINAMENTO</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <style jsx global>{`
        @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin-slow 12s linear infinite; }
        @keyframes progress-fast { from { width: 0%; } to { width: 100%; } }
        .animate-progress-fast { animation: progress-fast 2.5s ease-in-out forwards; }
      `}</style>
    </div>
  );
}
