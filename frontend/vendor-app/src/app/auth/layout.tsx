'use client';

import React from 'react';
import Link from 'next/link';
import { THEME_CLASSES } from '@servease/shared-ui';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-900 overflow-hidden">
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-blue-600/20 rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Glassmorphic Wrapper */}
      <div className="relative w-full max-w-md z-10">
        <div className={`p-8 sm:p-10 rounded-3xl ${THEME_CLASSES.glassmorphism} bg-slate-950/80 border border-slate-800 shadow-2xl`}>
          <div className="text-center mb-8">
            <Link href="/" className="inline-block">
              <span className={`text-3xl font-black tracking-tight text-white flex items-center justify-center gap-1.5 ${THEME_CLASSES.headingOutfit}`}>
                ServEase <span className="text-primary text-xs uppercase font-bold px-2 py-0.5 rounded bg-primary/10 border border-primary/20">PRO</span>
              </span>
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
