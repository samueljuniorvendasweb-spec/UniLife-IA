import { NextResponse } from 'next/server';
import { MercadoPagoConfig, Payment } from 'mercadopago';
import { setSubscriptionPlanAdmin } from '@/ai/flows/admin-flow';

const client = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || '',
});

/**
 * Endpoint de Webhook do Mercado Pago (Cérebro Financeiro).
 * Valida o pagamento diretamente na API do MP antes de liberar o acesso.
 */
export async function POST(req: Request) {
  const { searchParams } = new URL(req.url);
  const paymentId = searchParams.get('data.id') || searchParams.get('id');

  if (!paymentId) {
    console.warn('[Webhook:MP] Notificação recebida sem ID de pagamento.');
    return NextResponse.json({ ok: true });
  }

  try {
    const payment = new Payment(client);
    const data = await payment.get({ id: paymentId });

    if (data.status === 'approved') {
      const userId = data.external_reference; // O UID do Firebase enviado no checkout
      
      const amount = data.transaction_amount || 0;
      
      // Lógica de detecção de plano baseada no valor pago
      // Ajustável conforme as configurações do AppConfig
      const planId: 'weekly' | 'pro' = amount < 10 ? 'weekly' : 'pro';

      if (userId) {
        console.log(`[Webhook:MP] ✅ Pagamento Aprovado! ID: ${paymentId}. Liberando plano ${planId} para o usuário: ${userId}`);
        
        // Chamada ao Admin SDK para atualizar Custom Claims e Firestore atomicamente
        const result = await setSubscriptionPlanAdmin({ uid: userId, plan: planId });
        
        if (!result.success) {
          throw new Error(`Falha ao sincronizar acesso no Firebase: ${result.message}`);
        }
        
        console.log(`[Webhook:MP] 🚀 Acesso liberado com sucesso para ${userId}`);
      }
    } else {
      console.log(`[Webhook:MP] Notificação recebida. Status: ${data.status} (ID: ${paymentId})`);
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error('[Webhook:MP] ❌ Erro Crítico no processamento:', error.message);
    // Retornamos OK para o MP não ficar tentando reenviar infinitamente em caso de erro lógico, 
    // mas logamos o erro para auditoria manual no Painel Master.
    return NextResponse.json({ ok: true, error: error.message });
  }
}