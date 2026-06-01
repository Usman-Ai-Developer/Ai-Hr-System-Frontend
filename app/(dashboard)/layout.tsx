// app/(dashboard)/layout.tsx
'use client';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  LogOut,
  Briefcase,
  FileText,
  LayoutDashboard,
  User,
  Plus,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api').replace('/api', '');

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { isLoading } = useRequireAuth();
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [manageJobsOpen, setManageJobsOpen] = useState(false);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#EFFFFF] via-white to-white">
        <div className="text-lg text-[#707070]">Loading dashboard...</div>
      </div>
    );
  }

  const isHR = user.role === 'hr';
  const profileUrl = isHR ? '/hr/profile' : '/candidate/profile';
  const initials = user.full_name
    ? user.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase()
    : 'U';

  // Navigation links
  const hrLinks = [
    { href: '/hr/applicants', label: 'Applicants', icon: FileText },
  ];
  const candidateLinks = [
    { href: '/candidate/jobs', label: 'Browse Jobs', icon: Briefcase },
    { href: '/candidate/applications', label: 'My Applications', icon: FileText },
  ];
  const navLinks = isHR ? hrLinks : candidateLinks;

  // Sidebar content
  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00CFC8] to-[#00CFC8]/80 flex items-center justify-center shadow-lg flex-shrink-0">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        {!isCollapsed && <span className="font-bold text-xl whitespace-nowrap">AI HR System</span>}
      </div>

      {/* Nav links */}
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        {/* Dashboard (HR only) */}
        {isHR && (
          <Link
            href="/hr/dashboard"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
              pathname === '/hr/dashboard'
                ? 'bg-[#00CFC8]/20 text-[#00CFC8] shadow-md'
                : 'hover:bg-white/10 text-white/80 hover:text-white'
            } ${isCollapsed ? 'justify-center' : ''}`}
            title={isCollapsed ? 'Dashboard' : ''}
          >
            <LayoutDashboard
              className={`w-5 h-5 ${
                pathname === '/hr/dashboard' ? 'text-[#00CFC8]' : 'text-white/70 group-hover:text-white'
              } transition-colors`}
            />
            {!isCollapsed && <span className="text-sm font-medium">Dashboard</span>}
            {pathname === '/hr/dashboard' && !isCollapsed && (
              <div className="ml-auto w-1 h-6 rounded-full bg-[#00CFC8]" />
            )}
          </Link>
        )}

        {/* Manage Jobs (HR only) */}
        {isHR && (
          <div>
            <button
              onClick={() => setManageJobsOpen(!manageJobsOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                pathname.startsWith('/hr/jobs')
                  ? 'bg-[#00CFC8]/20 text-[#00CFC8] shadow-md'
                  : 'hover:bg-white/10 text-white/80 hover:text-white'
              } ${isCollapsed ? 'justify-center' : ''}`}
              title={isCollapsed ? 'Manage Jobs' : ''}
            >
              <Briefcase
                className={`w-5 h-5 ${
                  pathname.startsWith('/hr/jobs') ? 'text-[#00CFC8]' : 'text-white/70 group-hover:text-white'
                } transition-colors`}
              />
              {!isCollapsed && (
                <>
                  <span className="text-sm font-medium flex-1 text-left">Manage Jobs</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${manageJobsOpen ? 'rotate-180' : ''}`}
                  />
                </>
              )}
            </button>
            {manageJobsOpen && !isCollapsed && (
              <div className="ml-3 space-y-1 mt-1">
                <Link
                  href="/hr/jobs"
                  className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm ${
                    pathname === '/hr/jobs'
                      ? 'bg-[#00CFC8]/10 text-[#00CFC8]'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                  onClick={() => setMobileOpen(false)}
                >
                  <Briefcase className="w-4 h-4" />
                  View All Jobs
                </Link>
                <Link
                  href="/hr/jobs/new"
                  className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm ${
                    pathname === '/hr/jobs/new'
                      ? 'bg-[#00CFC8]/10 text-[#00CFC8]'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                  onClick={() => setMobileOpen(false)}
                >
                  <Plus className="w-4 h-4" />
                  Post New Job
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Remaining links */}
        {navLinks.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                active ? 'bg-[#00CFC8]/20 text-[#00CFC8] shadow-md' : 'hover:bg-white/10 text-white/80 hover:text-white'
              } ${isCollapsed ? 'justify-center' : ''}`}
              title={isCollapsed ? link.label : ''}
              onClick={() => setMobileOpen(false)}
            >
              <link.icon
                className={`w-5 h-5 ${active ? 'text-[#00CFC8]' : 'text-white/70 group-hover:text-white'} transition-colors`}
              />
              {!isCollapsed && <span className="text-sm font-medium">{link.label}</span>}
              {active && !isCollapsed && <div className="ml-auto w-1 h-6 rounded-full bg-[#00CFC8]" />}
            </Link>
          );
        })}
      </nav>

      {/* User profile & logout */}
      <div className="p-4 border-t border-white/10 mt-auto">
        <Link
          href={profileUrl}
          className={`flex items-center gap-3 p-2 rounded-xl hover:bg-white/10 transition-colors ${isCollapsed ? 'justify-center' : ''}`}
        >
          <Avatar className="w-10 h-10 border-2 border-[#00CFC8] flex-shrink-0">
            <AvatarImage src={user?.avatar ? `${API_BASE}${user.avatar}` : undefined} />
            <AvatarFallback className="bg-[#00CFC8]/20 text-[#00CFC8] text-sm font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user.full_name}</p>
              <p className="text-xs text-white/60 truncate">{user.email}</p>
            </div>
          )}
        </Link>
        <button
          onClick={logout}
          className={`w-full flex items-center gap-3 px-4 py-3 mt-2 rounded-xl hover:bg-red-500/20 transition-colors text-white/80 hover:text-red-300 ${isCollapsed ? 'justify-center' : ''}`}
        >
          <LogOut className="w-5 h-5" />
          {!isCollapsed && <span className="text-sm font-medium">Logout</span>}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F9F9FF] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col bg-gradient-to-b from-[#1A1F71] to-[#131755] text-white transition-all duration-300 ease-in-out shadow-2xl relative ${
          isCollapsed ? 'w-24' : 'w-64'
        }`}
      >
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-20 bg-[#00CFC8] rounded-full p-1 shadow-lg hover:scale-110 transition-transform z-10"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4 text-white" /> : <ChevronLeft className="w-4 h-4 text-white" />}
        </button>
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <div className="md:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-[#1A1F71] text-white shadow-lg"
        >
          <Menu className="w-6 h-6" />
        </button>
        {mobileOpen && <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setMobileOpen(false)} />}
        <div
          className={`fixed top-0 left-0 h-full w-72 bg-gradient-to-b from-[#1A1F71] to-[#131755] text-white z-50 transform transition-transform duration-300 ease-in-out shadow-2xl ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00CFC8] to-[#00CFC8]/80 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold">AI HR System</span>
            </div>
            <button onClick={() => setMobileOpen(false)} className="p-1 hover:bg-white/10 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
            {/* Same navigation as desktop – repeat the same links here */}
            {isHR && (
              <Link
                href="/hr/dashboard"
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  pathname === '/hr/dashboard' ? 'bg-[#00CFC8]/20 text-[#00CFC8]' : 'hover:bg-white/10 text-white/80'
                }`}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard className="w-5 h-5" />
                <span className="text-sm font-medium">Dashboard</span>
              </Link>
            )}
            {isHR && (
              <div>
                <button
                  onClick={() => setManageJobsOpen(!manageJobsOpen)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                    pathname.startsWith('/hr/jobs') ? 'bg-[#00CFC8]/20 text-[#00CFC8]' : 'hover:bg-white/10 text-white/80'
                  }`}
                >
                  <Briefcase className="w-5 h-5" />
                  <span className="text-sm font-medium flex-1 text-left">Manage Jobs</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${manageJobsOpen ? 'rotate-180' : ''}`} />
                </button>
                {manageJobsOpen && (
                  <div className="ml-3 space-y-1 mt-1">
                    <Link href="/hr/jobs" className="flex items-center gap-3 px-4 py-2 rounded-xl text-sm text-white/70 hover:bg-white/10" onClick={() => setMobileOpen(false)}>
                      View All Jobs
                    </Link>
                    <Link href="/hr/jobs/new" className="flex items-center gap-3 px-4 py-2 rounded-xl text-sm text-white/70 hover:bg-white/10" onClick={() => setMobileOpen(false)}>
                      Post New Job
                    </Link>
                  </div>
                )}
              </div>
            )}
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  pathname === link.href ? 'bg-[#00CFC8]/20 text-[#00CFC8]' : 'hover:bg-white/10 text-white/80'
                }`}
                onClick={() => setMobileOpen(false)}
              >
                <link.icon className="w-5 h-5" />
                <span className="text-sm font-medium">{link.label}</span>
              </Link>
            ))}
          </nav>
          <div className="p-4 border-t border-white/10 mt-auto">
            <Link href={profileUrl} className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/10">
              <Avatar className="w-10 h-10 border-2 border-[#00CFC8]">
                <AvatarImage src={user?.avatar ? `${API_BASE}${user.avatar}` : undefined} />
                <AvatarFallback className="bg-[#00CFC8]/20 text-[#00CFC8] text-sm font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-sm font-semibold">{user.full_name}</p>
                <p className="text-xs text-white/60">{user.email}</p>
              </div>
            </Link>
            <button onClick={logout} className="w-full flex items-center gap-3 px-4 py-3 mt-2 rounded-xl hover:bg-red-500/20 text-white/80 hover:text-red-300">
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <DashboardContent>{children}</DashboardContent>
    </QueryClientProvider>
  );
}