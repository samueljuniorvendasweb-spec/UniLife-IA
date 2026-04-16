
import { AuthForm } from '@/components/auth/auth-form';

/**
 * Página de autenticação do sistema.
 * Status SRE: Imunidade de Runtime Ativa.
 * Trigger de Rebuild: Forçando regeneração de build-manifest.json.
 */
export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <AuthForm />
    </div>
  );
}
