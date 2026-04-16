'use server';
/**
 * @fileOverview Motor Conversacional Ultra-Resiliente (Sistema Anti-Trava).
 */

import { runHolisticAnalysis, type HolisticAnalysisInput } from '@/ai/flows/holistic-analysis-flow';
import type { ChatInput, ChatOutput, ChatKeyword } from '@/lib/schemas';
import { chatKeywords as staticKeywords } from '@/ai/knowledge-base';
import { ai } from '@/ai/genkit';

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getRandomResponse(responses: string | string[]): string {
  if (Array.isArray(responses)) {
    return responses[Math.floor(Math.random() * responses.length)];
  }
  return responses;
}

export async function runChat(input: ChatInput): Promise<ChatOutput> {
  const { question, userProfile, keywords: dbKeywords, diaryEntries, generalKnowledge } = input;
  const lowerCaseQuestion = question.toLowerCase().trim();
  
  // Mescla palavras-chave do Firestore com a base estática do sistema
  const allKeywords = [...staticKeywords, ...dbKeywords];
  
  // 1. Prioridade: SISTEMA ANTI-TRAVA (Detecção de Ambiguidade)
  const ambiguousKeywords = allKeywords.filter(kw => kw.topico === 'Ambiguidade');
  for (const kw of ambiguousKeywords) {
    if (new RegExp(`\\b${escapeRegExp(kw.palavra_chave.toLowerCase())}\\b`, 'i').test(lowerCaseQuestion)) {
      const hasContext = kw.se_acompanhado_de?.some(contextWord => 
        lowerCaseQuestion.includes(contextWord.toLowerCase())
      );
      
      if (!hasContext && kw.pergunta_fallback) {
        return { response: kw.pergunta_fallback };
      }
    }
  }

  // 2. Busca comum por palavras-chave (Ordenado por precisão - maior palavra primeiro)
  const sortedKeywords = [...allKeywords].sort((a, b) => b.palavra_chave.length - a.palavra_chave.length);
  const matchedKeyword = sortedKeywords.find(kw => 
    new RegExp(`\\b${escapeRegExp(kw.palavra_chave.toLowerCase())}\\b`, 'i').test(lowerCaseQuestion)
  );

  try {
    let analysisResult = null;
    if (diaryEntries.length > 0) {
        const analysisInput: HolisticAnalysisInput = {
            healthEntries: diaryEntries.filter((e) => e.diaryType === 'health-scan'),
            wellnessEntries: diaryEntries.filter((e) => e.diaryType === 'wellness-diary'),
            financeEntries: diaryEntries.filter((e) => e.diaryType === 'finance-journal'),
            careerEntries: diaryEntries.filter((e) => e.diaryType === 'career-log'),
            userProfile: {
                name: userProfile.name,
                age: userProfile.age,
                gender: userProfile.gender,
                weight: userProfile.weight,
                height: userProfile.height
            }
        };
        analysisResult = await runHolisticAnalysis(analysisInput);
    }
    
    // Se encontrou palavra-chave, responde com prioridade técnica
    if (matchedKeyword) {
        let responseText = getRandomResponse(matchedKeyword.resposta);
        
        if (matchedKeyword.topico === 'Conversacional') {
            responseText = responseText.replace('{{name}}', userProfile.name || 'usuário');
        }
        
        if (['saude', 'financas'].includes(matchedKeyword.topico) && matchedKeyword.grau > 5) {
           responseText += `\n\n⚠️ Lembre-se: sou um assistente virtual e não substituo o diagnóstico de um profissional especializado.`;
        }
        
        if (analysisResult && analysisResult.diagnosis) {
            const shortDiagnosis = analysisResult.diagnosis.split('.')[0];
            responseText += `\n\nAliás, analisando seus diários, notei: ${shortDiagnosis}. Isso faz sentido para você?`;
        }
        
        return { response: responseText };
    }

    // 3. Se não houver palavra-chave, tenta usar a Inteligência Geral (LLM com contexto)
    const contextDocs = generalKnowledge && generalKnowledge.length > 0 
        ? generalKnowledge.filter(doc => 
            lowerCaseQuestion.split(' ').some(word => word.length > 3 && doc.content.toLowerCase().includes(word)) ||
            doc.title.toLowerCase().includes(lowerCaseQuestion)
        ) : [];

    const context = contextDocs.length > 0 
        ? contextDocs.map(d => `Documento: ${d.title}\nConteúdo: ${d.content}`).join('\n\n')
        : 'Nenhum documento específico encontrado. Use seu conhecimento base amigável.';

    const assistantIdentity = `Você é o assistente UniLife IA chamado ${userProfile.assistantName || 'Uni'}. Sua voz atual é ${userProfile.assistantVoice === 'male' ? 'masculina (Puck)' : 'feminina (Aoede)'}.`;

    const { text } = await ai.generate({
        prompt: `${assistantIdentity} Use o contexto abaixo para responder à pergunta do usuário de forma direta e empática.
        
        INSTRUÇÃO CRÍTICA: Você deve responder OBRIGATORIAMENTE em Português do Brasil. Nunca utilize inglês nas suas respostas.
        
        CONTEXTO DE APOIO:
        ${context}
        
        PERGUNTA DO USUÁRIO: ${question}
        PERFIL DO USUÁRIO: ${userProfile.name}, ${userProfile.age} anos.`
    });
    
    return { response: text };

  } catch (error) {
      return { response: `Tive um problema ao processar seu sinal, ${userProfile.name || 'usuário'}. Como posso ajudar em sua evolução hoje?` };
  }
}
