'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import {
  onAuthStateChanged,
  signOut,
  deleteUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  type AuthError,
  type User,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { useAuth as useFirebaseAuth, useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import { type ProfileSchema, type LoginSchema, type RegisterSchema } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { useRouter, usePathname } from 'next/navigation';
import { Icons } from '@/components/shared/icons';
import { setAdminClaim, validateAdminStatus } from '@/ai/flows/admin-flow';
import { ADMIN_MASTER_EMAIL } from '@/lib/constants';
import { motion, AnimatePresence } from 'framer-motion';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'premium';
  plan: 'free' | 'weekly' | 'pro';
  createdAt: any;
  emailVerified: boolean;
  avatarUrl?: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  weight?: number;
  height?: number;
  assistantName?: string;
  assistantGender?: 'male' | 'female';
  assistantVoice?: 'male' | 'female';
  lastAnalysisAt?: any;
  dailyAnalysisCount?: number;
  lastEntryAt?: Record<string, any>;
  expiresAt?: any;
  xp?: number;
  level?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: User | null;
  loading: boolean;
  error: AuthError | null;
  login: (values: LoginSchema) => Promise<void>;
  register: (values: RegisterSchema) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<ProfileSchema> | { avatarUrl: string }) => Promise<boolean>;
  deleteUserAccount: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MASTER_UID = "Af9Sukv2w7Yv3XzL9p6qR4mB1";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const auth = useFirebaseAuth();
  const db = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AuthError | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  const login = useCallback(async (values: LoginSchema) => {
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password);
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Erro no login', description: 'E-mail ou senha incorretos.' });
      throw err;
    }
  }, [auth, toast]);

  const register = useCallback(async (values: RegisterSchema) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;
      
      const isMaster = values.email.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase();
      const userDocRef = doc(db, 'users', user.uid);
      
      const initialProfile = {
        id: user.uid,
        email: user.email,
        name: values.name,
        role: isMaster ? 'admin' : 'user',
        plan: isMaster ? 'pro' : 'free',
        createdAt: serverTimestamp(),
      };
      
      await setDoc(userDocRef, initialProfile, { merge: true });

      if (isMaster) {
        await setAdminClaim({ uid: user.uid });
      }

      toast({ title: 'Conta criada!', description: 'Seja bem-vindo ao UniLife IA.' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Erro no cadastro', description: 'Não foi possível criar sua conta.' });
      throw err;
    }
  }, [auth, db, toast]);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await signOut(auth);
      router.replace('/login');
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Erro ao sair', description: err.message });
    } finally {
      setLoading(false);
    }
  }, [auth, router, toast]);

  const updateUserProfile = useCallback(async (data: Partial<ProfileSchema> | { avatarUrl: string }): Promise<boolean> => {
    if (!firebaseUser || !db) return false;
    const payload = {
        ...data,
        updatedAt: serverTimestamp()
    };
    try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        await setDoc(userRef, payload, { merge: true });
        return true;
    } catch (error: any) {
        console.error('[Auth:Update] Falha ao atualizar perfil:', error);
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `users/${firebaseUser.uid}`,
          operation: 'update',
          requestResourceData: payload
        }));
        return false;
    }
  }, [firebaseUser, db]);

  const deleteUserAccount = useCallback(async () => {
    if (!firebaseUser || !auth.currentUser) return;
    setLoading(true);
    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      await setDoc(userDocRef, { deleted: true, deletedAt: serverTimestamp() }, { merge: true });
      await deleteUser(auth.currentUser);
      toast({ title: 'Conta Excluída', description: 'Suas informações foram removidas com sucesso.' });
      router.replace('/');
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Erro ao excluir conta', description: 'Por questões de segurança, você precisa ter feito login recentemente para excluir sua conta.' });
    } finally {
      setLoading(false);
    }
  }, [auth, db, firebaseUser, router, toast]);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUser(null);
        setUserProfile(null);
        setLoading(false);
        if (pathname.startsWith('/dashboard')) router.replace('/login');
        return;
      }

      setFirebaseUser(user);
      const isMaster = user.email?.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase() || user.uid === MASTER_UID;

      // Protocolo Master: Auto-validação de permissões no login
      if (isMaster) {
          validateAdminStatus({ uid: user.uid, email: user.email || '' }).then(res => {
              if (res.success) user.getIdToken(true);
          });
      }

      const userDocRef = doc(db, 'users', user.uid);
      if (unsubscribeProfile) unsubscribeProfile();

      unsubscribeProfile = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          const finalRole = isMaster ? 'admin' : (data.role || 'user');
          const finalPlan = isMaster ? 'pro' : (data.plan || 'free');

          setUserProfile({ 
              ...data, 
              role: finalRole,
              plan: finalPlan,
              emailVerified: user.emailVerified 
          });
        } else {
          const initialProfile = {
            id: user.uid,
            email: user.email,
            name: user.displayName || 'Usuário',
            role: isMaster ? 'admin' : 'user',
            plan: isMaster ? 'pro' : 'free',
            createdAt: serverTimestamp(),
          };
          setDoc(userDocRef, initialProfile, { merge: true });
          setUserProfile(initialProfile as UserProfile);
        }
        setLoading(false);
      });

      if (pathname === '/login') {
          router.replace(isMaster ? '/dashboard/admin/analytics' : '/dashboard');
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, [auth, db, pathname, router]);

  const value = useMemo(() => {
    const isMasterUser = firebaseUser?.email?.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase() || firebaseUser?.uid === MASTER_UID;
    return { 
      user: userProfile, 
      firebaseUser, 
      loading, 
      error, 
      login, 
      register, 
      logout, 
      updateUserProfile, 
      deleteUserAccount,
      isAdmin: isMasterUser || userProfile?.role === 'admin'
    };
  }, [userProfile, firebaseUser, loading, error, login, register, logout, updateUserProfile, deleteUserAccount]);

  if (!hasHydrated) return null;

  return (
    <AuthContext.Provider value={value}>
      <AnimatePresence mode="wait">
        {loading && !userProfile ? (
          <motion.div 
            key="splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[9999] flex h-screen w-screen items-center justify-center bg-background"
          >
            <div className="flex flex-col items-center gap-4">
              <Icons.logo className="h-16 w-16 text-primary animate-pulse" />
              <p className="text-sm font-medium text-muted-foreground font-headline tracking-widest uppercase animate-pulse">
                UniLife IA: Sincronizando...
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="min-h-screen flex flex-col"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de un AuthProvider');
  }
  return context;
};
