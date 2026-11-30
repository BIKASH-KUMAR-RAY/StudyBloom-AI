import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@clerk/react';
import { setAuthTokenGetter } from '../services/api';

export function ClerkApiBridge({ children }: { children: ReactNode }) {
  const { getToken } = useAuth();

  useEffect(() => {
    setAuthTokenGetter(getToken);
    return () => setAuthTokenGetter(undefined);
  }, [getToken]);

  return children;
}
