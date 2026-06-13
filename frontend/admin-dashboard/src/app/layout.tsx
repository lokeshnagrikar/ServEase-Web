'use client';

import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './globals.css';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  LayoutDashboard,
  ShieldAlert,
  Users,
  Calendar,
  CreditCard,
  AlertOctagon,
  Settings,
  Bell,
  Menu,
  X
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <title>ServEase | Master Administration Console</title>
        <meta name="description" content="ServEase premium platform administration, disputes resolution, and analytics gateway." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className={`min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased`}>
        <QueryClientProvider client={queryClient}>
          <AdminLayoutShell>{children}</AdminLayoutShell>
        </QueryClientProvider>
      </body>
    </html>
  );
}

function AdminLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { name: 'Analytics', href: '/', icon: LayoutDashboard },
    { name: 'Vendors Control', href: '/vendors', icon: ShieldAlert },
    { name: 'Users & Roles', href: '/users', icon: Users },
    { name: 'Bookings Queue', href: '/bookings', icon: Calendar },
    { name: 'Payments & Escrow', href: '/payments', icon: CreditCard },
    { name: 'Disputes Board', href: '/disputes', icon: AlertOctagon },
    { name: 'Portal Settings', href: '/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 flex-col bg-[#0F172A] text-slate-400 border-r border-slate-800 shrink-0 min-h-screen sticky top-0 z-50">
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-2">
            <span className={`text-xl font-extrabold text-white tracking-wider ${THEME_CLASSES.headingOutfit}`}>
              ServEase <span className="text-secondary text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-secondary/10 border border-secondary/20">ADMIN</span>
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-6 flex flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-secondary text-white shadow-lg shadow-secondary/20 scale-[1.02]'
                    : 'hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Admin profile widget */}
        <div className="p-4 border-t border-slate-800 flex items-center gap-3 bg-slate-950/20">
          <div className="h-9 w-9 rounded-xl bg-secondary/20 flex items-center justify-center text-secondary font-bold shrink-0 border border-secondary/30">
            AD
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-white truncate">Sarah Connor</h4>
            <span className="text-[10px] text-slate-500 font-semibold uppercase leading-none">Super Administrator</span>
          </div>
        </div>
      </aside>

      {/* Main Container Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Toolbar */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/50 h-16 flex items-center justify-between px-4 sm:px-6 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h2 className={`hidden sm:block text-sm font-extrabold text-slate-800 font-display`}>
              {navItems.find((item) => item.href === pathname)?.name || 'Platform Administrator'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-slate-200/60 bg-slate-50 shadow-sm">
              <span className="h-2.5 w-2.5 rounded-full bg-success animate-pulse" />
              <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wide">
                Live Gateway Connected
              </span>
            </div>

            <button className="p-2 text-slate-500 hover:text-secondary transition-colors relative rounded-full hover:bg-slate-100">
              <Bell className="h-4.5 w-4.5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-secondary rounded-full" />
            </button>
          </div>
        </header>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <nav className="md:hidden absolute top-16 left-0 right-0 bg-white border-b border-slate-200 shadow-2xl p-4 flex flex-col gap-2 z-50">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 p-3 rounded-xl text-xs font-bold transition-all ${
                    isActive ? 'bg-secondary/10 text-secondary' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {/* Main Content viewport */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto pb-16">
          {children}
        </main>
      </div>
    </div>
  );
}
