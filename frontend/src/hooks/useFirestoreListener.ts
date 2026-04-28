import { useEffect, useRef } from 'react';
import { collection, onSnapshot, query, orderBy, limit, QueryConstraint } from 'firebase/firestore';
import { db } from '../config/firebase';

interface UseFirestoreListenerOptions {
  collectionPath: string;
  constraints?: QueryConstraint[];
  onData: (docs: any[]) => void;
  enabled?: boolean;
}

/**
 * Subscribes to a Firestore collection with real-time updates.
 * Automatically unsubscribes on unmount.
 */
export function useFirestoreListener({
  collectionPath,
  constraints = [],
  onData,
  enabled = true,
}: UseFirestoreListenerOptions): void {
  const onDataRef = useRef(onData);
  onDataRef.current = onData;

  useEffect(() => {
    if (!enabled) return;

    const q = query(collection(db, collectionPath), ...constraints);
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          // Convert Firestore Timestamps to ISO strings for Redux serialization
          ...(doc.data().createdAt?.toDate && {
            createdAt: doc.data().createdAt.toDate().toISOString(),
          }),
          ...(doc.data().updatedAt?.toDate && {
            updatedAt: doc.data().updatedAt.toDate().toISOString(),
          }),
          ...(doc.data().timestamp?.toDate && {
            timestamp: doc.data().timestamp.toDate().toISOString(),
          }),
        }));
        onDataRef.current(docs);
      },
      (error) => {
        console.error(`Firestore listener error on ${collectionPath}:`, error);
      }
    );

    return unsubscribe;
  }, [collectionPath, enabled]);
}
