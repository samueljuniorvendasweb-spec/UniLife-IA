'use client';

import { useAuth } from '@/context/auth-provider';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { AppIdentity } from '@/components/shared/app-identity';
import { MainNav } from '@/components/dashboard/main-nav';
import { UserNav } from '@/components/dashboard/user-nav';
import { Icons } from '@/components/shared/icons';
import { SubscriptionBanner } from '@/components/dashboard/subscription-banner';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { FloatingAssistant } from '@/components/assistant/floating-assistant';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Info, Sparkles, BrainCircuit, ListChecks } from 'lucide-react';
import { ThemeToggle } from '@/components/dashboard/theme-toggle';
import { Separator } from '@/components/ui/separator';
import { StatusIndicators } from '@/components/dashboard/status-indicators';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { firebaseUser, loading } = useAuth();
  const pathname = usePathname();
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const savedTheme = localStorage.getItem('unilife-theme') as 'light' | 'dark';
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  // Sincroniza o tema com o elemento raiz para que portais (como a sidebar mobile) herdem os estilos
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const root = window.document.documentElement;
      root.classList.remove('light', 'dark');
      root.classList.add(theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('unilife-theme', newTheme);
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Icons.logo className="h-16 w-16 animate-pulse text-primary" />
          <p className="text-sm font-medium text-muted-foreground animate-pulse font-headline">Sincronizando UniLife IA...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return null;
  }

  return (
    <div className={theme}>
      <SidebarProvider>
        <div className="flex min-h-screen bg-background text-foreground transition-colors duration-300">
          <Sidebar>
            <SidebarHeader>
              <AppIdentity 
                variant="inverse" 
                layout="vertical" 
                onClick={() => setIsAboutOpen(true)} 
              />
            </SidebarHeader>
            <SidebarContent>
              <MainNav />
            </SidebarContent>
            <SidebarFooter>
              <UserNav />
            </SidebarFooter>
          </Sidebar>
          <SidebarInset className="flex flex-1 flex-col scrollbar-hide">
            <header className="flex h-16 items-center gap-2 sm:gap-4 border-b border-border/50 bg-background/50 px-4 backdrop-blur-md sticky top-0 z-30">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="h-4" />
              <ThemeToggle theme={theme} toggle={toggleTheme} />
              <StatusIndicators />
            </header>
            
            <SubscriptionBanner />
            
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="flex-1 flex flex-col"
              >
                {children}
              </motion.div>
            </AnimatePresence>
            
            <footer className="p-6 text-center text-xs text-muted-foreground pb-32">
              As análises e insights gerados pelo UniLife IA são baseados
              exclusivamente nos dados fornecidos por você. Esta plataforma atua
              como uma ferramenta de auxílio para seu autoconhecimento e
              organização diária. As informações aqui apresentadas não substituem,
              em nenhuma hipótese, o diagnóstico, a orientação ou o
              acompanhamento de profissionais especializados.
            </footer>
            <FloatingAssistant />
          </SidebarInset>
        </div>

        <Dialog open={isAboutOpen} onOpenChange={setIsAboutOpen}>
          <DialogContent className="max-w-2xl border-primary/20 bg-background/95 backdrop-blur-xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline text-primary">
                <Info className="h-6 w-6" />
                Sobre o UniLife IA
              </DialogTitle>
              <DialogDescription className="text-lg">
                Conheça a tecnologia por trás do seu diagnóstico sistêmico.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6 py-4">
              <div className="grid gap-6 md:grid-cols-3">
                <div className="space-y-2 text-center p-4 rounded-lg bg-muted/30 border border-primary/10">
                  <div className="mx-auto h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <ListChecks className="text-primary h-6 w-6" />
                  </div>
                  <h4 className="font-bold text-sm">1. Registro</h4>
                  <p className="text-xs text-muted-foreground">Você preenche seus diários de saúde, finanças e carreira.</p>
                </div>
                <div className="space-y-2 text-center p-4 rounded-lg bg-muted/30 border border-primary/10">
                  <div className="mx-auto h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <BrainCircuit className="text-primary h-6 w-6" />
                  </div>
                  <h4 className="font-bold text-sm">2. Análise</h4>
                  <p className="text-xs text-muted-foreground">Nossa IA cruza os dados para encontrar padrões invisíveis.</p>
                </div>
                <div className="space-y-2 text-center p-4 rounded-lg bg-muted/30 border border-primary/10">
                  <div className="mx-auto h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Sparkles className="text-primary h-6 w-6" />
                  </div>
                  <h4 className="font-bold text-sm">3. Evolução</h4>
                  <p className="text-xs text-muted-foreground">Você recebe um plano de ação prático para otimizar sua vida.</p>
                </div>
              </div>

              <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
                <p>
                  O UniLife IA foi projetado para ser o seu assistente de vida definitivo. Em vez de olhar para sua saúde ou suas finanças como caixas isoladas, nós entendemos que tudo está conectado.
                </p>
                <p>
                  Um problema na carreira pode afetar seu sono, que por sua vez afeta sua saúde física. Nossa missão é dar a você a <strong>clareza sistêmica</strong> necessária para tomar as melhores decisões.
                </p>
              </div>

              <div className="pt-4 border-t border-primary/10">
                <p className="text-[10px] text-center text-muted-foreground italic">
                  Aviso: As análises geradas baseiam-se nos dados fornecidos por você e não substituem o diagnóstico de profissionais especializados.
                </p>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </SidebarProvider>
    </div>
  );
}
