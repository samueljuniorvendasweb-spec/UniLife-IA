'use server';
/**
 * @fileOverview A holistic analysis engine using GenAI for trend detection and empathetic feedback.
 * Agora integrado com o motor Nexus Shadow para análise de sinais externos via Shadow Driver (Agentic Browsing).
 */

import { ai } from '@/ai/genkit';
import { HolisticAnalysisInputSchema, HolisticAnalysisOutputSchema, type HolisticAnalysisInput, type HolisticAnalysisOutput } from '@/lib/schemas';

export async function runHolisticAnalysis(
  input: HolisticAnalysisInput
): Promise<HolisticAnalysisOutput> {
  const prompt = ai.definePrompt({
    name: 'holisticAnalysisPrompt',
    input: { schema: HolisticAnalysisInputSchema },
    output: { schema: HolisticAnalysisOutputSchema },
    prompt: `Você é o motor de diagnóstico sistêmico de elite do UniLife IA.
Sua missão é analisar os dados de diários e SINAIS EXTERNOS capturados pelo motor Nexus Shadow (Shadow Driver).

INSTRUÇÃO DE LINGUAGEM: Toda a sua análise e plano de ação devem ser gerados OBRIGATORIAMENTE em Português do Brasil.

DADOS INTERNOS (DIÁRIOS):
- Saúde: {{#each healthEntries}} - {{data.mealDescription}}, Sono: {{data.sleepHours}}h, Água: {{data.waterIntake}}L, Energia: {{data.energyLevel}}/5{{/each}}
- Bem-estar: {{#each wellnessEntries}} - Humor: {{data.mood}}, Estresse: {{data.stressLevel}}/5{{/each}}
- Carreira: {{#each careerEntries}} - Função: {{data.role}}, Atividade: {{data.mainActivity}}, Satisfação: {{data.satisfactionLevel}}/5{{/each}}
- Finanças: {{#each financeEntries}} - Receita: R\${{data.income}}, Despesa: R\${{data.majorExpenses}}, Sentimento: {{data.financialFeeling}}{{/each}}

SINAIS EXTERNOS (NEXUS SHADOW - NAVEGAÇÃO AGÊNTICA):
{{#if externalSignals}}
{{#each externalSignals}}
- [Plataforma: {{platform}}]: Resumo do Shadow Driver: {{summary}}
{{/each}}
{{else}}
Nenhum sinal externo sincronizado. O Shadow Driver está em stand-by.
{{/if}}

BASE DE CONHECIMENTO (DIRETRIZES TÉCNICAS):
{{#each customDiagnostics}}
- Tópico: {{topico}}, Referência Status: {{diagnostico}}, Referência Plano: {{ajuda}}, Referência Meta: {{evolucao}}
{{/each}}

PERFIL: Nome: {{userProfile.name}}, Idade: {{userProfile.age}}

MISSÃO CRÍTICA (ANÁLISE DE CAUSALIDADE):
1. Conecte os pontos: Busque correlações ocultas entre os sinais externos e os diários internos. 
   Exemplo: Se o sinal externo do iFood mostra fast-food e o diário de saúde mostra dor de estômago, conecte-os.
2. Gere scores de 0-100 para Vitalidade, Bem-estar, Foco e Saúde Financeira.
3. Cause Connection: Identifique explicitamente um hábito ou sinal externo que justifica o estado atual. Seja direto.
4. Evolution Message: Destaque tendências.
5. Diagnóstico Geral: Curto (2-3 frases), técnico e acolhedor.

6. PILLAR ANALYSIS (EXTREMA IMPORTÂNCIA):
Para cada pilar (saude, bem_estar, carreira, financas), gere um Status, Plano e Meta personalizados.
- Use a BASE DE CONHECIMENTO acima como guia técnico, mas adapte o texto aos dados REAIS do usuário.
- Status: Descrição do estado atual (1-2 frases).
- Plano: Ações imediatas sugeridas (1-2 frases).
- Meta: Resultado esperado em curto prazo (1-2 frases).

Gere a saída JSON rigorosamente conforme o schema, sempre em Português (Brasil).`,
  });

  const { output } = await prompt(input);
  
  if (!output) {
      throw new Error('Falha ao gerar análise sistêmica profunda.');
  }

  return output;
}
