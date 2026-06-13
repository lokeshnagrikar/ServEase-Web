'use client';

import React, { useState, useEffect } from 'react';
import { MapPin, Shield, Zap, Search, CheckCircle, Clock, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface MatchStep {
  title: string;
  status: 'pending' | 'active' | 'completed';
  time?: string;
}

export default function HyperlocalTracker() {
  const [stepIndex, setStepIndex] = useState(0);

  // Cycle through live matching steps every 5.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % 3);
    }, 5500);
    return () => clearInterval(interval);
  }, []);

  const stepsList: MatchStep[][] = [
    // Step 1: Init Radar Search
    [
      { title: 'Detecting geolocation coordinate nodes', status: 'completed', time: '12.9716, 77.5946' },
      { title: 'AI matching nearby verified professionals', status: 'active' },
      { title: 'Securing escrow wallet deposit channel', status: 'pending' },
    ],
    // Step 2: Route optimization & rating audit
    [
      { title: 'Detecting geolocation coordinate nodes', status: 'completed', time: '12.9716, 77.5946' },
      { title: 'AI matching nearby verified professionals', status: 'completed', time: '1.2 km range' },
      { title: 'Optimizing ETA and traffic routing vectors', status: 'active' },
    ],
    // Step 3: Match Dispatched!
    [
      { title: 'Detecting geolocation coordinate nodes', status: 'completed', time: '12.9716, 77.5946' },
      { title: 'AI matching nearby verified professionals', status: 'completed', time: 'Rajesh K.' },
      { title: 'Securing escrow wallet deposit channel', status: 'completed', time: 'Escrow Lock' },
    ]
  ];

  const currentSteps = stepsList[stepIndex];

  return (
    <div className="w-full h-[380px] md:h-[500px] rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl relative overflow-hidden flex flex-col justify-between p-6 md:p-8 font-sans">
      
      {/* Decorative Grid Network Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:30px_30px] opacity-20 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent pointer-events-none" />

      {/* Top Row: System Status */}
      <div className="flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest font-mono">Hyperlocal Grid: Live</span>
        </div>
        <div className="px-2.5 py-1 bg-white/5 border border-white/10 rounded-full text-[9px] font-extrabold text-blue-400 tracking-wider uppercase font-mono">
          Gemini-AI Engine
        </div>
      </div>

      {/* Center Visualization: Map Grid Network */}
      <div className="relative flex-1 flex items-center justify-center min-h-0 py-4 z-10">
        
        {/* Animated Radar Radar sweeping */}
        <div className="absolute h-52 w-52 md:h-64 md:w-64 rounded-full border border-blue-500/10 flex items-center justify-center">
          <motion.div
            animate={{ scale: [1, 1.4, 1], opacity: [0.1, 0.4, 0.1] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full border border-blue-400/20"
          />
          <motion.div
            animate={{ scale: [1.2, 1.6, 1.2], opacity: [0.05, 0.2, 0.05] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="absolute inset-0 rounded-full border border-sky-400/15"
          />
          <div className="h-24 w-24 rounded-full border border-blue-500/20 bg-blue-500/5 backdrop-blur-sm" />
        </div>

        {/* Pulsing Central Hub Node */}
        <div className="absolute h-10 w-10 bg-primary/20 border border-primary text-primary rounded-full flex items-center justify-center shadow-lg shadow-primary/20">
          <MapPin className="h-5 w-5 animate-bounce" />
        </div>

        {/* Match Card 1: Rajesh K (Only shown in Step 3 / Dispatched State) */}
        <AnimatePresence mode="wait">
          {stepIndex === 2 && (
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ type: 'spring', damping: 15 }}
              className="absolute top-2 right-2 md:top-6 md:right-6 bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-xl max-w-[240px] flex gap-3 text-left"
            >
              <img
                src="https://images.unsplash.com/photo-1540569014015-19a7be504e3a?auto=format&fit=crop&q=80&w=120"
                alt="Rajesh"
                className="h-10 w-10 rounded-xl object-cover border border-slate-800 shrink-0 mt-0.5"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="text-xs font-bold text-white">Rajesh Kumar</h4>
                  <div className="flex items-center text-[10px] text-amber-400 font-bold">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400 shrink-0" />
                    <span>4.9</span>
                  </div>
                </div>
                <p className="text-[9px] text-slate-400 font-semibold mt-0.5">Professional Plumber</p>
                
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-[8px] font-extrabold text-emerald-400 uppercase tracking-wide">
                    Matched
                  </span>
                  <span className="text-[9px] text-slate-500 font-semibold flex items-center gap-0.5">
                    <Clock className="h-3 w-3" /> 4 mins away
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Searching Status Overlay */}
        <AnimatePresence mode="wait">
          {stepIndex === 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute bottom-2 left-2 md:bottom-6 md:left-6 bg-slate-950/80 backdrop-blur-md border border-slate-800/80 rounded-2xl px-4 py-3 shadow-xl max-w-[200px]"
            >
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-sky-400 animate-pulse" />
                <span className="text-xs font-bold text-white leading-none">Scanning sector...</span>
              </div>
              <p className="text-[9px] text-slate-400 font-semibold mt-1">Checking availability of 12 nearby plumber units</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Matching Overlay Card */}
        <AnimatePresence mode="wait">
          {stepIndex === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute bottom-6 right-6 bg-slate-950/80 backdrop-blur-md border border-slate-800/80 rounded-2xl px-4 py-3 shadow-xl"
            >
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-emerald-400 animate-bounce" />
                <span className="text-xs font-bold text-white">Matching Optimized</span>
              </div>
              <p className="text-[9px] text-slate-400 font-semibold mt-1">Securing lowest service fee rate quotes</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Row: State Machine Logs */}
      <div className="bg-slate-950/50 border border-slate-800/60 rounded-2xl p-4 flex flex-col gap-2 z-10 text-left">
        {currentSteps.map((step, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              {step.status === 'completed' && <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />}
              {step.status === 'active' && <Clock className="h-3.5 w-3.5 text-blue-400 animate-spin shrink-0" />}
              {step.status === 'pending' && <div className="h-3.5 w-3.5 rounded-full border-2 border-slate-800 shrink-0" />}
              <span className={`text-[11px] font-semibold ${
                step.status === 'completed' ? 'text-slate-300' : step.status === 'active' ? 'text-white font-bold' : 'text-slate-500'
              }`}>
                {step.title}
              </span>
            </div>
            {step.time && (
              <span className="text-[10px] font-bold text-slate-400 font-mono bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md">
                {step.time}
              </span>
            )}
          </div>
        ))}
      </div>

    </div>
  );
}
