'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Calendar,
  CreditCard,
  MessageSquare,
  Sparkles,
  Info,
  Trash2,
  CheckCheck,
  Activity,
  ArrowLeft,
  Settings
} from 'lucide-react';
import { THEME_CLASSES } from '@servease/shared-ui';

interface MockNotification {
  id: string;
  type: 'BOOKING' | 'PAYMENT' | 'CHAT' | 'SYSTEM';
  title: string;
  message: string;
  time: string;
  isRead: boolean;
  link: string;
}

const INITIAL_NOTIFICATIONS: MockNotification[] = [
  {
    id: 'n1',
    type: 'BOOKING',
    title: 'Vendor Assigned',
    message: 'Suresh Kumar (Electrician) has accepted your booking #SE-928 and is preparing tools.',
    time: '2 mins ago',
    isRead: false,
    link: '/tracking/b1'
  },
  {
    id: 'n2',
    type: 'CHAT',
    title: 'New Message',
    message: 'Suresh Kumar: "I have started from the store, will reach your gate in 10 mins."',
    time: '5 mins ago',
    isRead: false,
    link: '/chat/b1'
  },
  {
    id: 'n3',
    type: 'PAYMENT',
    title: 'Escrow Lock Confirmed',
    message: 'Upfront payment of ₹149 for booking #SE-928 is safely held in ServEase Escrow.',
    time: '15 mins ago',
    isRead: true,
    link: '/checkout'
  },
  {
    id: 'n4',
    type: 'BOOKING',
    title: 'Service Completed',
    message: 'Your deep cleaning service for booking #SE-712 is complete. Please verify and release funds.',
    time: '2 hours ago',
    isRead: true,
    link: '/tracking/b2'
  },
  {
    id: 'n5',
    type: 'SYSTEM',
    title: 'Account Verified',
    message: 'Aadhaar document audits complete. Welcome to the ServEase hyperlocal trust network.',
    time: '1 day ago',
    isRead: true,
    link: '/profile'
  }
];

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<MockNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ALL' | 'BOOKING' | 'PAYMENT' | 'SYSTEM'>('ALL');

  // Load and simulate server latency
  useEffect(() => {
    const saved = localStorage.getItem('servease_notifications');
    if (saved) {
      setNotifications(JSON.parse(saved));
    } else {
      setNotifications(INITIAL_NOTIFICATIONS);
      localStorage.setItem('servease_notifications', JSON.stringify(INITIAL_NOTIFICATIONS));
    }
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const saveToLocal = (updated: MockNotification[]) => {
    setNotifications(updated);
    localStorage.setItem('servease_notifications', JSON.stringify(updated));
  };

  const handleMarkAllRead = () => {
    const updated = notifications.map(n => ({ ...n, isRead: true }));
    saveToLocal(updated);
  };

  const handleMarkSingleRead = (id: string) => {
    const updated = notifications.map(n => n.id === id ? { ...n, isRead: true } : n);
    saveToLocal(updated);
  };

  const handleDeleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = notifications.filter(n => n.id !== id);
    saveToLocal(updated);
  };

  const handleClearAll = () => {
    saveToLocal([]);
  };

  const filtered = notifications.filter(n => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'BOOKING') return n.type === 'BOOKING' || n.type === 'CHAT';
    return n.type === activeTab;
  });

  const getIcon = (type: string) => {
    switch (type) {
      case 'BOOKING':
        return <Calendar className="h-4 w-4 text-blue-600" />;
      case 'PAYMENT':
        return <CreditCard className="h-4 w-4 text-emerald-600" />;
      case 'CHAT':
        return <MessageSquare className="h-4 w-4 text-sky-600" />;
      default:
        return <Info className="h-4 w-4 text-slate-600" />;
    }
  };

  const getIconBg = (type: string) => {
    switch (type) {
      case 'BOOKING':
        return 'bg-blue-50 border-blue-200/50';
      case 'PAYMENT':
        return 'bg-emerald-50 border-emerald-200/50';
      case 'CHAT':
        return 'bg-sky-50 border-sky-200/50';
      default:
        return 'bg-slate-50 border-slate-200/50';
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-10 pb-16 font-sans">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <div>
            <h1 className={`text-3xl font-bold tracking-tight text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
              Alert Alerts Center
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-1">Check real-time system warnings, booking milestones, and chat replies.</p>
          </div>
        </div>

        {/* Global actions */}
        {notifications.length > 0 && !isLoading && (
          <div className="flex gap-2.5">
            <button
              onClick={handleMarkAllRead}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition-colors flex items-center gap-1.5 shadow-sm bg-white"
            >
              <CheckCheck className="h-4 w-4 text-slate-500" />
              Mark all read
            </button>
            <button
              onClick={handleClearAll}
              className="px-3.5 py-2 border border-rose-200 hover:bg-rose-50 rounded-xl text-xs font-bold text-rose-600 transition-colors flex items-center gap-1.5 shadow-sm bg-white"
            >
              <Trash2 className="h-4 w-4" />
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Tabs list */}
      <div className="flex border-b border-slate-200 mb-6 text-xs font-bold text-slate-400 gap-6">
        {[
          { key: 'ALL', label: 'All Alerts' },
          { key: 'BOOKING', label: 'Appointments & Chat' },
          { key: 'PAYMENT', label: 'Payments' },
          { key: 'SYSTEM', label: 'System Updates' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`pb-3 border-b-2 transition-all ${
              activeTab === tab.key 
                ? 'border-primary text-primary font-black scale-105' 
                : 'border-transparent hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main viewport */}
      {isLoading ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="p-5 bg-white border border-slate-200/60 rounded-2xl flex gap-4 animate-pulse">
              <div className="h-10 w-10 bg-slate-200 rounded-xl shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-4 w-1/4 bg-slate-200 rounded" />
                <div className="h-3.5 w-3/4 bg-slate-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-white border border-slate-200/80 rounded-3xl p-8 max-w-md mx-auto shadow-sm flex flex-col items-center gap-4">
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-full text-slate-300">
            <Bell className="h-10 w-10" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">No alerts found</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-normal max-w-xs mx-auto">
              There are no notifications matching your active filter. We will notify you when things change.
            </p>
          </div>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors mt-2"
          >
            Return to Home
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {filtered.map(item => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -30 }}
                onClick={() => {
                  handleMarkSingleRead(item.id);
                  router.push(item.link);
                }}
                className={`p-5 rounded-2xl border transition-all cursor-pointer flex gap-4 relative hover:shadow-md ${
                  item.isRead 
                    ? 'bg-white border-slate-200/80 text-slate-600' 
                    : 'bg-primary/[0.01] border-primary/20 text-slate-800 shadow-sm shadow-primary/[0.02]'
                }`}
              >
                {/* Unread dot indicator */}
                {!item.isRead && (
                  <span className="absolute top-5 right-5 h-2 w-2 bg-primary rounded-full" />
                )}

                {/* Icon category */}
                <div className={`p-2.5 rounded-xl h-fit border shrink-0 ${getIconBg(item.type)}`}>
                  {getIcon(item.type)}
                </div>

                {/* Text details */}
                <div className="flex-1 min-w-0 pr-6">
                  <h4 className={`text-xs font-bold flex items-center gap-2 ${item.isRead ? 'text-slate-800 font-semibold' : 'text-slate-950 font-extrabold'}`}>
                    {item.title}
                    <span className="text-[10px] text-slate-400 font-medium font-sans">&bull; {item.time}</span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.message}</p>
                </div>

                {/* Delete button */}
                <button
                  onClick={(e) => handleDeleteNotification(item.id, e)}
                  className="p-2 text-slate-300 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition-colors self-center shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

    </div>
  );
}
