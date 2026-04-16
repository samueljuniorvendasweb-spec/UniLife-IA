import { AppIdentity } from '@/components/shared/app-identity';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function PrivacidadePage() {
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
        <h1 className="mb-6 font-headline text-2xl sm:text-4xl font-bold text-primary">Política de Privacidade</h1>
        <div className="space-y-6 text-sm sm:text-base text-muted-foreground leading-relaxed">
            <p><strong>Última atualização:</strong> {new Date().toLocaleDateString('pt-BR')}</p>

            <p>A sua privacidade é uma missão crítica para nós. É política do UniLife IA respeitar a sua soberania sobre seus próprios dados em relação a qualquer informação que possamos processar no nosso ecossistema.</p>

            <h2 className="pt-4 font-headline text-xl font-semibold text-foreground">1. Informações que Coletamos</h2>
            <p>Processamos informações que você fornece voluntariamente e sinais externos autorizados:</p>
            <ul className="list-disc pl-5 space-y-2 italic">
                <li>- <b>Dados de Identidade:</b> Nome e e-mail para autenticação segura via Firebase.</li>
                <li>- <b>Métricas Biométricas:</b> Idade, peso e altura para calibração do algoritmo de vitalidade.</li>
                <li>- <b>Registros Sistêmicos:</b> Seus diários de saúde, bem-estar, finanças e carreira.</li>
                <li>- <b>Tokens de Simbiose:</b> Sessões de aplicativos externos capturadas via Shadow Driver (Nexus Shadow).</li>
            </ul>

            <h2 className="pt-4 font-headline text-xl font-semibold text-foreground">2. Uso da Inteligência Artificial</h2>
            <p>Seus dados são utilizados exclusivamente para:</p>
            <ul className="list-disc pl-5 space-y-2">
                <li>- Gerar diagnósticos preventivos cruzando pilares da sua vida.</li>
                <li>- Identificar correlações entre hábitos externos e seu nível de energia.</li>
                <li>- Personalizar planos de ação diários para sua evolução.</li>
            </ul>
            <p className="bg-primary/5 p-4 border-l-2 border-primary rounded-r-lg"><b>Importante:</b> Seus dados não são vendidos para terceiros nem utilizados para treinamento de modelos públicos de IA de forma identificável.</p>

            <h2 className="pt-4 font-headline text-xl font-semibold text-foreground">3. Segurança dos Dados (Vault Protocol)</h2>
            <p>A segurança é garantida por camadas de criptografia de borda e isolamento de banco de dados (GCP/Firebase). O acesso a informações sensíveis do Shadow Driver é protegido por Hardware Binding no seu dispositivo.</p>

            <h2 className="pt-4 font-headline text-xl font-semibold text-foreground">4. Seus Direitos (LGPD)</h2>
            <p>Você possui direito total de acesso, retificação e exclusão. A funcionalidade "Zona de Expurgo" nas configurações permite a deleção total e permanente da sua conta e registros com um clique.</p>
        </div>
        <div className="mt-12 text-center border-t border-white/5 pt-8">
            <Button asChild className="rounded-full !text-white font-bold h-12 px-8">
                <Link href="/">Entendi, Continuar Navegando</Link>
            </Button>
        </div>
      </main>
    </div>
  );
}
