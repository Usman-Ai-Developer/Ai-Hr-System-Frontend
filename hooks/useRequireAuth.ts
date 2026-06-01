// hooks/useRequireAuth.ts
'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './useAuth';

export function useRequireAuth(allowedRoles?: string[]) {
  const { user, status } = useAuth();
  const router = useRouter();
  const isRedirecting = useRef(false);

  useEffect(() => {
    // Wait for auth to resolve
    if (status === 'pending') return;

    // Prevent multiple redirects
    if (isRedirecting.current) return;

    // No user → redirect to login
    if (!user) {
      isRedirecting.current = true;
      router.replace('/login');
      return;
    }

    // Role check: if allowedRoles provided and user's role not included, redirect to correct dashboard
    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      const correctPath = user.role === 'hr' ? '/hr/dashboard' : '/candidate/jobs';
      // Avoid redirecting to the same path
      if (window.location.pathname !== correctPath) {
        isRedirecting.current = true;
        router.replace(correctPath);
      }
    }
  }, [user, status, router, allowedRoles]);

  return { user, isLoading: status === 'pending' };
}