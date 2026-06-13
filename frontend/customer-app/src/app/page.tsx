'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Sparkles,
  ShieldCheck,
  MapPin,
  Lock,
  ArrowRight,
  Star,
  Check,
  Wrench,
  Zap,
  Activity,
  ChevronDown,
  Search,
  CheckCircle2,
  Sliders,
  DollarSign,
  ArrowUpRight,
  Users,
  Compass,
  Briefcase,
  Globe
} from 'lucide-react';
import { THEME_CLASSES } from '@servease/shared-ui';
import HyperlocalTracker from '../components/HyperlocalTracker';

// Register GSAP ScrollTrigger plugin on client-side
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [escrowSplit, setEscrowSplit] = useState<number>(85);
  const [typingText, setTypingText] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<number>(0);

  // AI Typing Simulator
  useEffect(() => {
    const searchQueries = [
      'My kitchen sink is leaking and overflowing...',
      'Need an electrician to install a smart fan in bedroom',
      'Washing machine showing error code E10',
      'Need deep house cleaning before moving in',
      'Termite control service for wooden cabinets'
    ];
    let queryIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let timer: NodeJS.Timeout;

    const type = () => {
      const currentQuery = searchQueries[queryIndex];
      if (!isDeleting) {
        setTypingText(currentQuery.substring(0, charIndex + 1));
        charIndex++;
        if (charIndex === currentQuery.length) {
          isDeleting = true;
          timer = setTimeout(type, 2500); // Wait before starting delete
          return;
        }
      } else {
        setTypingText(currentQuery.substring(0, charIndex - 1));
        charIndex--;
        if (charIndex === 0) {
          isDeleting = false;
          queryIndex = (queryIndex + 1) % searchQueries.length;
        }
      }
      timer = setTimeout(type, isDeleting ? 30 : 60);
    };

    timer = setTimeout(type, 1000);
    return () => clearTimeout(timer);
  }, []);

  // GSAP ScrollTrigger Animations
  useEffect(() => {
    // Fade in sections on scroll
    const sections = gsap.utils.toArray('.gsap-fade-in');
    sections.forEach((section: any) => {
      gsap.fromTo(
        section,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    });

    // Staggered cards entry animation
    gsap.fromTo(
      '.gsap-stagger-card',
      { opacity: 0, y: 30 },
      {
        opacity: 1,
        y: 0,
        duration: 0.6,
        stagger: 0.15,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.gsap-stagger-container',
          start: 'top 75%',
        },
      }
    );
  }, []);

  const categories = [
    { name: 'Plumbing', icon: Wrench, desc: 'Leakages, pipes, tap installations', price: '₹199', rating: '4.8', jobs: '1.2k+' },
    { name: 'Electrical', icon: Zap, desc: 'Short circuits, fans, smart wiring', price: '₹149', rating: '4.9', jobs: '2k+' },
    { name: 'Appliance Repair', icon: ShieldCheck, desc: 'Washing machines, fridge, TV', price: '₹399', rating: '4.7', jobs: '850+' },
    { name: 'Cleaning', icon: CheckCircle2, desc: 'Deep house cleaning, disinfection', price: '₹299', rating: '4.9', jobs: '3k+' },
    { name: 'Pest Control', icon: ShieldCheck, desc: 'Termite, bedbug & cockroach control', price: '₹599', rating: '4.6', jobs: '400+' },
  ];

  const testimonials = [
    {
      name: 'Lokesh Nagrikar',
      role: 'Homeowner in Bandra',
      rating: 5,
      review: 'A pipe burst in my bathroom at 9 PM. Used ServEase, matched a plumber in 2 minutes, and he resolved it within an hour. Excellent escrow model!',
      avatarUrl: 'LN'
    },
    {
      name: 'Riya Sen',
      role: 'Property Manager',
      rating: 5,
      review: 'As an agency, hiring background-checked vendors is crucial. The KYC document approval queue gives me total peace of mind.',
      avatarUrl: 'RS'
    },
    {
      name: 'Suresh Kumar',
      role: 'Certified Electrician (Vendor)',
      rating: 5,
      review: 'I love being a ServEase partner. Payments are settled directly to my wallet within 24 hours of job completion. No commission disputes!',
      avatarUrl: 'SK'
    },
  ];

  const faqs = [
    {
      q: 'How does the secure escrow payment model protect me?',
      a: 'When you book a service, your payment is held securely in a platform escrow account. Funds are only split (15% platform fee, 85% vendor payout) and released to the professional after you verify and confirm that the job has been completed to your satisfaction.',
    },
    {
      q: 'What happens if a vendor cancels a scheduled service?',
      a: 'If a vendor cancels, your payment is refunded instantly to your ServEase Wallet, which you can use for another booking or withdraw back to your bank account. Vendors who cancel face penalties to maintain platform reliability.',
    },
    {
      q: 'Are all service professionals background checked?',
      a: 'Yes. Every service professional must go through a comprehensive onboarding process, including identity checks (Aadhaar, PAN), certification verification, and a review of past work. They are approved by our admin team before being matched.',
    },
    {
      q: 'How does the AI search work?',
      a: 'Instead of looking through categories, you can type your problem in plain natural language (e.g., "my bedroom wall plug has sparks"). Our system uses Google Gemini models to classify your query, determine the exact category, and match you with the nearest eligible professional.',
    },
  ];

  // Services drifting data for floating icon decoration
  const floatingIcons = [
    { icon: Wrench, x: '10%', y: '15%', delay: 0, label: 'Plumbing' },
    { icon: Zap, x: '85%', y: '25%', delay: 1, label: 'Electrical' },
    { icon: CheckCircle2, x: '8%', y: '70%', delay: 1.5, label: 'Cleaning' },
    { icon: ShieldCheck, x: '88%', y: '75%', delay: 0.5, label: 'Verified Support' },
  ];

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-600/20 overflow-x-hidden">
      
      {/* Decorative Grid Backdrop */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-60" />
      
      {/* Glowing Color Bleeds */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-400/20 blur-[120px] pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute top-[15%] right-[-10%] w-[45%] h-[45%] rounded-full bg-sky-400/20 blur-[120px] pointer-events-none animate-pulse" style={{ animationDuration: '10s' }} />

      {/* Floating Service Icons (Linear/Stripe inspired) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none max-w-7xl mx-auto">
        {floatingIcons.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={idx}
              initial={{ y: 0 }}
              animate={{ y: [0, -12, 0] }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: item.delay,
              }}
              style={{ left: item.x, top: item.y }}
              className="absolute hidden xl:flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white/80 backdrop-blur-md border border-slate-200/80 shadow-md pointer-events-auto cursor-pointer hover:border-blue-500/30 hover:shadow-lg transition-all"
            >
              <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-xs font-semibold text-slate-700">{item.label}</span>
            </motion.div>
          );
        })}
      </div>

      {/* Hero Section */}
      <section ref={heroRef} className="relative max-w-7xl mx-auto px-6 pt-16 md:pt-28 pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center z-10">
        
        {/* Left: Value Prop & Interface Interaction */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-600/10 border border-blue-600/20 text-blue-700 text-xs font-bold w-fit shadow-sm backdrop-blur-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600 animate-pulse" />
            <span>2026 Hyperlocal Services Protocol</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="flex flex-col gap-4"
          >
            <h1 className={`text-5xl md:text-7xl leading-[1.05] tracking-tight font-extrabold text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
              The Instant <br />
              <span className="bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 bg-clip-text text-transparent">
                Doorstep Expert
              </span>
            </h1>
            <p className="text-slate-600 text-lg md:text-xl leading-relaxed max-w-2xl font-normal">
              Book certified local professionals instantly. Search in plain natural language, track live routes, and pay securely through verified escrows.
            </p>
          </motion.div>

          {/* Natural AI Search Input Emulator */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="max-w-2xl w-full p-2.5 rounded-2xl bg-white/90 backdrop-blur-md border border-slate-200 shadow-xl flex items-center gap-3 relative hover:border-blue-500/20 transition-all group"
          >
            <div className="p-3 bg-blue-600 text-white rounded-xl shadow-md">
              <Search className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0 pr-4">
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-0.5 flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-blue-500" />
                Gemini AI Search Assistant
              </div>
              <div className="text-sm font-semibold text-slate-800 h-5 flex items-center truncate">
                {typingText}
                <span className="w-1.5 h-4 bg-blue-600 ml-0.5 animate-pulse" />
              </div>
            </div>
            <a
              href="/search"
              id="hero-search-btn"
              className="bg-slate-900 hover:bg-blue-600 text-white font-bold text-xs px-4 py-3 rounded-xl transition-all flex items-center gap-1.5 shadow-md shrink-0"
            >
              Search
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </motion.div>

          {/* Trust Badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="pt-2 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-slate-200/60 max-w-xl text-xs text-slate-500 font-semibold"
          >
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>100% Verified Providers</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-emerald-500" />
              <span>15/85 Escrow Model</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-500" />
              <span>Live Route GPS</span>
            </div>
          </motion.div>

        </div>

        {/* Right: 3D City Visualization */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="lg:col-span-5 relative h-[380px] md:h-[500px] w-full flex items-center justify-center"
        >
          {/* Decorative frame elements */}
          <div className="absolute inset-[-10px] border border-slate-200/50 rounded-[36px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/5 to-sky-500/5 rounded-3xl blur-md pointer-events-none" />
          <HyperlocalTracker />
        </motion.div>

      </section>

      {/* Trust Bento Grid Section (Linear inspired) */}
      <section ref={featuresRef} className="py-24 bg-white border-y border-slate-200/60 relative">
        <div className="max-w-7xl mx-auto px-6">
          
          <div className="max-w-3xl mx-auto text-center mb-20 gsap-fade-in">
            <h2 className={`text-4xl md:text-5xl tracking-tight font-extrabold text-slate-900 mb-5 ${THEME_CLASSES.headingOutfit}`}>
              Engineered for absolute trust.
            </h2>
            <p className="text-slate-600 text-lg leading-relaxed font-normal">
              No guesswork, no safety concerns, no payout disputes. ServEase redefines local marketplace infrastructure.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 gsap-stagger-container">
            
            {/* Bento Card 1: Gemini Search */}
            <div className="lg:col-span-7 bg-slate-50 border border-slate-200/80 rounded-3xl p-8 md:p-10 flex flex-col justify-between hover:border-slate-300 transition-all hover:shadow-lg gsap-stagger-card group">
              <div className="flex flex-col gap-4">
                <div className="p-3.5 bg-blue-600/10 text-blue-600 rounded-2xl w-fit">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight">AI Search & Smart Matching</h3>
                <p className="text-slate-600 text-sm md:text-base leading-relaxed max-w-lg">
                  Describe what is wrong in plain sentences. Our Google Gemini backend interprets the request, maps the service category, scans real-time GPS locations, and dispatches the nearest active professional.
                </p>
              </div>
              <div className="mt-8 p-4 rounded-2xl bg-white border border-slate-200 flex flex-col gap-2 shadow-sm font-mono text-[11px] text-slate-500">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-blue-600 font-semibold">// INPUT QUERY</span>
                  <span>19:04:12</span>
                </div>
                <div className="text-slate-800 font-semibold">"Water is dripping under the kitchen sink cabin"</div>
                <div className="flex items-center gap-1.5 text-emerald-600 pt-2 font-semibold border-t border-slate-100 mt-1">
                  <Check className="h-3 w-3" />
                  <span>Category Matched: Plumbing (Leak Repair)</span>
                </div>
              </div>
            </div>

            {/* Bento Card 2: Escrow Payment Simulation */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200/80 rounded-3xl p-8 md:p-10 flex flex-col justify-between hover:border-slate-300 transition-all hover:shadow-lg gsap-stagger-card">
              <div className="flex flex-col gap-4">
                <div className="p-3.5 bg-blue-600/10 text-blue-600 rounded-2xl w-fit">
                  <Lock className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Secure Escrow Model</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Your funds are held securely in a smart escrow account when booking. Once the vendor completes the job, verify the results to split the payout.
                </p>
              </div>
              
              {/* Escrow Interactive Simulator */}
              <div className="mt-8 p-5 bg-white border border-slate-200 rounded-2xl flex flex-col gap-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <span>Escrow Splitter</span>
                  <span className="text-blue-600">Dynamic Allocation</span>
                </div>
                <div className="flex items-center gap-3">
                  <Sliders className="h-4 w-4 text-slate-400" />
                  <input
                    type="range"
                    min="50"
                    max="95"
                    value={escrowSplit}
                    onChange={(e) => setEscrowSplit(Number(e.target.value))}
                    className="w-full accent-blue-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 text-center pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-xs text-slate-400 font-medium">Platform Fee</div>
                    <div className="text-lg font-bold text-slate-800">{100 - escrowSplit}%</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 font-medium">Vendor Payout</div>
                    <div className="text-lg font-bold text-blue-600">{escrowSplit}%</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bento Card 3: Live GPS Tracking */}
            <div className="lg:col-span-6 bg-slate-50 border border-slate-200/80 rounded-3xl p-8 md:p-10 flex flex-col justify-between hover:border-slate-300 transition-all hover:shadow-lg gsap-stagger-card">
              <div className="flex flex-col gap-4">
                <div className="p-3.5 bg-blue-600/10 text-blue-600 rounded-2xl w-fit">
                  <MapPin className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Real-Time Route Tracking</h3>
                <p className="text-slate-600 text-sm md:text-base leading-relaxed">
                  WebSockets update coordinates every 10 seconds. Watch your assigned certified professional drive directly to your address on the live tracking panel.
                </p>
              </div>
              <div className="mt-8 flex items-center justify-center p-6 bg-white border border-slate-200 rounded-2xl relative overflow-hidden shadow-sm h-32">
                <div className="absolute inset-0 bg-slate-100 opacity-60" style={{ backgroundImage: 'radial-gradient(circle, #cbd5e1 1.5px, transparent 1.5px)', backgroundSize: '16px 16px' }} />
                <div className="w-24 h-0.5 bg-blue-600 relative z-10 flex items-center justify-between">
                  <div className="w-3 h-3 rounded-full bg-blue-600 absolute left-0 translate-y-[-50%] shadow-lg" />
                  <motion.div
                    animate={{ left: ['0%', '100%', '0%'] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-5 h-5 rounded-full bg-emerald-500 absolute translate-y-[-50%] shadow-md border-2 border-white flex items-center justify-center"
                  >
                    <Compass className="h-2.5 w-2.5 text-white animate-spin" style={{ animationDuration: '4s' }} />
                  </motion.div>
                  <div className="w-3 h-3 rounded-full bg-slate-800 absolute right-0 translate-y-[-50%] shadow-lg" />
                </div>
              </div>
            </div>

            {/* Bento Card 4: Background checks */}
            <div className="lg:col-span-6 bg-slate-50 border border-slate-200/80 rounded-3xl p-8 md:p-10 flex flex-col justify-between hover:border-slate-300 transition-all hover:shadow-lg gsap-stagger-card">
              <div className="flex flex-col gap-4">
                <div className="p-3.5 bg-blue-600/10 text-blue-600 rounded-2xl w-fit">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight">KYC Audited Professionals</h3>
                <p className="text-slate-600 text-sm md:text-base leading-relaxed">
                  Only qualified service providers are registered. Aadhaar identity checks, professional certifications, and clean reviews are required before any professional is matched.
                </p>
              </div>
              <div className="mt-8 grid grid-cols-3 gap-3">
                {['ID Verified', 'Govt Regd', '5★ Rated'].map((badge, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 px-3 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-sm text-xs font-bold text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>{badge}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* Service Categories Section */}
      <section id="services" className="py-24 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-6">
          
          <div className="max-w-3xl mx-auto text-center mb-16 gsap-fade-in">
            <h2 className={`text-4xl md:text-5xl tracking-tight font-extrabold text-slate-900 mb-4 ${THEME_CLASSES.headingOutfit}`}>
              Popular Service Categories
            </h2>
            <p className="text-slate-600 text-lg">
              High-quality help, starting from minimal transparent fees.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {categories.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <motion.div
                  key={idx}
                  whileHover={{ y: -8 }}
                  className="p-6 rounded-3xl border border-slate-200/80 bg-white hover:shadow-xl hover:border-blue-600/20 transition-all flex flex-col justify-between h-[280px]"
                >
                  <div>
                    <div className="p-3 bg-blue-600/10 text-blue-600 rounded-2xl w-fit mb-5">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-extrabold text-lg text-slate-900 mb-1.5">{cat.name}</h3>
                    <p className="text-slate-500 text-xs leading-relaxed">{cat.desc}</p>
                  </div>
                  
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase tracking-wider mb-0.5">Rate</span>
                      <span className="text-blue-600 text-sm">{cat.price}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block text-[9px] uppercase tracking-wider mb-0.5">Rating</span>
                      <span className="text-slate-700 flex items-center gap-1 justify-end">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400 shrink-0" />
                        {cat.rating}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-24 bg-white border-y border-slate-200/60">
        <div className="max-w-7xl mx-auto px-6">
          
          <div className="max-w-3xl mx-auto text-center mb-20 gsap-fade-in">
            <h2 className={`text-4xl md:text-5xl tracking-tight font-extrabold text-slate-900 mb-4 ${THEME_CLASSES.headingOutfit}`}>
              Trusted by Thousands
            </h2>
            <p className="text-slate-600 text-lg">
              Here is why homeowners and professionals prefer our platform ecosystem.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {testimonials.map((t, idx) => (
              <div key={idx} className="p-8 rounded-3xl border border-slate-200 bg-slate-50 flex flex-col justify-between h-[300px] hover:border-slate-300 transition-colors shadow-sm">
                <div>
                  <div className="flex items-center gap-1 text-amber-500 mb-6">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4.5 w-4.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-slate-700 text-sm md:text-base leading-relaxed italic">
                    "{t.review}"
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-6 border-t border-slate-200/50">
                  <div className="h-10 w-10 rounded-full bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shadow-md">
                    {t.avatarUrl}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 leading-none mb-1">{t.name}</h4>
                    <span className="text-slate-400 text-xs font-semibold">{t.role}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Accordion FAQ Section */}
      <section id="faq" className="py-24 bg-slate-50/50">
        <div className="max-w-4xl mx-auto px-6">
          
          <div className="text-center mb-16 gsap-fade-in">
            <h2 className={`text-4xl md:text-5xl tracking-tight font-extrabold text-slate-900 mb-4 ${THEME_CLASSES.headingOutfit}`}>
              Frequently Asked Questions
            </h2>
          </div>

          <div className="flex flex-col gap-4">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div key={idx} className="border border-slate-200 bg-white rounded-2xl overflow-hidden transition-all shadow-sm">
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className="w-full p-6 text-left font-bold text-slate-800 flex items-center justify-between hover:bg-slate-50 transition-colors"
                  >
                    <span className="text-sm md:text-base pr-4">{faq.q}</span>
                    <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="overflow-hidden bg-slate-50/30"
                      >
                        <div className="p-6 border-t border-slate-100 text-xs md:text-sm text-slate-600 leading-relaxed">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* Call To Action Banner */}
      <section className="py-20 bg-slate-50/50 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="relative rounded-[32px] bg-gradient-to-br from-slate-900 to-slate-950 p-10 md:p-16 text-center overflow-hidden border border-slate-800 shadow-2xl z-10 flex flex-col items-center gap-6">
            
            {/* Ambient background effect */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />
            
            <Sparkles className="h-8 w-8 text-blue-400 animate-pulse" />
            <h2 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
              Ready to find your doorstep expert?
            </h2>
            <p className="text-slate-400 text-sm md:text-base max-w-xl leading-relaxed">
              Book background-checked professionals instantly, track routes in real-time, and release funds only after verify validation.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
              <a
                href="/search"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-4 rounded-2xl transition-all shadow-lg flex items-center gap-2 group w-full sm:w-auto justify-center"
              >
                Book a Service
                <ArrowRight className="h-4.5 w-4.5 group-hover:translate-x-1 transition-transform" />
              </a>
              <a
                href="/auth/register"
                className="bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-4 rounded-2xl transition-all border border-white/10 shadow-sm w-full sm:w-auto justify-center flex"
              >
                Become a Professional
              </a>
            </div>

          </div>
        </div>
      </section>

      {/* Footer Section */}
      <footer className="bg-slate-900 text-slate-400 py-16 border-t border-slate-800 z-10 relative">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 mb-12">
          
          <div className="md:col-span-4 flex flex-col gap-5">
            <span className={`text-2xl text-white font-extrabold ${THEME_CLASSES.headingOutfit}`}>ServEase</span>
            <p className="text-xs leading-relaxed max-w-xs text-slate-400">
              ServEase is an AI-powered local services marketplace connecting customers with verified local professionals. Registered in 2026.
            </p>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">Quick Links</h4>
            <ul className="flex flex-col gap-2.5 text-xs">
              <li><a href="#services" className="hover:text-white transition-colors">Services</a></li>
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">Support</h4>
            <ul className="flex flex-col gap-2.5 text-xs">
              <li><a href="/faq" className="hover:text-white transition-colors">FAQ Support</a></li>
              <li><a href="/contact" className="hover:text-white transition-colors">Contact Support</a></li>
              <li><a href="/terms" className="hover:text-white transition-colors">Terms of Service</a></li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">App Store Downloads</h4>
            <p className="text-xs mb-4 text-slate-400">Get our mobile apps on iOS and Android.</p>
            <div className="flex flex-wrap items-center gap-3">
              <div className="px-4 py-2.5 bg-slate-850 hover:bg-slate-800 rounded-xl border border-slate-800 text-white font-bold text-xs cursor-pointer transition-colors shadow-sm flex items-center gap-2">
                <Globe className="h-4 w-4 text-slate-400" />
                <span>Google Play</span>
              </div>
              <div className="px-4 py-2.5 bg-slate-850 hover:bg-slate-800 rounded-xl border border-slate-800 text-white font-bold text-xs cursor-pointer transition-colors shadow-sm flex items-center gap-2">
                <Globe className="h-4 w-4 text-slate-400" />
                <span>App Store</span>
              </div>
            </div>
          </div>

        </div>
        <div className="max-w-7xl mx-auto px-6 pt-8 border-t border-slate-800 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} ServEase Marketplace Inc. All rights reserved. Registered under hyperlocal services protocol code 2026.
        </div>
      </footer>

    </div>
  );
}
