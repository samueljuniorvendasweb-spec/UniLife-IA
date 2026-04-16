import { z } from 'zod';

export type FormFieldConfig = {
  name: string;
  label: string;
  type: 'text' | 'number' | 'textarea' | 'select' | 'radio' | 'slider' | 'time' | 'weekdays';
  placeholder?: string;
  options?: { value: string; label: string }[];
  description?: string;
  min?: number;
  max?: number;
};

export interface DiaryFormConfig {
  diaryType: string;
  title: string;
  description: string;
  schema: z.ZodObject<any>;
  fields: FormFieldConfig[];
}

const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;

export const healthScanForm: DiaryFormConfig = {
  diaryType: 'health-scan',
  title: 'Scan de Saúde',
  description: 'Registre suas métricas de saúde física do dia.',
  schema: z.object({
    sleepHours: z.coerce.number().min(0).max(24).optional().or(z.literal('')),
    waterIntake: z.coerce.number().min(0).optional().or(z.literal('')),
    energyLevel: z.coerce.number().min(1).max(5).optional().or(z.literal('')),
    symptoms: z.string().optional(),
    symptomLocation: z.string().optional(),
    symptomSide: z.enum(['left', 'right', 'center']).optional().or(z.literal('')),
    meal: z.enum(['breakfast', 'lunch', 'afternoon_snack', 'dinner', 'snack']).optional().or(z.literal('')),
    mealDescription: z.string().optional(),
    physicalActivity: z.string().optional(),
    activityDuration: z.coerce.number().min(0).optional().or(z.literal('')),
    symptomSeverity: z.coerce.number().min(1).max(10).optional().or(z.literal('')),
    medications: z.string().optional(),
    medicationDays: z.coerce.number().min(0).int().optional().or(z.literal('')),
  }),
  fields: [
    {
      name: 'meal',
      label: 'Refeição Principal Registrada',
      type: 'select',
      placeholder: 'Selecione a refeição',
      options: [
        { value: 'breakfast', label: 'Café da manhã' },
        { value: 'lunch', label: 'Almoço' },
        { value: 'afternoon_snack', label: 'Café da tarde' },
        { value: 'dinner', label: 'Janta' },
        { value: 'snack', label: 'Lanche' },
      ],
    },
    {
      name: 'mealDescription',
      label: 'Descrição da Refeição',
      type: 'textarea',
      placeholder: 'Ex: Salada de frango com legumes...',
      description: 'Detalhe o que você comeu na refeição principal.',
    },
    { name: 'sleepHours', label: 'Horas de Sono', type: 'number', placeholder: 'ex: 8' },
    { name: 'waterIntake', label: 'Consumo de Água (litros)', type: 'number', placeholder: 'ex: 2.5' },
    { name: 'energyLevel', label: 'Nível de Energia (1-5)', type: 'slider', min: 1, max: 5, description: '1 = Sem energia, 5 = Muita energia' },
    { name: 'physicalActivity', label: 'Atividade Física', type: 'text', placeholder: 'ex: Corrida, musculação' },
    { name: 'activityDuration', label: 'Duração da Atividade (min)', type: 'number', placeholder: 'ex: 30' },
    {
      name: 'symptomLocation',
      label: 'Localização da Dor/Sintoma',
      type: 'select',
      options: [
        { value: 'head', label: 'Cabeça' },
        { value: 'chest', label: 'Peito / Tórax' },
        { value: 'stomach', label: 'Abdômen / Estômago' },
        { value: 'back', label: 'Costas / Coluna' },
        { value: 'arm', label: 'Braço' },
        { value: 'hand', label: 'Mão' },
        { value: 'leg', label: 'Perna' },
        { value: 'foot', label: 'Pé' },
      ],
    },
    {
      name: 'symptomSide',
      label: 'Lado do Corpo',
      type: 'select',
      options: [
        { value: 'left', label: 'Esquerda' },
        { value: 'right', label: 'Direita' },
        { value: 'center', label: 'Centro / Ambos' },
      ],
    },
    { name: 'symptoms', label: 'Descrição Livre de Sintomas', type: 'textarea', placeholder: 'ex: Leve dor de cabeça pela manhã...' },
    { name: 'symptomSeverity', label: 'Grau dos Sintomas (1-10)', type: 'slider', min: 1, max: 10, description: '1 = Leve, 10 = Muito forte' },
    { name: 'medications', label: 'Medicamentos em uso', type: 'text', placeholder: 'ex: Paracetamol 500mg' },
    { name: 'medicationDays', label: 'Dias de uso do medicamento', type: 'number', placeholder: 'ex: 3' },
  ],
};

export const wellnessDiaryForm: DiaryFormConfig = {
  diaryType: 'wellness-diary',
  title: 'Diário de Bem-Estar',
  description: 'Registre os pilares que sustentam seu equilíbrio físico, mental e social.',
  schema: z.object({
    mood: z.enum(['happy', 'calm', 'neutral', 'sad', 'anxious', 'angry', 'nervous', 'stressed']).optional().or(z.literal('')),
    stressLevel: z.coerce.number().min(1).max(5).optional().or(z.literal('')),
    sleepQuality: z.coerce.number().min(1).max(5).optional().or(z.literal('')),
    socialInteractionQuality: z.coerce.number().min(1).max(5).optional().or(z.literal('')),
    purposeAlignment: z.coerce.number().min(1).max(5).optional().or(z.literal('')),
    gratitudeEntry: z.string().optional(),
    journalEntry: z.string().optional(),
    discoveryEntry: z.string().optional(),
  }),
  fields: [
    { 
      name: 'mood', 
      label: 'Humor Predominante', 
      type: 'select', 
      options: [
        { value: 'happy', label: 'Feliz' },
        { value: 'calm', label: 'Calmo' },
        { value: 'neutral', label: 'Neutro' },
        { value: 'sad', label: 'Triste' },
        { value: 'anxious', label: 'Ansioso' },
        { value: 'angry', label: 'Raiva' },
        { value: 'nervous', label: 'Nervoso' },
        { value: 'stressed', label: 'Estressado' },
      ],
    },
    { name: 'stressLevel', label: 'Nível de Estresse (1-5)', type: 'slider', min: 1, max: 5 },
    { name: 'sleepQuality', label: 'Qualidade do Sono (1-5)', type: 'slider', min: 1, max: 5 },
    { name: 'socialInteractionQuality', label: 'Qualidade das Interações (1-5)', type: 'slider', min: 1, max: 5 },
    { name: 'purposeAlignment', label: 'Alinhamento com Propósitos (1-5)', type: 'slider', min: 1, max: 5 },
    { name: 'gratitudeEntry', label: 'Registro de Gratidão', type: 'textarea' },
    { name: 'journalEntry', label: 'Reflexão e Autoconhecimento', type: 'textarea' },
    { name: 'discoveryEntry', label: 'Novidades e Descobertas', type: 'textarea' },
  ],
};

export const financeJournalForm: DiaryFormConfig = {
  diaryType: 'finance-journal',
  title: 'Diário Financeiro',
  description: 'Acompanhe suas atividades financeiras diárias.',
  schema: z.object({
    income: z.coerce.number().min(0).optional().or(z.literal('')),
    incomeSource: z.string().optional(),
    majorExpenses: z.coerce.number().min(0).optional().or(z.literal('')),
    expenseDescription: z.string().optional(),
    expenseCategory: z.enum(['food', 'transport', 'bills', 'entertainment', 'other']).optional().or(z.literal('')),
    financialFeeling: z.string().optional(),
  }),
  fields: [
    { name: 'income', label: 'Receita do Dia (R$)', type: 'number' },
    { name: 'incomeSource', label: 'Origem da Receita', type: 'textarea' },
    { name: 'majorExpenses', label: 'Principais Despesas (R$)', type: 'number' },
    { name: 'expenseDescription', label: 'Descrição das Despesas', type: 'textarea' },
    { name: 'expenseCategory', label: 'Categoria', type: 'select', options: [
      { value: 'food', label: 'Alimentação' },
      { value: 'transport', label: 'Transporte' },
      { value: 'bills', label: 'Contas' },
      { value: 'entertainment', label: 'Lazer' },
      { value: 'other', label: 'Outro' },
    ]},
    { name: 'financialFeeling', label: 'Humor Financeiro', type: 'textarea' },
  ],
};

export const careerLogForm: DiaryFormConfig = {
  diaryType: 'career-log',
  title: 'Registro de Carreira e Estudos',
  description: 'Acompanhe seu desempenho profissional e sua evolução acadêmica.',
  schema: z.object({
    workDays: z.array(z.string()).optional(),
    startTime: z.string().optional().or(z.literal('')),
    endTime: z.string().optional().or(z.literal('')),
    workInterval: z.coerce.number().min(0).optional().or(z.literal('')),
    role: z.string().optional(),
    mainActivity: z.string().optional(),
    studyDays: z.array(z.string()).optional(),
    studyActivity: z.string().optional(),
    studyDuration: z.coerce.number().min(0).optional().or(z.literal('')),
    studyInterval: z.coerce.number().min(0).optional().or(z.literal('')),
    satisfactionLevel: z.coerce.number().min(1).max(5).optional().or(z.literal('')),
    careerNotes: z.string().optional(),
  }),
  fields: [
    { name: 'workDays', label: 'Dias da Semana (Trabalho)', type: 'weekdays' },
    { name: 'role', label: 'Cargo ou Função Atual', type: 'text', placeholder: 'Ex: Desenvolvedor, Gerente...' },
    { name: 'startTime', label: 'Início do Expediente', type: 'time' },
    { name: 'endTime', label: 'Fim do Expediente', type: 'time' },
    { name: 'workInterval', label: 'Intervalo de Trabalho (minutos)', type: 'number', placeholder: 'Ex: 60' },
    { name: 'mainActivity', label: 'O que você entregou hoje?', type: 'textarea', placeholder: 'Descreva suas principais tarefas profissionais...' },
    { name: 'studyDays', label: 'Dias da Semana (Estudo)', type: 'weekdays' },
    { name: 'studyActivity', label: 'O que você estudou?', type: 'textarea', placeholder: 'Ex: Curso de IA, Inglês, MBA...' },
    { name: 'studyDuration', label: 'Duração do Estudo (minutos)', type: 'number', placeholder: 'Ex: 60' },
    { name: 'studyInterval', label: 'Intervalo de Estudo (minutos)', type: 'number', placeholder: 'Ex: 15' },
    { name: 'satisfactionLevel', label: 'Nível de Satisfação (1-5)', type: 'slider', min: 1, max: 5 },
    { name: 'careerNotes', label: 'Notas de Evolução', type: 'textarea', placeholder: 'Insights sobre sua carreira ou dificuldades enfrentadas...' },
  ],
};

export const activityLogForm: DiaryFormConfig = {
  diaryType: 'activity-log',
  title: 'Registro de Atividades',
  description: 'Planeje e registre as atividades do seu dia.',
  schema: z.object({
    activityType: z.enum(['exercise', 'study', 'leisure', 'work', 'other']).optional().or(z.literal('')),
    startTime: z.string().optional().or(z.literal('')),
    endTime: z.string().optional().or(z.literal('')),
    interval: z.coerce.number().min(0).optional().or(z.literal('')),
    description: z.string().optional().or(z.literal('')),
    daysOfWeek: z.array(z.string()).optional(),
  }),
  fields: [
    { name: 'activityType', label: 'Tipo', type: 'select', options: [
      { value: 'exercise', label: 'Exercício' },
      { value: 'study', label: 'Estudo' },
      { value: 'leisure', label: 'Lazer' },
      { value: 'work', label: 'Trabalho' },
      { value: 'other', label: 'Outro' },
    ]},
    { name: 'daysOfWeek', label: 'Dias da Semana', type: 'weekdays' },
    { name: 'startTime', label: 'Início', type: 'time' },
    { name: 'endTime', label: 'Fim', type: 'time' },
    { name: 'interval', label: 'Intervalo (minutos)', type: 'number', placeholder: 'Ex: 15' },
    { name: 'description', label: 'Descrição', type: 'textarea' },
  ],
};

export const diaryForms: Record<string, DiaryFormConfig> = {
  'health-scan': healthScanForm,
  'wellness-diary': wellnessDiaryForm,
  'finance-journal': financeJournalForm,
  'career-log': careerLogForm,
  'activity-log': activityLogForm,
};
