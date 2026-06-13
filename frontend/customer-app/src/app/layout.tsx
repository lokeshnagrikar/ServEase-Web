'use client';

import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './globals.css';
import { useAuthStore } from '../features/auth/authStore';
import { useCustomerStore } from '../features/customer/customerStore';
import { useBookingStore } from '../features/booking/bookingStore';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  Home,
  Search,
  Grid,
  Calendar,
  Wallet,
  User,
  Bell,
  MapPin,
  Menu,
  X
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

// Create a new QueryClient instance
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
  const initializeAuth = useAuthStore(state => state.initialize);
  const user = useAuthStore(state => state.user);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const initializeCustomer = useCustomerStore(state => state.initializeCustomer);
  const initializeBookings = useBookingStore(state => state.initializeBookings);
  const selectedAddress = useCustomerStore(state => state.selectedAddress);
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Initialize all client stores on mount
  useEffect(() => {
    initializeAuth();
    initializeCustomer();
    initializeBookings();
  }, []);

  // Check auth for protected routes
  useEffect(() => {
    const protectedRoutes = ['/profile', '/bookings', '/wallet', '/notifications'];
    const isProtected = protectedRoutes.some(route => pathname.startsWith(route));
    if (isProtected) {
      const token = typeof window !== 'undefined' ? localStorage.getItem('servease_access_token') : null;
      if (!token) {
        router.push('/auth/login');
      }
    }
  }, [pathname]);

  const navItems = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'AI Search', href: '/search', icon: Search },
    { name: 'Categories', href: '/categories', icon: Grid },
    { name: 'Bookings', href: '/bookings', icon: Calendar },
    { name: 'Wallet', href: '/wallet', icon: Wallet },
    { name: 'Profile', href: '/profile', icon: User },
  ];

  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <title>ServEase | Premium Hyperlocal Marketplace</title>
        <meta name="description" content="AI-Powered hyperlocal service provider directory and booking marketplace." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className={`min-h-screen bg-[#F8FAFC] text-slate-900 ${THEME_CLASSES.bodyInter}`}>
        <QueryClientProvider client={queryClient}>
          {/* Header Navigation Shell */}
          {!pathname.startsWith('/auth') && (
            <header className="sticky top-0 z-50 backdrop-blur-md bg-white/70 border-b border-slate-200/40">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                
                {/* Brand Logo */}
                <Link href="/" className="flex items-center gap-2">
                  <span className={`text-2xl text-primary font-bold ${THEME_CLASSES.headingOutfit}`}>ServEase</span>
                </Link>

              {/* Geo Location Picker */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/80 border border-slate-200/40 text-xs text-slate-600 max-w-xs truncate cursor-pointer hover:bg-slate-200/50 transition-colors">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="truncate font-medium">{selectedAddress ? selectedAddress.addressLine1 : 'Select Location'}</span>
              </div>

              {/* Desktop Nav Items */}
              <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors ${
                        isActive ? 'text-primary font-semibold' : 'hover:text-primary'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* Notification + Menu Button */}
              <div className="flex items-center gap-3">
                <Link href="/notifications" className="p-2 text-slate-500 hover:text-primary transition-colors relative rounded-full hover:bg-slate-100 flex items-center justify-center">
                  <Bell className="h-4 w-4" />
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-primary rounded-full" />
                </Link>

                {isAuthenticated && user ? (
                  <div className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-200">
                    <div className="flex flex-col text-right">
                      <span className="text-xs font-bold text-slate-800 leading-tight">{user.name}</span>
                      <span className="text-[9px] font-extrabold text-primary uppercase tracking-wider leading-none mt-0.5">Customer</span>
                    </div>
                    <Link href="/profile" className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold font-display border border-primary/20 hover:bg-primary/20 transition-all cursor-pointer">
                      {user.name.charAt(0).toUpperCase()}
                    </Link>
                  </div>
                ) : (
                  <Link href="/auth/login" className="hidden md:inline-flex items-center justify-center px-4 py-2 border border-slate-250 text-xs font-bold text-slate-600 rounded-full hover:bg-slate-50 transition-colors">
                    Sign In
                  </Link>
                )}

                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* Mobile Navigation Dropdown Menu */}
            {mobileMenuOpen && (
              <div className="md:hidden absolute top-16 left-0 right-0 bg-white border-b border-slate-200 shadow-lg p-4 flex flex-col gap-3">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 p-2.5 rounded-xl text-sm font-medium transition-colors ${
                        isActive ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </header>
          )}

          {/* Main App Container */}
          <main className={pathname.startsWith('/auth') ? 'min-h-screen' : 'min-h-[calc(100vh-4rem)] pb-12'}>
            {children}
          </main>
        </QueryClientProvider>
      </body>
    </html>
  );
}
