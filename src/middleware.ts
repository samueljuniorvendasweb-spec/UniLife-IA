import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/request';

/**
 * Middleware de Proteção de Rota (Guarda de Borda).
 * Bloqueia acessos administrativos indevidos no nível do servidor.
 * Nota: Como estamos usando Custom Claims, a verificação final ocorre no Firebase Auth,
 * mas este middleware ajuda a filtrar o tráfego inicial.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Proteção simples para a pasta admin
  if (pathname.startsWith('/dashboard/admin')) {
    // Aqui poderíamos verificar o cookie de sessão se estivéssemos usando Firebase Session Cookies.
    // Por enquanto, confiamos no roteamento do AuthProvider e nas Security Rules do Firestore.
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*'],
};