'use client';

import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './globals.css';
import { useAuthStore } from '../features/auth/authStore';
import { useVendorStore } from '../features/vendor/vendorStore';
import { useBookingStore } from '../features/booking/bookingStore';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  LayoutDashboard,
  Briefcase,
  Calendar,
  Clock,
  CircleDollarSign,
  Star,
  User,
  ShieldAlert,
  Bell,
  CheckCircle2,
  X,
  Menu,
  Settings,
  Radio
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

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
        <title>ServEase | Verified Partner Dashboard</title>
        <meta name="description" content="ServEase verified professional partner services management console." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased">
        <QueryClientProvider client={queryClient}>
          <VendorLayoutShell>{children}</VendorLayoutShell>
        </QueryClientProvider>
      </body>
    </html>
  );
}

function VendorLayoutShell({ children }: { children: React.ReactNode }) {
  const initializeAuth = useAuthStore(state => state.initializeAuth);
  const initializeVendorSettings = useVendorStore(state => state.initializeVendorSettings);
  const initializeBookings = useBookingStore(state => state.initializeBookings);
  const vendor = useAuthStore(state => state.vendor);

  const { isOnline, toggleOnlineStatus, notifications, markNotificationsRead } = useVendorStore();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      await initializeAuth();
      const token = typeof window !== 'undefined' ? localStorage.getItem('servease_vendor_token') : null;
      if (!token && !pathname.startsWith('/auth')) {
        router.push('/auth/login');
      }
    };
    checkAuth();
    initializeVendorSettings();
    initializeBookings();
  }, [pathname]);

  if (pathname.startsWith('/auth')) {
    return <main className="min-h-screen bg-slate-900">{children}</main>;
  }

  const navItems = [
    { name: 'Dashboard', href: '/vendor/dashboard', icon: LayoutDashboard },
    { name: 'Incoming Bids', href: '/vendor/jobs/incoming', icon: Radio },
    { name: 'Jobs Center', href: '/vendor/jobs', icon: Briefcase },
    { name: 'Calendar', href: '/vendor/calendar', icon: Calendar },
    { name: 'Availability', href: '/vendor/availability', icon: Clock },
    { name: 'Earnings Ledger', href: '/vendor/earnings', icon: CircleDollarSign },
    { name: 'Reviews Panel', href: '/vendor/reviews', icon: Star },
    { name: 'Service Profile', href: '/vendor/profile', icon: User },
    { name: 'Verification', href: '/vendor/verification', icon: ShieldAlert },
    { name: 'Settings', href: '/vendor/settings', icon: Settings },
  ];

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden md:flex md:w-64 flex-col bg-[#0F172A] text-slate-400 border-r border-slate-800 shrink-0 min-h-screen sticky top-0">
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
          <Link href="/vendor/dashboard" className="flex items-center gap-2">
            <span className={`text-xl font-extrabold text-white tracking-wider ${THEME_CLASSES.headingOutfit}`}>ServEase <span className="text-primary text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-primary/10 border border-primary/20">PRO</span></span>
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
                    ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-[1.02]'
                    : 'hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Mini profile widget */}
        {vendor && (
          <div className="p-4 border-t border-slate-800 flex items-center gap-3 bg-slate-950/20">
            <img
              src={vendor.profileImage}
              alt={vendor.businessName}
              className="h-9 w-9 rounded-xl object-cover border border-slate-800 shrink-0"
            />
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-white truncate">{vendor.businessName}</h4>
              <span className="text-[10px] text-slate-500 font-semibold uppercase leading-none">Level {vendor.verificationLevel} Verified</span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Container Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Header toolbar */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/50 h-16 flex items-center justify-between px-4 sm:px-6 shadow-sm">
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            
            <h2 className={`hidden sm:block text-sm font-extrabold text-slate-800 font-display`}>
              {navItems.find(item => item.href === pathname)?.name || 'Partner console'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            
            {/* Status Switch Widget */}
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-slate-200/60 bg-slate-50 shadow-sm">
              <span className={`h-2.5 w-2.5 rounded-full ${isOnline ? 'bg-success animate-pulse' : 'bg-slate-400'}`} />
              <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wide">
                {isOnline ? 'Active Online' : 'Offline Mode'}
              </span>
              <button
                onClick={toggleOnlineStatus}
                type="button"
                className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                  isOnline ? 'bg-primary' : 'bg-slate-300'
                }`}
              >
                <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  isOnline ? 'translate-x-4' : 'translate-x-0'
                }`} />
              </button>
            </div>

            {/* Notifications Alert Dropdown */}
            <div className="relative">
              <button
                onClick={() => { setShowNotifications(!showNotifications); markNotificationsRead(); }}
                className="p-2 text-slate-500 hover:text-primary transition-colors relative rounded-full hover:bg-slate-100"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-primary rounded-full" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 bg-white border border-slate-200 shadow-2xl rounded-2xl p-4 flex flex-col gap-3 z-50">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-800">Alerts & Messages</span>
                    <button onClick={() => setShowNotifications(false)} className="text-[10px] text-slate-400 font-semibold hover:text-slate-600">Close</button>
                  </div>
                  <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-2 border-b border-slate-50 last:border-0 text-xs">
                        <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 bg-primary rounded-full shrink-0" /> {n.title}
                        </h4>
                        <p className="text-[10px] text-slate-500 mt-1 leading-normal pl-3">{n.desc}</p>
                        <span className="text-[8px] text-slate-400 font-medium block mt-1 pl-3">{n.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Mobile menu navigation dropdown */}
        {mobileMenuOpen && (
          <nav className="md:hidden absolute top-16 left-0 right-0 bg-white border-b border-slate-200 shadow-2xl p-4 flex flex-col gap-2 z-30">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 p-3 rounded-xl text-xs font-bold transition-all ${
                    isActive ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 text-slate-600'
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
