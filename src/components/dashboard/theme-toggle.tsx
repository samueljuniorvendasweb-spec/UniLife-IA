'use client';

import { Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  toggle: () => void;
}

export function ThemeToggle({ theme, toggle }: ThemeToggleProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      className="h-8 w-8 rounded-full transition-all hover:bg-muted"
      title={theme === 'light' ? 'Alternar para Modo Escuro' : 'Alternar para Modo Claro'}
    >
      {theme === 'light' ? (
        <Moon className="h-[1.2rem] w-[1.2rem] text-slate-700 transition-all" />
      ) : (
        <Sun className="h-[1.2rem] w-[1.2rem] text-primary transition-all" />
      )}
      <span className="sr-only">Alternar Tema</span>
    </Button>
  );
}