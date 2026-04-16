'use client';

import useSWRSubscription from 'swr/subscription';
import { mutate as globalMutate } from 'swr';
import {
  Query,
  onSnapshot,
  DocumentData,
  FirestoreError,
  QuerySnapshot,
  CollectionReference,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

/**
 * Hook to subscribe to a collection or query with real-time updates.
 * Optimized for stability and unique cache keys per query structure.
 */
export function useCollection<T = any>(
  target: Query<DocumentData> | CollectionReference<DocumentData> | null | undefined,
) {
  // Generate a robust and unique cache key.
  // For CollectionReference, we use .path. 
  // For Query, we attempt to create a unique string from its internal structure.
  const queryKey = (() => {
    if (!target) return null;
    if ('path' in target) return target.path;
    
    // Fallback for Query objects: Extract path and a hint of the query parameters
    try {
      const internalQuery = (target as any)._query;
      const path = internalQuery?.path?.segments?.join('/') || 'query';
      const filters = internalQuery?.filters?.length || 0;
      const orders = internalQuery?.explicitOrderBy?.length || 0;
      return `query:${path}:f${filters}:o${orders}`;
    } catch (e) {
      return 'query-fallback-' + Math.random();
    }
  })();

  const { data, error } = useSWRSubscription(queryKey, (key, { next }: any) => {
    if (!target) {
      return () => {};
    }

    const unsubscribe = onSnapshot(
      target,
      { includeMetadataChanges: true },
      (snapshot: QuerySnapshot<DocumentData>) => {
        const results = snapshot.docs.map((doc) => ({
          ...(doc.data() as T),
          id: doc.id,
          _isPending: doc.metadata.hasPendingWrites 
        }));
        
        next(null, results);
      },
      (err: FirestoreError) => {
        const reportedPath = 'path' in target 
          ? target.path 
          : (target as any)._query?.path?.toString() || 'query-context';
        
        const permissionError = new FirestorePermissionError({
          path: reportedPath,
          operation: 'list',
        } satisfies SecurityRuleContext);

        errorEmitter.emit('permission-error', permissionError);
        next(err);
      }
    );

    return unsubscribe;
  });

  const mutate = () => {
    if (queryKey) {
      globalMutate(queryKey);
    }
  };

  return {
    data: (data || []) as (T & { id: string, _isPending?: boolean })[],
    error: error || null,
    isLoading: data === undefined && !error,
    mutate
  };
}
