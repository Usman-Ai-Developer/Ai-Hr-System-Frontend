// hooks/useAuth.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authAPI } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { setCookie, deleteCookie } from '@/lib/cookies';

export function useAuth() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const { data: user, status } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const token = localStorage.getItem('accessToken');
      if (!token) return null;
      try {
        const res = await authAPI.me();
        const userData = res.data;
        const role = userData.role;

        if (role) {
          localStorage.setItem('userRole', role);
          setCookie('userRole', role);
        }
        return userData;
      } catch (err: any) {
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          localStorage.clear();
          deleteCookie('accessToken');
          deleteCookie('userRole');
          queryClient.clear();
          router.push('/login');
        }
        return null;
      }
    },
    retry: false,
    staleTime: Infinity,
  });

  const loginMutation = useMutation({
    mutationFn: authAPI.login,
    onSuccess: (response) => {
      const data = response.data;
      console.log('🔑 Login response:', data);

      // Try multiple possible paths
      let role = data.role || data.user?.role || data.user_role;

      // Save tokens regardless
      localStorage.setItem('accessToken', data.access);
      localStorage.setItem('refreshToken', data.refresh);
      setCookie('accessToken', data.access);

      if (role) {
        console.log('✅ Extracted role:', role);
        localStorage.setItem('userRole', role);
        setCookie('userRole', role);

        queryClient.setQueryData(['user'], {
          id: data.id || data.user?.id,
          email: data.email || data.user?.email,
          role: role,
          full_name: data.full_name || data.user?.full_name,
        });

        router.replace(role === 'hr' ? '/hr/dashboard' : '/candidate/jobs');
      } else {
        console.warn('⚠️ No role in login response, fetching /me...');
        // Fallback: fetch /me to get role
        authAPI.me().then(meRes => {
          const userData = meRes.data;
          role = userData.role;
          if (role) {
            localStorage.setItem('userRole', role);
            setCookie('userRole', role);
            queryClient.setQueryData(['user'], userData);
            router.replace(role === 'hr' ? '/hr/dashboard' : '/candidate/jobs');
          } else {
            console.error('❌ Still no role, redirecting to login');
            router.replace('/login');
          }
        }).catch(() => {
          router.replace('/login');
        });
      }
    },
  });

  const logout = () => {
    localStorage.clear();
    deleteCookie('accessToken');
    deleteCookie('userRole');
    queryClient.clear();
    router.push('/');
  };

  return {
    user,
    status,
    login: loginMutation.mutateAsync,
    logout,
  };
}