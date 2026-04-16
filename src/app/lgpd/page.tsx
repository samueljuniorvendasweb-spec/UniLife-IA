'use client';

import { AppIdentity } from '@/components/shared/app-identity';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Lock, EyeOff, Database, Server, UserCheck, Zap } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function LGPDPage() {
  return (
    <div className="flex min-h-screen flex-col items-center bg-background text-foreground overflow-x-hidden">
      <div className="absolute top-0 z-[-1] h-[500px] w-full bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,hsl(var(--primary)/0.3),rgba(255,255,255,0))]" />
      
      <header className="w-full max-w-6xl flex flex-col sm:flex-row items-center justify-between p-4 sm:p-10 gap-4">
        <div className="scale-90 sm:scale-100">
          <AppIdentity />
        </div>
        <div className="flex gap-2">
          <Button asChild variant="ghost" size="sm" className="h-9 text-[10px] sm:text-sm">
            <Link href="/">Voltar ao Início</Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-9 text-[10px] sm:text-sm border-primary/20">
            <Link href="/login">Acessar Painel</Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 pb-20 max-w-4xl">
        <div className="text-center space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[8px] sm:text-xs font-bold uppercase tracking-widest animate-pulse">
            <ShieldCheck className="h-3 w-3 sm:h-4 w-4" /> Protocolo de Segurança Ativo
          </div>
          <h1 className="font-headline text-2xl sm:text-5xl font-bold tracking-tight px-2">Central de Privacidade & LGPD</h1>
          <p className="text-muted-foreground text-[10px] sm:text-lg max-w-2xl mx-auto italic px-4">
            "Sua vida não é um dado estatístico. É um ecossistema protegido por tecnologia de elite."
          </p>
        </div>

        <div className="grid gap-4 sm:gap-6">
          {/* Sessão 1: O Cofre */}
          <Card className="border-primary/20 bg-background/50 backdrop-blur-xl">
            <CardContent className="p-5 sm:p-10 space-y-6 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-primary">
                <Lock className="h-6 w-6 sm:h-8 sm:w-8" />
                <h2 className="font-headline text-lg sm:text-2xl font-bold">O Conceito de Cofre Digital (Vault)</h2>
              </div>
              <div className="space-y-4 text-muted-foreground text-[11px] sm:text-base leading-relaxed">
                <p>
                  No UniLife IA, seus dados não ficam expostos em bancos de dados comuns. Utilizamos o protocolo <strong>Vault Separation</strong>, onde informações biométricas, diários e tokens de integração são armazenados em camadas criptografadas independentes.
                </p>
                <div className="grid sm:grid-cols-2 gap-3 pt-4">
                  <div className="p-3 sm:p-4 rounded-lg bg-muted/20 border border-white/5 flex flex-col items-center sm:items-start">
                    <h4 className="font-bold text-primary mb-1 text-[10px] sm:text-sm flex items-center gap-2">
                      <Zap className="h-3 w-3 sm:h-4 w-4" /> Zero Knowledge
                    </h4>
                    <p className="text-[9px] sm:text-xs text-center sm:text-left">Nenhum desenvolvedor ou colaborador da UniLife tem acesso às suas senhas ou conteúdos brutos de sessões integradas.</p>
                  </div>
                  <div className="p-3 sm:p-4 rounded-lg bg-muted/20 border border-white/5 flex flex-col items-center sm:items-start">
                    <h4 className="font-bold text-primary mb-1 text-[10px] sm:text-sm flex items-center gap-2">
                      <Database className="h-3 w-3 sm:h-4 w-4" /> Criptografia de Borda
                    </h4>
                    <p className="text-[9px] sm:text-xs text-center sm:text-left">A chave de decriptografia de sessões críticas é gerada e mantida no seu dispositivo (Hardware Binding).</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sessão 2: Infraestrutura */}
          <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
            <Card className="border-white/5">
              <CardContent className="p-5 sm:p-6 space-y-3 text-center sm:text-left flex flex-col items-center sm:items-start">
                <Server className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                <h3 className="font-bold text-sm sm:text-lg">Google Firebase</h3>
                <p className="text-[9px] sm:text-xs text-muted-foreground leading-relaxed">
                  Toda a nossa infraestrutura de autenticação e banco de dados roda sob a custódia do <strong>Google Cloud Platform</strong>, seguindo padrões internacionais de conformidade.
                </p>
              </CardContent>
            </Card>
            <Card className="border-white/5">
              <CardContent className="p-5 sm:p-6 space-y-3 text-center sm:text-left flex flex-col items-center sm:items-start">
                <UserCheck className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                <h3 className="font-bold text-sm sm:text-lg">Nexus Shadow Privacy</h3>
                <p className="text-[9px] sm:text-xs text-muted-foreground leading-relaxed">
                  O nosso motor de navegação invisível captura apenas o <strong>Token de Sessão</strong> autorizado por você. Não armazenamos senhas de apps externos.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Sessão 3: Direitos e LGPD */}
          <Card className="border-white/5 bg-muted/5">
            <CardContent className="p-5 sm:p-10 space-y-6 text-center sm:text-left">
              <div className="space-y-4">
                <h2 className="font-headline text-lg sm:text-xl font-bold flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
                  <EyeOff className="h-5 w-5 sm:h-6 sm:w-6" /> Compromisso com a Lei 13.709 (LGPD)
                </h2>
                <div className="space-y-4 text-[10px] sm:text-sm text-muted-foreground italic">
                  <p>
                    <strong>1. Finalidade Específica:</strong> Seus dados são coletados exclusivamente para alimentar o motor de diagnóstico e promover sua evolução pessoal.
                  </p>
                  <p>
                    <strong>2. Direito ao Esquecimento:</strong> Através das Configurações, você pode acionar a "Zona de Expurgo", que deleta permanentemente seus registros.
                  </p>
                  <p>
                    <strong>3. Transparência de Algoritmo:</strong> Você tem o direito de saber quais dados externos o assistente está lendo via Balanço de Vida.
                  </p>
                </div>
              </div>

              <div className="pt-6 border-t border-white/10 text-center">
                <p className="text-[8px] sm:text-[10px] text-muted-foreground uppercase tracking-widest mb-2">
                  Encarregado de Proteção de Dados (DPO)
                </p>
                <p className="text-[10px] sm:text-xs font-bold text-primary">samueljunior.vendasweb@gmail.com</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-10 text-center space-y-6">
          <Button asChild size="lg" className="rounded-full !text-white font-bold px-8 h-12 text-xs sm:text-base shadow-lg shadow-primary/20">
            <Link href="/">Entendi, Aceito os Termos</Link>
          </Button>
          <div className="flex justify-center gap-4 text-[8px] sm:text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">
            <Link href="/termos-de-uso" className="hover:text-primary transition-colors">Termos de Uso</Link>
            <span>•</span>
            <Link href="/privacidade" className="hover:text-primary transition-colors">Política de Privacidade</Link>
          </div>
        </div>
      </main>

      <footer className="w-full py-8 border-t border-white/5 text-center text-[8px] sm:text-[10px] text-muted-foreground opacity-60">
        UniLife IA • Protocolo de Segurança v2.5.0 • © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
