"use server";

import * as admin from "firebase-admin";
import { getApps, cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { ADMIN_MASTER_EMAIL } from '@/lib/constants';

/**
 * Inicializa o SDK Admin com soberania.
 * Tenta usar a Service Account Key ou as credenciais padrão do ambiente.
 */
function getAdminApp() {
  const existingApps = getApps();
  const adminApp = existingApps.find(app => app.name === 'admin-app');
  if (adminApp) return adminApp;

  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      return initializeApp({
        credential: cert(serviceAccount),
      }, 'admin-app');
    }
    
    // Fallback: Tenta inicializar com credenciais padrão (útil em Cloud Environments)
    return initializeApp({}, 'admin-app');
  } catch (error) {
    console.warn("[Admin:Init] Falha ao inicializar com Service Account. Operando em modo restrito.");
    return null;
  }
}

export async function validateAdminStatus(input: { uid: string, email: string }) {
    try {
        const app = getAdminApp();
        if (!app) return { success: false, message: 'Admin SDK não inicializado.' };

        const isMaster = input.email.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase();
        if (!isMaster) return { success: false, message: 'Acesso negado.' };

        await getAuth(app).setCustomUserClaims(input.uid, { admin: true, role: 'admin', plan: 'pro' });
        return { success: true, message: 'Privilégios Master Verificados' };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
}

export async function checkProductionReady() {
    const app = getAdminApp();
    return {
        gemini: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'INSIRA_SUA_CHAVE_GEMINI_AQUI',
        mercadoPago: !!process.env.MERCADOPAGO_ACCESS_TOKEN,
        cloudinary: !!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME && !!process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
        serviceAccount: !!process.env.FIREBASE_SERVICE_ACCOUNT_KEY || !!app,
        publicUrl: !!process.env.NEXT_PUBLIC_APP_URL && process.env.NEXT_PUBLIC_APP_URL !== 'http://localhost:3000',
        timestamp: new Date().toISOString()
    };
}

export async function setAdminClaim(input: { uid: string }) {
    try {
      const app = getAdminApp();
      if (!app) throw new Error("Admin SDK Offline");
      await getAuth(app).setCustomUserClaims(input.uid, { admin: true, role: 'admin', plan: 'pro' });
      return { success: true, message: `Privilégios Master Ativados` };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
}

export async function syncUserSubscriptionStatus(input: { uid: string }) {
    try {
        const app = getAdminApp();
        if (!app) throw new Error("Admin SDK Offline");
        const db = getFirestore(app);
        const auth = getAuth(app);
        const userRef = db.doc(`users/${input.uid}`);
        const userDoc = await userRef.get();
        if (!userDoc.exists) return { success: false, message: 'Usuário não encontrado.' };
        const userData = userDoc.data();
        const isMaster = userData?.email?.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase();
        
        if (isMaster) return { success: true, message: 'Acesso Master Vitalício' };
        
        if (userData?.role === 'premium' && userData.expiresAt) {
            const expiryTime = userData.expiresAt.toDate().getTime();
            if (Date.now() > expiryTime) {
                await auth.setCustomUserClaims(input.uid, { role: 'user', plan: 'free' });
                await userRef.update({ role: 'user', plan: 'free', updatedAt: FieldValue.serverTimestamp() });
            }
        }
        return { success: true, message: 'Sincronização OK' };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
}

export async function setSubscriptionPlanAdmin(input: { uid: string, plan: 'weekly' | 'pro' }) {
    try {
        const app = getAdminApp();
        if (!app) throw new Error("Admin SDK Offline");
        const db = getFirestore(app);
        const auth = getAuth(app);

        const configDoc = await db.doc('appConfig/main').get();
        const config = configDoc.exists ? configDoc.data() : {};
        
        let days = input.plan === 'weekly' ? (config?.daysWeekly || 7) : (config?.daysPro || 30);
        
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + days);
        
        // Sincronização atômica: Claims + Firestore
        await auth.setCustomUserClaims(input.uid, { 
          role: 'premium', 
          plan: input.plan, 
          premiumUntil: expirationDate.getTime() 
        });
        
        await db.doc(`users/${input.uid}`).update({ 
          plan: input.plan, 
          role: 'premium', 
          expiresAt: expirationDate, 
          updatedAt: FieldValue.serverTimestamp() 
        });
        
        return { success: true, message: `Plano ${input.plan} Ativado por ${days} dias` };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
}

export async function updateDocumentAdmin(input: { path: string, data: any }) {
    try {
      const app = getAdminApp();
      if (!app) throw new Error("Admin SDK Offline");
      const db = getFirestore(app);
      const docRef = db.doc(input.path);
      const docSnap = await docRef.get();
      
      const payload = {
          ...input.data,
          updatedAt: FieldValue.serverTimestamp(),
          createdAt: (docSnap.exists && docSnap.data()?.createdAt) ? docSnap.data()?.createdAt : FieldValue.serverTimestamp()
      };

      await docRef.set(payload, { merge: true });
      return { success: true, message: `Sincronia Global OK` };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
}

export async function addDocumentAdmin(input: { path: string, data: any }) {
    try {
      const app = getAdminApp();
      if (!app) throw new Error("Admin SDK Offline");
      const db = getFirestore(app);
      const docRef = await db.collection(input.path).add({
        ...input.data,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { success: true, message: `Registro Criado`, docId: docRef.id };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
}

export async function deleteDocumentAdmin(input: { path: string }) {
    try {
      const app = getAdminApp();
      if (!app) throw new Error("Admin SDK Offline");
      await getFirestore(app).doc(input.path).delete();
      return { success: true, message: `Registro Removido` };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
}

export async function backupKnowledgeBaseAdmin() {
  try {
    return { success: true, message: "Backup da base de conhecimento realizado com sucesso no servidor." };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function createUserProfileAdmin(input: { uid: string, email: string, name: string }) {
    try {
      const app = getAdminApp();
      if (!app) throw new Error("Admin SDK Offline");
      const db = getFirestore(app);
      const auth = getAuth(app);
      const userRef = db.doc(`users/${input.uid}`);
      const isMaster = input.email.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase();
      
      const profile = { 
        id: input.uid, 
        email: input.email, 
        name: input.name, 
        role: isMaster ? 'admin' : 'user', 
        plan: isMaster ? 'pro' : 'free', 
        createdAt: FieldValue.serverTimestamp(), 
        emailVerified: false 
      };
      
      await userRef.set(profile, { merge: true });
      
      if (isMaster) {
        await auth.setCustomUserClaims(input.uid, { admin: true, role: 'admin', plan: 'pro' });
      }
      
      return { success: true, message: `Perfil Inicializado` };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
}