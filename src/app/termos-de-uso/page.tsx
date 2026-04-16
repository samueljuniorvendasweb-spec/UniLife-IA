import { AppIdentity } from '@/components/shared/app-identity';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function TermosDeUsoPage() {
  return (
    <div className="flex min-h-screen flex-col items-center bg-background text-foreground overflow-x-hidden">
      <div className="absolute top-0 z-[-1] h-96 w-full bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,hsl(var(--primary)/0.3),rgba(255,255,255,0))]" />
      <header className="w-full max-w-6xl self-start p-4 sm:p-10 flex justify-between items-center">
        <AppIdentity />
        <Button asChild variant="ghost" size="sm" className="h-9 text-[10px] sm:text-sm">
          <Link href="/">Voltar ao Início</Link>
        </Button>
      </header>
      <main className="container mx-auto mt-8 max-w-4xl flex-grow rounded-xl border border-white/10 bg-card/50 backdrop-blur-xl p-6 sm:p-12 text-card-foreground shadow-2xl mb-20">
        <h1 className="mb-6 font-headline text-2xl sm:text-4xl font-bold text-primary">Termos de Uso</h1>
        <div className="space-y-6 text-sm sm:text-base text-muted-foreground leading-relaxed">
            <p><strong>Última atualização:</strong> {new Date().toLocaleDateString('pt-BR')}</p>
            
            <p>Bem-vindo ao ecossistema UniLife IA. Ao utilizar nosso assistente tecnológico, você concorda com os termos operacionais abaixo descritos.</p>

            <h2 className="pt-4 font-headline text-xl font-semibold text-foreground">1. Descrição do Protocolo</h2>
            <p>O UniLife IA opera como um motor de diagnóstico sistêmico. Ele processa dados biossociais para fornecer clareza estratégica sobre sua vida.</p>
            
            <div className="bg-destructive/5 p-6 border border-destructive/20 rounded-xl space-y-4">
              <p className="font-bold text-destructive uppercase tracking-widest text-xs">⚠️ Isenção de Responsabilidade Médica e Financeira</p>
              <p className="text-sm italic">
                As análises geradas pela IA baseiam-se em modelos probabilísticos e dados fornecidos por você. 
                <b> Esta plataforma não é um serviço médico, psicológico ou consultoria financeira regulamentada.</b> 
                Os insights nunca substituem o diagnóstico de profissionais especializados. Nunca altere tratamentos médicos ou tome decisões financeiras críticas baseando-se exclusivamente na IA.
              </p>
            </div>

            <h2 className="pt-4 font-headline text-xl font-semibold text-foreground">2. Uso do Nexus Shadow (Shadow Driver)</h2>
            <p>Ao ativar integrações externas, você autoriza o assistente a capturar sinais de uso para fins de análise cruzada. Você entende que o assistente emula sua visão sobre esses apps para extrair contexto de evolução.</p>

            <h2 className="pt-4 font-headline text-xl font-semibold text-foreground">3. Planos e Assinaturas</h2>
            <p>O acesso às funcionalidades Pro e ao Nexus Shadow exige uma assinatura ativa processada pelo Mercado Pago. A renovação deve ser feita manualmente para garantir a continuidade dos dados históricos.</p>

            <h2 className="pt-4 font-headline text-xl font-semibold text-foreground">4. Propriedade dos Dados</h2>
            <p>Seus registros diários são de sua propriedade exclusiva. O UniLife IA atua apenas como processador desses dados para seu benefício.</p>
        </div>
         <div className="mt-12 text-center border-t border-white/5 pt-8">
            <Button asChild className="rounded-full !text-white font-bold h-12 px-8">
                <Link href="/">Aceitar e Voltar</Link>
            </Button>
        </div>
      </main>
    </div>
  );
}
