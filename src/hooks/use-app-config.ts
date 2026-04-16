'use client';

import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';

export interface AppConfig {
  appName: string;
  logoUrl: string;
  hologramImageUrlMale: string;
  hologramImageUrlFemale: string;
  assistantImageUrl: string;
  assistantImageUrlFemale: string;
  // Planos e Preços
  priceWeekly?: number;
  daysWeekly?: number;
  pricePro?: number;
  daysPro?: number;
  // CMS Landing Page
  landingHeroTitle?: string;
  landingHeroSubtitle?: string;
  landingHeroImage?: string;
  landingFeature1Title?: string;
  landingFeature1Desc?: string;
  landingFeature2Title?: string;
  landingFeature2Desc?: string;
  landingFeature3Title?: string;
  landingFeature3Desc?: string;
  landingFeature4Title?: string;
  landingFeature4Desc?: string;
  landingMobileTitle?: string;
  landingMobileDesc?: string;
  landingMobileCarousel?: string[];
  landingAiTitle?: string;
  landingAiDesc?: string;
  footerContact?: string;
  footerCnpj?: string;
  marketingSpend?: number;
}

const defaultAppConfig: AppConfig = {
  appName: 'UniLife IA',
  logoUrl: '',
  hologramImageUrlMale: '',
  hologramImageUrlFemale: '',
  assistantImageUrl: '',
  assistantImageUrlFemale: '',
  // Default values for Plans
  priceWeekly: 4.90,
  daysWeekly: 7,
  pricePro: 14.90,
  daysPro: 30,
  // Default values for Landing Page
  landingHeroTitle: 'A Camada de Inteligência para a Sua Vida',
  landingHeroSubtitle: 'UniLife IA conecta os pontos entre sua Saúde, Bem-estar, Finanças e Carreira para lhe dar clareza para agir.',
  landingFeature1Title: 'Saúde Preditiva',
  landingFeature1Desc: 'Antecipe tendências e riscos com base nos seus dados diários de saúde e bem-estar.',
  landingFeature2Title: 'Bem-estar Otimizado',
  landingFeature2Desc: 'Entenda a conexão entre seu humor, estresse e atividades para uma mente mais equilibrada.',
  landingFeature3Title: 'Finanças Inteligentes',
  landingFeature3Desc: 'Visualize como seus padrões de gastos impactam seu bem-estar financeiro e emocional.',
  landingFeature4Title: 'Performance de Carreira',
  landingFeature4Desc: 'Correlacione sua produtividade com hábitos de sono, saúde e foco para impulsionar sua carreira.',
  landingMobileTitle: 'Leve o UniLife no seu bolso',
  landingMobileDesc: 'Adicione o UniLife IA à sua tela inicial e desfrute de uma experiência imersiva e rápida. Registre seus dados de qualquer lugar, mesmo offline.',
  landingMobileCarousel: [],
  landingAiTitle: 'Inteligência em Ação',
  landingAiDesc: 'Converse com a UniLife IA e obtenha insights instantâneos sobre sua vida. Seu assistente pessoal tecnológico conecta seus dados para te dar clareza.',
  footerContact: 'Contato samueljunior.vendasweb@gmail.com | Telefone: (41) 98469-6909',
  footerCnpj: 'CNPJ: 39.494.766/0001-05',
};

export function useAppConfig() {
  const [config, setConfig] = useState<AppConfig>(defaultAppConfig);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const db = useFirestore();

  useEffect(() => {
    if (!db) {
        setLoading(false);
        return;
    };

    const docRef = doc(db, 'appConfig', 'main');
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Merge with defaults to ensure keys are always present
          setConfig({ ...defaultAppConfig, ...data } as AppConfig);
        } else {
          setConfig(defaultAppConfig);
        }
        setLoading(false);
      },
      (err) => {
        if (err.code === 'permission-denied') {
            console.warn("Firestore: Ignorando erro de permissão transitório para config pública.");
            return;
        }

        console.error('Error fetching app config:', err);
        const contextualError = new FirestorePermissionError({
            operation: 'get',
            path: 'appConfig/main',
        });
        setError(contextualError);
        errorEmitter.emit('permission-error', contextualError);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [db]);

  return { config, loading, error };
}
