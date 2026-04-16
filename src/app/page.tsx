'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { AppIdentity } from '@/components/shared/app-identity';
import {
  ArrowRight,
  HeartPulse,
  Landmark,
  Rocket,
  Smile,
  Smartphone,
  Download,
  Menu,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppConfig } from '@/hooks/use-app-config';
import { Icons } from '@/components/shared/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { useState, useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';

export default function Home() {
  const { config, loading } = useAppConfig();
  const { toast } = useToast();
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const autoplayPlugin = useMemo(() => Autoplay({ delay: 6000, stopOnInteraction: false }), []);
  const [emblaRef] = useEmblaCarousel({ loop: true }, [autoplayPlugin]);

  const features = useMemo(() => [
    {
      icon: <HeartPulse className="h-10 w-10 text-primary" />,
      title: config.landingFeature1Title,
      description: config.landingFeature1Desc,
      containerClasses: 'bg-primary/5 group-hover:bg-primary/10 group-hover:shadow-[0_0_20px_hsl(var(--primary)/0.4)]',
      ringClasses: 'bg-primary/10 ring-primary/20',
    },
    {
      icon: <Smile className="h-10 w-10 text-primary" />,
      title: config.landingFeature2Title,
      description: config.landingFeature2Desc,
      containerClasses: 'bg-primary/5 group-hover:bg-primary/10 group-hover:shadow-[0_0_20px_hsl(var(--primary)/0.4)]',
      ringClasses: 'bg-primary/10 ring-primary/20',
    },
    {
      icon: <Landmark className="h-10 w-10 text-primary" />,
      title: config.landingFeature3Title,
      description: config.landingFeature3Desc,
      containerClasses: 'bg-primary/5 group-hover:bg-primary/10 group-hover:shadow-[0_0_20px_hsl(var(--primary)/0.4)]',
      ringClasses: 'bg-primary/10 ring-primary/20',
    },
    {
      icon: <Rocket className="h-10 w-10 text-primary" />,
      title: config.landingFeature4Title,
      description: config.landingFeature4Desc,
      containerClasses: 'bg-primary/5 group-hover:bg-primary/10 group-hover:shadow-[0_0_20px_hsl(var(--primary)/0.4)]',
      ringClasses: 'bg-primary/10 ring-primary/20',
    },
  ], [config]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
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
        toast({ title: "Quase Pronto!", description: "O UniLife já está pronto para uso ou seu navegador não suporta a instalação direta." });
      }
    }
  };

  const carouselImages = config.landingMobileCarousel?.filter(img => !!img) || [];

  if (!isMounted) return null;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground overflow-x-hidden box-border">
      <header className="sticky top-0 z-40 w-full border-b border-border/40 bg-background/60 backdrop-blur-lg">
        <div className="container flex h-20 items-center justify-between px-4 mx-auto">
          <AppIdentity layout="horizontal" />
          
          <nav className="hidden items-center space-x-8 md:flex">
            <Link href="#features" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Funcionalidades</Link>
            <Link href="#mobile" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">App Mobile</Link>
            <Link href="/lgpd" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Privacidade</Link>
            <Link href="/login" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Login</Link>
            <Button asChild className="rounded-full" variant="default">
              <Link href="/login">Começar Gratuitamente <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <Button asChild variant="default" className="rounded-full h-9 px-4 text-xs font-bold bg-primary text-white">
              <Link href="/login">Entrar</Link>
            </Button>
            
            <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-10 w-10">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="bg-background/95 backdrop-blur-xl border-primary/20">
                <SheetHeader className="text-left pb-6 border-b border-white/5">
                  <SheetTitle><AppIdentity layout="horizontal" /></SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-6 pt-8">
                  <Link href="#features" onClick={() => setIsMenuOpen(false)} className="text-lg font-headline uppercase tracking-tighter text-primary">Funcionalidades</Link>
                  <Link href="#mobile" onClick={() => setIsMenuOpen(false)} className="text-lg font-headline uppercase tracking-tighter text-primary">App Mobile</Link>
                  <Link href="/lgpd" onClick={() => setIsMenuOpen(false)} className="text-lg font-headline uppercase tracking-tighter text-primary">Privacidade & LGPD</Link>
                  <Link href="/login" onClick={() => setIsMenuOpen(false)} className="text-lg font-headline uppercase tracking-tighter text-primary">Acessar Conta</Link>
                  <Separator className="bg-white/5" />
                  <Button asChild className="w-full h-12 rounded-xl font-bold" onClick={() => setIsMenuOpen(false)}>
                    <Link href="/login">Começar Gratuitamente</Link>
                  </Button>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-grow w-full overflow-x-hidden">
        {/* HERO SECTION */}
        <section className="relative w-full min-h-screen flex flex-col items-center justify-center bg-white overflow-hidden">
          {!loading && config.landingHeroImage && (
            <div className="absolute inset-0 z-0 h-full w-full pointer-events-none">
              <img 
                src={config.landingHeroImage} 
                alt="" 
                className="h-full w-full object-cover opacity-100" 
              />
              <div className="absolute inset-0 bg-black/5" />
            </div>
          )}

          <div className="container relative z-10 flex flex-col items-center text-center px-4 py-10 sm:py-20 mx-auto w-full">
            <div className="mb-8 sm:mb-14 filter drop-shadow-[0_20px_60px_rgba(0,0,0,0.8)] transition-transform hover:scale-105 duration-500 max-w-full">
              {loading ? (
                <Skeleton className="h-40 w-40 sm:h-64 sm:w-64 rounded-full" />
              ) : config.logoUrl ? (
                <img 
                  src={config.logoUrl} 
                  alt="Logo UniLife" 
                  className="h-[200px] sm:h-[650px] w-auto object-contain max-w-full" 
                />
              ) : (
                <Icons.logo className="h-[200px] sm:h-[650px] w-auto text-primary max-w-full" />
              )}
            </div>

            <h1 className="font-headline text-3xl sm:text-6xl md:text-8xl font-bold tracking-tighter text-primary uppercase drop-shadow-[0_10px_40px_rgba(0,0,0,1)] leading-tight max-w-5xl">
              {config.landingHeroTitle}
            </h1>
            
            <p className="mt-4 sm:mt-8 max-w-3xl text-base sm:text-2xl text-white font-bold italic drop-shadow-[0_8px_30px_rgba(0,0,0,1)] px-4">
              {config.landingHeroSubtitle}
            </p>
            
            <div className="mt-10 flex flex-col sm:flex-row gap-4 w-full sm:w-auto px-6">
              <Button size="lg" asChild className="rounded-full !text-white shadow-2xl shadow-primary/40 h-14 sm:h-16 px-10 text-base sm:text-xl font-bold">
                <Link href="/login">Comece Agora <ArrowRight className="ml-2 h-5 w-5" /></Link>
              </Button>
              <Button size="lg" variant="outline" onClick={handleInstallApp} className="rounded-full border-primary/30 text-slate-800 h-14 sm:h-16 px-10 text-base sm:text-xl backdrop-blur-md bg-white/70 hover:bg-white/90 shadow-lg">
                <Download className="mr-2 h-5 w-5" /> Instalar App
              </Button>
            </div>
          </div>
        </section>

        {/* FUNCIONALIDADES */}
        <section id="features" className="py-16 sm:py-24 bg-primary/5 w-full">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-headline text-2xl font-bold text-foreground sm:text-4xl">Um Motor de Diagnóstico Sistêmico para a Sua Vida</h2>
              <p className="mx-auto mt-4 max-w-3xl text-muted-foreground text-sm sm:text-base">Pare de olhar para áreas isoladamente. Entenda o sistema da sua vida como um todo.</p>
            </div>
            <div className="mt-16 grid gap-8 sm:gap-12 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 w-full">
              {features.map((feature) => (
                <div key={feature.title} className="group relative flex flex-col items-center text-center w-full">
                  <div className={cn('flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full p-4 transition-all duration-300 group-hover:scale-105', feature.containerClasses)}>
                    <div className={cn('flex h-full w-full items-center justify-center rounded-full ring-1 ring-inset', feature.ringClasses)}>{feature.icon}</div>
                  </div>
                  <h3 className="mt-6 font-headline text-lg sm:text-xl">{feature.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MOBILE FOCUS */}
        <section id="mobile" className="py-16 sm:py-24 w-full">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 grid-cols-1 lg:grid-cols-2 items-center w-full">
              <div className="space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] sm:text-xs font-bold uppercase tracking-widest">
                  <Smartphone className="h-4 w-4" /> Experiência Mobile
                </div>
                <h2 className="font-headline text-3xl sm:text-4xl font-bold">{config.landingMobileTitle}</h2>
                <p className="text-sm sm:text-lg text-muted-foreground leading-relaxed">
                  {config.landingMobileDesc}
                </p>
                <div className="space-y-4 pt-4 text-left max-w-md mx-auto lg:mx-0">
                  <div className="flex items-start gap-4">
                    <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                      <Icons.logo className="h-4 w-4 text-primary" />
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground">Acesso instantâneo sem precisar do navegador.</p>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                      <Icons.logo className="h-4 w-4 text-primary" />
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground">Interface otimizada para toque e uso em movimento.</p>
                  </div>
                </div>
                <Button onClick={handleInstallApp} size="lg" className="w-full sm:w-auto h-14 px-8 font-bold !text-white shadow-lg shadow-primary/20">
                  <Download className="mr-2 h-5 w-5" /> INSTALAR NO CELULAR AGORA
                </Button>
              </div>
              
              <div className="relative w-full max-w-[280px] sm:max-w-[340px] aspect-[9/18] sm:h-[680px] bg-black rounded-[3rem] sm:rounded-[3.5rem] border-[10px] sm:border-[12px] border-[#1a1a1a] overflow-hidden shadow-2xl mx-auto flex flex-col ring-4 ring-white/5 select-none transition-all duration-500 hover:scale-[1.02]">
                <div className="absolute top-0 w-full h-6 flex justify-center items-center z-[60] pointer-events-none">
                  <div className="w-20 h-4 bg-black rounded-b-2xl absolute left-1/2 -translate-x-1/2 top-0 pointer-events-auto shadow-inner" />
                </div>
                
                <div className="absolute inset-0 z-10 flex flex-col h-full bg-black">
                   {carouselImages.length > 0 ? (
                     <div className="embla overflow-hidden h-full w-full" ref={emblaRef}>
                        <div className="embla__container flex h-full">
                          {carouselImages.map((src, idx) => (
                            <div className="embla__slide flex-[0_0_100%] min-w-0 h-full relative bg-black" key={`slide-${idx}`}>
                              <img src={src} className="w-full h-full object-cover" alt={`App Preview ${idx + 1}`} />
                            </div>
                          ))}
                        </div>
                     </div>
                   ) : (
                     <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
                        <Icons.logo className="h-16 w-16 text-primary animate-pulse" />
                        <h3 className="font-headline text-lg text-white">UniLife IA</h3>
                        <p className="text-[10px] text-muted-foreground">Sincronizando dados...</p>
                     </div>
                   )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AI SECTION */}
        <section className="py-16 sm:py-24 bg-muted/30 w-full">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-headline text-2xl font-bold text-foreground sm:text-4xl">{config.landingAiTitle}</h2>
              <p className="mx-auto mt-4 max-w-3xl text-muted-foreground text-sm sm:text-base">{config.landingAiDesc}</p>
            </div>

            <div className="mt-16 mx-auto max-w-4xl px-2 sm:px-4 w-full">
              <div className="space-y-6">
                <div className="flex justify-end">
                  <div className="max-w-[90%] sm:max-w-lg rounded-2xl bg-primary p-4 text-primary-foreground shadow-lg">
                    <p className="font-bold text-[10px] uppercase mb-1">Você:</p>
                    <p className="text-sm sm:text-base">"Por que meu nível de energia caiu esta semana, mesmo dormindo o suficiente?"</p>
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-[90%] sm:max-w-lg rounded-2xl border border-border bg-card p-4 shadow-lg">
                    <p className="font-bold text-primary text-[10px] uppercase mb-1">UniLife IA:</p>
                    <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                      "Notei que, apesar de suas 8 horas de sono, seu nível de estresse aumentou 40% e você registrou duas despesas inesperadas. O estresse financeiro pode estar impactando sua energia vital."
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-sidebar-background border-t border-border backdrop-blur-lg w-full">
        <div className="container mx-auto flex flex-col items-center gap-6 px-4 py-10 text-center">
          <AppIdentity />
          <nav className="flex flex-wrap justify-center items-center gap-4 text-sm text-muted-foreground md:gap-8">
            <Link href="/lgpd" className="hover:text-foreground transition-colors">Segurança & LGPD</Link>
            <Link href="/termos-de-uso" className="hover:text-foreground transition-colors">Termos de Uso</Link>
            <Link href="/privacidade" className="hover:text-foreground transition-colors">Política de Privacidade</Link>
          </nav>
          <div className="text-[10px] sm:text-xs text-muted-foreground/60 space-y-2 border-t border-white/5 pt-6 w-full max-w-2xl">
            <p className="font-medium">{config.footerContact}</p>
            <p>{config.footerCnpj}</p>
            <p className="mt-4 opacity-40">© {new Date().getFullYear()} UniLife IA • Protocolo de Performance Vital</p>
          </div>
        </div>
      </footer>

      <Dialog open={showIOSInstructions} onOpenChange={setShowIOSInstructions}>
        <DialogContent className="max-w-xs border-primary/20 bg-background/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="font-headline text-primary text-center">Instalar no iPhone</DialogTitle>
            <DialogDescription className="text-center text-xs">Siga os passos abaixo no Safari:</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/20 h-8 w-8 rounded-full flex items-center justify-center font-bold text-primary text-xs">1</div>
              <p className="text-sm">Toque no ícone de <b>Compartilhar</b>.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-primary/20 h-8 w-8 rounded-full flex items-center justify-center font-bold text-primary text-xs">2</div>
              <p className="text-sm">Toque em <b>Adicionar à Tela de Início</b>.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-primary/20 h-8 w-8 rounded-full flex items-center justify-center font-bold text-primary text-xs">3</div>
              <p className="text-sm">Toque em <b>Adicionar</b>.</p>
            </div>
          </div>
          <Button onClick={() => setShowIOSInstructions(false)} className="w-full mt-4 font-bold bg-primary !text-white">ENTENDI</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
