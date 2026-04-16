'use client';

import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';
import { motion } from 'framer-motion';

interface BodyHologramProps {
  vitality: number; // 0-100
  symptoms: {
    id: string;
    location: string;
    description: string;
    severity: number;
  }[];
  isPulsing?: boolean;
  imageUrl?: string;
  isLoading?: boolean;
  gender?: 'male' | 'female' | 'other';
}

// Mapeamento de Tradução para Localização de Sintomas
const locationTranslations: Record<string, string> = {
  head: 'CABEÇA',
  chest: 'PEITO',
  stomach: 'ESTÔMAGO',
  back: 'COSTAS',
  left_arm: 'BRAÇO ESQ',
  right_arm: 'BRAÇO DIR',
  left_hand: 'MÃO ESQ',
  right_hand: 'MÃO DIR',
  left_leg: 'PERNA ESQ',
  right_leg: 'PERNA DIR',
  left_foot: 'PÉ ESQ',
  right_foot: 'PÉ DIR',
  arms: 'BRAÇOS',
  hands: 'MÃOS',
  legs: 'PERNAS',
  feet: 'PÉS',
  limbs: 'MEMBROS',
};

// Mapa de posições para silhueta Masculina (Postura Fechada - Alinhamento Central)
const maleSymptomPositions: Record<string, { top: string; left: string }> = {
  head: { top: '12%', left: '50.2%' },
  chest: { top: '28%', left: '50.2%' },
  stomach: { top: '42%', left: '50.2%' },
  back: { top: '35%', left: '50.2%' },
  left_arm: { top: '38%', left: '44%' },
  right_arm: { top: '38%', left: '56.5%' },
  left_hand: { top: '55%', left: '43%' },
  right_hand: { top: '55%', left: '57.5%' },
  left_leg: { top: '72%', left: '48%' }, // Centralizado
  right_leg: { top: '72%', left: '52%' }, // Centralizado
  left_foot: { top: '90%', left: '48.5%' }, // Pés quase juntos
  right_foot: { top: '90%', left: '51.5%' }, // Pés quase juntos
  limbs: { top: '80%', left: '50.2%' },
};

// Mapa de posições para silhueta Feminina (Postura Aberta - Alinhamento Lateral)
const femaleSymptomPositions: Record<string, { top: string; left: string }> = {
  head: { top: '12%', left: '50%' },
  chest: { top: '28%', left: '50%' },
  stomach: { top: '42%', left: '50%' },
  back: { top: '35%', left: '50%' },
  left_arm: { top: '38%', left: '34%' },
  right_arm: { top: '38%', left: '66%' },
  left_hand: { top: '55%', left: '30%' },
  right_hand: { top: '55%', left: '70%' },
  left_leg: { top: '73%', left: '43%' }, // Alinhado à silhueta aberta
  right_leg: { top: '73%', left: '57%' }, // Alinhado à silhueta aberta
  left_foot: { top: '90%', left: '44%' }, // Pés abertos
  right_foot: { top: '90%', left: '56%' }, // Pés abertos
  limbs: { top: '80%', left: '50%' },
};

export function BodyHologram({
  vitality,
  symptoms,
  isPulsing,
  imageUrl,
  isLoading,
  gender = 'male',
}: BodyHologramProps) {
  if (isLoading) {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <Skeleton className="h-full w-full rounded-xl" />
      </div>
    );
  }

  const isMale = gender === 'male';
  const activePositionMap = isMale ? maleSymptomPositions : femaleSymptomPositions;

  const getSeverityStyle = (severity: number) => {
    // Padrão Mobile: Ajuste de tamanho de aura para telas menores
    const baseClasses = "rounded-full animate-pulse blur-[3px] opacity-60 transition-all duration-1000";
    if (severity <= 3) return cn(baseClasses, 'bg-chart-1 shadow-[0_0_15px_hsl(var(--chart-1))] h-3.5 w-3.5 sm:h-5 sm:w-5');
    if (severity <= 6) return cn(baseClasses, 'bg-chart-2 shadow-[0_0_15px_hsl(var(--chart-2))] h-4 w-4 sm:h-6 sm:w-6');
    if (severity <= 8) return cn(baseClasses, 'bg-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.7)] h-5 w-5 sm:h-7 sm:w-7');
    return cn(baseClasses, 'bg-destructive shadow-[0_0_15px_hsl(var(--destructive))] h-6 w-6 sm:h-8 sm:w-8');
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-visible">
      {/* Luz de Base Premium - Sincronizada com Calcanhares */}
      <div className="absolute bottom-[-0.5rem] sm:bottom-[-2.5rem] left-1/2 -translate-x-1/2 w-full max-w-[120px] sm:max-w-[400px] flex flex-col items-center pointer-events-none z-0">
        <div className="h-6 sm:h-24 w-full bg-[radial-gradient(ellipse_at_bottom,hsl(var(--primary)/0.4),transparent_70%)] animate-hologram-base-pulse" />
        <div className="h-0.5 sm:h-3 w-2/3 rounded-[50%] bg-[hsl(var(--primary)/0.2)] shadow-[0_0_10px_hsl(var(--primary))] ring-1 ring-primary animate-hologram-base-pulse mt-[-0.25rem] sm:mt-[-1.5rem]" />
      </div>

      <TooltipProvider>
        <motion.div 
          className={cn(
            "relative h-full w-full animate-hologram-float z-10 flex items-center justify-center will-change-transform",
            isMale ? "scale-[1.1] sm:scale-[1.25] origin-bottom" : "scale-100"
          )}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        >
          {imageUrl ? (
            <div className="relative h-full w-full">
              <Image
                src={imageUrl}
                alt="Holograma Corporal"
                fill
                className="object-contain drop-shadow-[0_0_10px_hsl(var(--primary)/0.6)]"
                priority
                unoptimized
              />
              <div className="absolute inset-0">
                {symptoms.map((symptom) => {
                  const pos = activePositionMap[symptom.location] || activePositionMap.limbs;
                  const translatedLoc = locationTranslations[symptom.location] || symptom.location.replace('_', ' ').toUpperCase();
                  
                  return (
                    <Tooltip key={symptom.id}>
                      <TooltipTrigger asChild>
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20"
                          style={{ ...pos }}
                        >
                          <div className={getSeverityStyle(symptom.severity)} />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent className="text-[10px] sm:text-xs bg-black/90 border-primary/20 backdrop-blur-md">
                        <p className="font-bold uppercase">{translatedLoc}: {symptom.severity}/10</p>
                        <p className="opacity-80">{symptom.description}</p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-muted-foreground opacity-50">
              <Loader2 className="h-8 w-8 sm:h-12 sm:w-12 animate-spin mb-2" />
              <p className="text-[8px] sm:text-[10px] uppercase font-headline">Sincronizando...</p>
            </div>
          )}
        </motion.div>
      </TooltipProvider>
    </div>
  );
}