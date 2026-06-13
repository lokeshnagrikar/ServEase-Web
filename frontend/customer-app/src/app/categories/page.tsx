'use client';

import React from 'react';
import { useCategories } from '../../features/vendor/useVendors';
import { Grid, Wrench, Zap, Check, ShieldCheck, ChevronRight, Activity } from 'lucide-react';
import Link from 'next/link';

export default function CategoriesPage() {
  const { data: categories, isLoading } = useCategories();

  const iconMap: Record<string, any> = {
    plumbing: Wrench,
    electrical: Zap,
    cleaning: Check,
    'pest control': ShieldCheck,
  };

  const priceMap: Record<string, string> = {
    plumbing: '₹199',
    electrical: '₹149',
    cleaning: '₹299',
    'pest control': '₹599',
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pt-10 pb-16">
      
      <div className="text-center max-w-2xl mx-auto mb-16">
        <h1 className="text-4xl font-bold tracking-tight font-display text-slate-900 mb-4">
          Browse Service Categories
        </h1>
        <p className="text-sm text-slate-500">
          Select a category to discover certified nearby professionals ready to help you.
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Loading service directory...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {categories?.map((cat) => {
            const Icon = iconMap[cat.name.toLowerCase()] || Grid;
            const startPrice = priceMap[cat.name.toLowerCase()] || '₹199';

            return (
              <div
                key={cat.id}
                className="p-8 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-xl hover:border-primary/20 transition-all flex flex-col gap-6"
              >
                {/* Header Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 text-primary rounded-2xl w-fit shrink-0">
                      <Icon className="h-7 w-7" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 font-display">{cat.name}</h2>
                      <span className="text-xs text-slate-500 font-medium">Starting from {startPrice}</span>
                    </div>
                  </div>

                  <Link
                    href={`/vendors?category=${cat.name}`}
                    className="p-2 border border-slate-200 text-slate-500 hover:text-primary hover:border-primary/20 rounded-xl transition-colors shrink-0"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Link>
                </div>

                {/* Subcategories list */}
                <div className="border-t border-slate-100 pt-6">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Available Services</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {cat.subcategories.map((sub, idx) => (
                      <Link
                        key={idx}
                        href={`/vendors?category=${cat.name}&subcategory=${sub}`}
                        className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:text-primary text-xs font-medium text-slate-700 transition-all flex items-center justify-between group"
                      >
                        <span>{sub}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:translate-x-0.5 group-hover:text-primary transition-all" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
