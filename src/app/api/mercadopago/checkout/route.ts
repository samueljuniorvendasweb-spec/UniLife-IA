import { NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import * as admin from 'firebase-admin';
import { getApps, cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const client = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || '',
});

function getAdminApp() {
  const existingApps = getApps();
  if (existingApps.length > 0) return existingApps[0];

  if (!process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY is not defined");
  }

  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);

  return initializeApp({
    credential: cert(serviceAccount),
  }, 'checkout-admin');
}

export async function POST(req: Request) {
  try {
    const { plan, userId } = await req.json();

    // Busca preços dinâmicos do Firestore
    const app = getAdminApp();
    const db = getFirestore(app);
    const configDoc = await db.doc('appConfig/main').get();
    const config = configDoc.exists ? configDoc.data() : {};

    const planDetails = {
      weekly: { 
        title: `UniLife Weekly (${config?.daysWeekly || 7} Dias)`, 
        price: config?.priceWeekly || 4.90 
      },
      pro: { 
        title: `UniLife Pro (${config?.daysPro || 30} Dias)`, 
        price: config?.pricePro || 14.90 
      }
    };

    const selected = planDetails[plan as keyof typeof planDetails];

    if (!selected) {
        return NextResponse.json({ error: 'Plano inválido' }, { status: 400 });
    }

    const preference = new Preference(client);
    const result = await preference.create({
      body: {
        items: [
          {
            id: plan,
            title: selected.title,
            unit_price: selected.price,
            quantity: 1,
            currency_id: 'BRL',
          },
        ],
        external_reference: userId,
        back_urls: {
          success: `${req.headers.get('origin')}/dashboard/settings?status=success`,
          failure: `${req.headers.get('origin')}/dashboard/settings?status=failure`,
        },
        auto_return: 'approved',
        notification_url: `${process.env.NEXT_PUBLIC_APP_URL || req.headers.get('origin')}/api/mercadopago/webhook`,
      },
    });

    return NextResponse.json({ url: result.init_point });
  } catch (error: any) {
    console.error('MP Checkout Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
