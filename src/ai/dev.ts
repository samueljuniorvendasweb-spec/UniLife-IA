'use server';

/**
 * @fileOverview Ponto de entrada para diagnóstico do sistema de IA.
 * Simplificado para evitar erros de runtime durante a renderização SSR.
 */

console.log('[AI:Dev] Sistema de IA carregado no servidor.');

import '@/ai/flows/ai-tts-flow.ts';
import '@/ai/flows/holistic-analysis-flow.ts';
import '@/ai/flows/chat-flow.ts';
import '@/ai/flows/admin-flow.ts';
