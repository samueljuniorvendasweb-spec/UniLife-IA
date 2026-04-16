export const dashboardDiagnoses = [
    {
      "topico": "saude",
      "diagnostico": "Risco de vitalidade detectado. Frequência de tags como 'dor' ou 'cansaço' acima da média. Se citar 'dor' > 3x na semana, recomenda-se consulta médica.",
      "ajuda": "Inicie o script de Higiene do Sono. Ajuste hidratação e monitore a consistência dos treinos (Meta: 5/7 dias). Considere reduzir o consumo de açúcar.",
      "evolucao": "Melhora na energia em 2 semanas. Acompanhe a relação entre 'sono' e 'energia' no gráfico de performance."
    },
    {
      "topico": "bem_estar",
      "diagnostico": "Equilíbrio emocional em foco. Padrão de sono abaixo de 6h detectado. Tags 'estresse' e 'pressão' indicam sobrecarga interna ou externa.",
      "ajuda": "Pratique a técnica de Escudo da Serenidade. Foque em gratidão e momentos de silêncio para reduzir o nível de estresse percebido.",
      "evolucao": "Estabilidade emocional esperada em 3-4 semanas. Use o Mood Tracker para identificar gatilhos de ansiedade."
    },
    {
      "topico": "financas",
      "diagnostico": "Saúde financeira em análise. Tags 'cartão' e 'limite' indicam risco de endividamento ou compras por impulso.",
      "ajuda": "Execute o alerta de consumo para gastos não planejados. Calcule a razão entre receita e despesas e defina uma reserva de emergência.",
      "evolucao": "Redução de gastos supérfluos em 1 mês. Aumento da taxa de economia e crescimento de patrimônio estável."
    },
    {
      "topico": "carreira",
      "diagnostico": "Evolução profissional estratégica. Frequência alta de 'reunião' e 'cansado' pode indicar início de burnout.",
      "ajuda": "Aplique o script de Burnout Check. Replaneje prioridades, foque em capacitação e novas habilidades para subir de cargo.",
      "evolucao": "Aumento da produtividade em 4-6 semanas. Melhora na entrega de resultados e clareza na trajetória profissional."
    }
];

export const chatKeywords = [
  // --- SISTEMA ANTI-TRAVA (Conflitos de Ambiguidade) ---
  {
    "palavra_chave": "ponto",
    "topico": "Ambiguidade",
    "grau": 1,
    "resposta": "Você se refere ao seu horário de trabalho (bater ponto) ou a um ponto de vista/meta específica?",
    "se_acompanhado_de": ["horário", "trabalho", "bater", "serviço"],
    "pergunta_fallback": "Você se refere ao horário de trabalho ou a um ponto de vista específico?"
  },
  {
    "palavra_chave": "balanço",
    "topico": "Ambiguidade",
    "grau": 1,
    "resposta": "Você quer falar do balanço financeiro (saldo da conta) ou do seu equilíbrio emocional e pessoal?",
    "se_acompanhado_de": ["dinheiro", "banco", "conta", "saldo", "gastos"],
    "pergunta_fallback": "Você quer ver o saldo da sua conta ou está falando de equilíbrio emocional?"
  },

  // --- SAÚDE FÍSICA ---
  {
    "palavra_chave": "dor",
    "topico": "saude",
    "grau": 6,
    "resposta": [
      "Sinto muito pela dor. É algo agudo ou você já sente isso há tempo?",
      "A dor é um sinal do corpo. Você já tentou descansar essa região hoje?",
      "Registrei esse evento para monitorarmos a frequência no seu histórico de vitalidade."
    ]
  },
  {
    "palavra_chave": "treino",
    "topico": "saude",
    "grau": 2,
    "resposta": [
      "Foco total! O movimento gera endorfina. Parabéns por não furar hoje!",
      "Constância vence a intensidade. Como você se sente após o treino?",
      "Treino registrado. Lembre-se que sua evolução física começa no descanso."
    ]
  },
  {
    "palavra_chave": "energia",
    "topico": "saude",
    "grau": 3,
    "resposta": "Sua energia física impacta diretamente sua produtividade. Identifiquei seu relato sobre vitalidade."
  },
  {
    "palavra_chave": "sono",
    "topico": "saude",
    "grau": 4,
    "resposta": "Dormir bem é o pilar invisível da saúde. Vamos monitorar seu padrão de descanso."
  },
  {
    "palavra_chave": "febre",
    "topico": "saude",
    "grau": 5,
    "resposta": "Febre persistente exige atenção. Como está sua hidratação e temperatura agora?"
  },

  // --- FINANÇAS PESSOAIS ---
  {
    "palavra_chave": "gastei",
    "topico": "financas",
    "grau": 5,
    "resposta": [
      "Esse gasto estava planejado ou foi uma surpresa?",
      "Anotado. Isso impacta sua meta mensal em quanto?",
      "Entendi. Vamos ajustar o restante da semana para compensar?"
    ]
  },
  {
    "palavra_chave": "comprei",
    "topico": "financas",
    "grau": 4,
    "resposta": "Anotado. Organizar os gastos é o primeiro passo para a liberdade financeira."
  },
  {
    "palavra_chave": "investimento",
    "topico": "financas",
    "grau": 2,
    "resposta": "Dinheiro é energia. Para onde a sua está fluindo hoje? Investir é plantar seu futuro."
  },
  {
    "palavra_chave": "cartão",
    "topico": "financas",
    "grau": 6,
    "resposta": "O uso do cartão deve ser estratégico. Você sente que o limite está sob controle?"
  },

  // --- CARREIRA E ESTUDOS ---
  {
    "palavra_chave": "trabalho",
    "topico": "carreira",
    "grau": 4,
    "resposta": [
      "Trabalho focado gera resultados exponenciais. Qual a prioridade de hoje?",
      "Sua evolução profissional depende da sua estratégia. Vamos planejar os próximos passos?",
      "O trabalho dignifica, mas a estratégia acelera seu crescimento."
    ]
  },
  {
    "palavra_chave": "estudar",
    "topico": "carreira",
    "grau": 2,
    "resposta": "O aprendizado contínuo é o que te diferencia no mercado. Como está o foco nos estudos?"
  },
  {
    "palavra_chave": "chefe",
    "topico": "carreira",
    "grau": 5,
    "resposta": "Relacionamentos profissionais são complexos. O que houve com sua liderança hoje?"
  },
  {
    "palavra_chave": "promoção",
    "topico": "carreira",
    "grau": 4,
    "resposta": "Buscando o próximo nível? Vamos analisar o que falta para você atingir essa meta."
  },

  // --- CONVERSACIONAL (Saudações) ---
  {
    "palavra_chave": "oi",
    "topico": "Conversacional",
    "grau": 1,
    "resposta": "Olá, {{name}}! Como posso te ajudar a evoluir hoje?"
  },
  {
    "palavra_chave": "olá",
    "topico": "Conversacional",
    "grau": 1,
    "resposta": "Olá, {{name}}! Estou aqui para sincronizar sua rotina. O que vamos analisar?"
  },
  {
    "palavra_chave": "bom dia",
    "topico": "Conversacional",
    "grau": 1,
    "resposta": "Bom dia, {{name}}! Preparado para um dia de alta performance?"
  },
  {
    "palavra_chave": "boa tarde",
    "topico": "Conversacional",
    "grau": 1,
    "resposta": "Boa tarde, {{name}}! Como está o progresso das suas metas hoje?"
  },
  {
    "palavra_chave": "boa noite",
    "topico": "Conversacional",
    "grau": 1,
    "resposta": "Boa noite, {{name}}! Hora de desacelerar e preparar seu corpo para o descanso."
  }
];
