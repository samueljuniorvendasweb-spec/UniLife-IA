import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().min(2, { message: 'O nome deve ter pelo menos 2 caracteres.' }),
    email: z.string().email({ message: 'Por favor, insira um e-mail válido.' }),
    password: z
      .string()
      .min(6, { message: 'A senha deve ter pelo menos 6 caracteres.' }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ['confirmPassword'],
  });

export type RegisterSchema = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email({ message: 'Por favor, insira um e-mail válido.' }),
  password: z.string().min(1, { message: 'A senha é obrigatória.' }),
});

export type LoginSchema = z.infer<typeof loginSchema>;

export const profileSchema = z.object({
  name: z.string().min(2, { message: 'O nome deve ter pelo menos 2 caracteres.' }),
  age: z.coerce
    .number()
    .int()
    .positive()
    .min(13, { message: 'Você deve ter pelo menos 13 anos.' })
    .optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  weight: z.coerce.number().positive({ message: 'O peso deve ser um número positivo.' }).optional(),
  height: z.preprocess(
    (val) => (typeof val === 'string' ? val.replace(',', '.') : val),
    z.coerce.number().positive({ message: 'A altura deve ser um número positivo.' }).optional()
  ),
  assistantName: z.string().optional(),
  assistantGender: z.enum(['male', 'female']).optional(),
  assistantVoice: z.enum(['male', 'female']).optional(),
  avatarUrl: z.string().url().optional(),
  xp: z.number().optional(),
  level: z.string().optional(),
});

export type ProfileSchema = z.infer<typeof profileSchema>;

// Schemas for Holistic Analysis and Chat

const DiaryEntrySchema = z.object({
  id: z.string(),
  diaryType: z.string(),
  createdAt: z.any().describe('The timestamp of the entry.'),
  data: z.any().describe('A JSON object with the entry details.'),
  userId: z.string(),
});

const AnalysisUserProfileSchema = z.object({
  name: z.string().optional(),
  age: z.number().optional(),
  gender: z.string().optional(),
  weight: z.number().optional(),
  height: z.number().optional(),
});

const DiagnosticItemSchema = z.object({
  topico: z.string(),
  diagnostico: z.string(),
  ajuda: z.string(),
  evolucao: z.string(),
});

const ExternalSignalSchema = z.object({
  platform: z.string().describe('The platform name (e.g., iFood, Nubank).'),
  summary: z.string().describe('A short text summarizing the extracted data.'),
  timestamp: z.string().optional(),
});

export const HolisticAnalysisInputSchema = z.object({
  healthEntries: z.array(DiaryEntrySchema),
  wellnessEntries: z.array(DiaryEntrySchema),
  financeEntries: z.array(DiaryEntrySchema),
  careerEntries: z.array(DiaryEntrySchema),
  userProfile: AnalysisUserProfileSchema,
  customDiagnostics: z.array(DiagnosticItemSchema).optional().describe('Dynamic diagnoses from the knowledge base.'),
  previousAnalysis: z.any().optional().describe('The results of the last analysis to detect trends.'),
  externalSignals: z.array(ExternalSignalSchema).optional().describe('Contextual data captured via Nexus Shadow (Shadow Driver).'),
});
export type HolisticAnalysisInput = z.infer<typeof HolisticAnalysisInputSchema>;

export const HolisticAnalysisOutputSchema = z.object({
  vitalityScore: z.number().describe('A score from 0-100 for physical health (Saúde), based on sleep, energy, and symptoms.'),
  wellnessScore: z.number().describe('A score from 0-100 for mental and emotional well-being (Bem-estar), based on stress and mood.'),
  focusScore: z.number().describe('A score from 0-100 for professional life (Carreira), based on productivity and challenges.'),
  financialHealthScore: z.number().describe('A score from 0-100 for financial situation (Finanças), based on expenses and financial feelings.'),
  diagnosis: z.string().describe('A concise, insightful, and empathetic overall diagnosis based on the combined data.'),
  causeConnection: z.string().optional().describe('A message connecting current performance to specific habits or external signals.'),
  evolutionMessage: z.string().optional().describe('A message highlighting positive or negative trends compared to previous data.'),
  actionPlan: z.array(z.string()).describe('A list of 2 to 4 simple, actionable, and personalized tasks.'),
  pillarAnalysis: z.object({
    saude: z.object({ status: z.string(), plan: z.string(), meta: z.string() }),
    bem_estar: z.object({ status: z.string(), plan: z.string(), meta: z.string() }),
    carreira: z.object({ status: z.string(), plan: z.string(), meta: z.string() }),
    financas: z.object({ status: z.string(), plan: z.string(), meta: z.string() }),
  }).optional().describe('Personalized details for each pillar based on the knowledge base guidelines.'),
});
export type HolisticAnalysisOutput = z.infer<typeof HolisticAnalysisOutputSchema>;

export const goalSchema = z.object({
  name: z.string().min(3, { message: "O nome da meta deve ter pelo menos 3 caracteres." }),
  objective: z.string().min(3, { message: "O objetivo deve ter pelo menos 3 caracteres." }),
  term: z.enum(['short', 'medium', 'long'], { required_error: "O prazo é obrigatório." }),
  startDate: z.date({ required_error: "A data de início é obrigatória." }),
  endDate: z.date({ required_error: "A data final é obrigatória." }),
  status: z.enum(['not-started', 'in-progress', 'completed', 'stopped']).default('not-started'),
  feeling: z.enum(['happy', 'anxious', 'motivated', 'overwhelmed', 'neutral']).optional(),
}).refine(data => data.endDate >= data.startDate, {
  message: "A data final não pode ser anterior à data de início.",
  path: ['endDate'],
});

export type GoalSchema = z.infer<typeof goalSchema>;

// Schemas for Chat Flow
export const ChatKeywordSchema = z.object({
  palavra_chave: z.string().min(1, 'A palavra-chave é obrigatória.'),
  topico: z.string().min(1, 'O tópico é obrigatório.'),
  grau: z.coerce.number().min(1).max(10),
  resposta: z.union([z.string(), z.array(z.string())]),
  se_acompanhado_de: z.array(z.string()).optional(),
  pergunta_fallback: z.string().optional(),
});
export type ChatKeyword = z.infer<typeof ChatKeywordSchema>;

const GeneralKnowledgeSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
});

const ChatInputUserProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  weight: z.number().optional(),
  height: z.number().optional(),
  assistantName: z.string().optional(),
  assistantVoice: z.enum(['male', 'female']).optional(),
});

export const ChatInputSchema = z.object({
  question: z.string().describe("The user's current question to the assistant."),
  userProfile: ChatInputUserProfileSchema.describe("The user's profile information, including their unique ID."),
  keywords: z.array(ChatKeywordSchema).describe("The chatbot's knowledge base, fetched from Firestore by the client."),
  diaryEntries: z.array(DiaryEntrySchema).describe("The user's recent diary entries, fetched from Firestore by the client."),
  generalKnowledge: z.array(GeneralKnowledgeSchema).optional().describe("Broad documents for general AI context."),
});
export type ChatInput = z.infer<typeof ChatInputSchema>;

export const ChatOutputSchema = z.object({
  response: z.string().describe("The AI assistant's response to the user."),
});
export type ChatOutput = z.infer<typeof ChatOutputSchema>;

// Admin Action Schemas
export const AdminActionOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  docId: z.string().optional(),
});
export type AdminActionOutput = z.infer<typeof AdminActionOutputSchema>;
