
'use client';
    
import useSWRSubscription, { type SWRSubscriptionOptions } from 'swr/subscription';
import { mutate as globalMutate } from 'swr';
import {
  DocumentReference,
  onSnapshot,
  DocumentData,
  FirestoreError,
  DocumentSnapshot,
} from 'firebase/firestore';
import { errorEmitter, usePerformance } from '@/firebase';
import { FirestorePermissionError } from '@/firebase/errors';
import { trace } from 'firebase/performance';

/** Tipo de utilidade para adicionar um campo 'id' a um tipo T. */
type WithId<T> = T & { id: string };

/**
 * Interface para o valor de retorno do hook useDoc.
 * @template T Tipo dos dados do documento.
 */
export interface UseDocResult<T> {
  data: WithId<T> | null; 
  isLoading: boolean;       
  error: FirestoreError | Error | null; 
  mutate: () => void;
}

/**
 * Hook do React para se inscrever em um único documento do Firestore em tempo real, com cache SWR.
 */
export function useDoc<T = any>(
  memoizedDocRef: (DocumentReference<DocumentData> & {__memo?: boolean}) | null | undefined,
): UseDocResult<T> {
  const performance = usePerformance();

  if (typeof window === 'undefined') {
    return { 
      data: null, 
      isLoading: false, 
      error: new Error("useDoc não pode ser executado no lado do servidor."),
      mutate: () => {},
    };
  }

  if (memoizedDocRef && !memoizedDocRef.__memo) {
    throw new Error('A referência de documento passada para useDoc não foi devidamente memoizada usando useMemoFirebase.');
  }

  const docKey = memoizedDocRef ? memoizedDocRef.path : null;

  const { data, error } = useSWRSubscription(docKey, (key, { next }: SWRSubscriptionOptions<WithId<T> | null, Error>) => {
    if (!memoizedDocRef) {
        return () => {};
    }

    const docTrace = performance ? trace(performance, `useDoc: ${key}`) : null;
    let isInitialLoad = true;
    docTrace?.start();

    const unsubscribe = onSnapshot(
      memoizedDocRef,
      (snapshot: DocumentSnapshot<DocumentData>) => {
        if (isInitialLoad) {
          docTrace?.stop();
          isInitialLoad = false;
        }
        if (snapshot.exists()) {
          next(null, { ...(snapshot.data() as T), id: snapshot.id });
        } else {
          next(null, null);
        }
      },
      (err: FirestoreError) => {
        if (isInitialLoad) {
          docTrace?.stop();
          isInitialLoad = false;
        }
        
        const contextualError = new FirestorePermissionError({
          operation: 'get',
          path: memoizedDocRef.path,
        });

        errorEmitter.emit('permission-error', contextualError);
        
        // CRITICAL: Return error to next() to stop isLoading spinner
        next(contextualError);
      }
    );

    return unsubscribe;
  });

  const mutate = () => {
    if (docKey) {
      globalMutate(docKey);
    }
  };

  return {
    data: data === undefined ? null : (data instanceof Error ? null : data),
    error: error instanceof Error ? error : (data instanceof Error ? data : null),
    isLoading: data === undefined && error === undefined,
    mutate
  };
}
