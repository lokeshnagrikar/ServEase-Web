'use client';

import React, { useState, useEffect, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { useBookingStore } from '../../../../features/booking/bookingStore';
import { useChatMessages } from '../../../../features/chat/useChat';
import { useChatStore } from '../../../../features/chat/chatStore';
import { useChatSocket } from '../../../../features/chat/useChatSocket';
import { useAuthStore } from '../../../../features/auth/authStore';
import {
  Send,
  ArrowLeft,
  Circle,
  Activity,
  AlertCircle,
  Phone,
  Video,
  Info
} from 'lucide-react';

// Helper to decode JWT and get user ID
function getUserIdFromToken(token: string | null): string | null {
  if (!token) return null;
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload).id || null;
  } catch (e) {
    console.error('Failed to parse token payload:', e);
    return null;
  }
}

export default function VendorChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: bookingId } = use(params);
  const router = useRouter();

  // Stores
  const { bookings } = useBookingStore();
  const booking = bookings.find(b => b.id === bookingId);
  const { messages, isCustomerTyping } = useChatStore();

  const [vendorUserId, setVendorUserId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('servease_vendor_token');
      setVendorUserId(getUserIdFromToken(token));
    }
  }, []);

  const currentUserId = vendorUserId || 'v1';

  // Load message history from DB
  const { isLoading: isLoadingMessages } = useChatMessages(bookingId);

  // Connect to live Socket.IO chat gateway
  const { isConnected, sendMessage, sendTyping, sendReadReceipt } = useChatSocket(bookingId);

  const [inputContent, setInputContent] = useState('');
  const [typingState, setTypingState] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isCustomerTyping]);

  // Handle read receipts when messages load or new messages arrive
  useEffect(() => {
    if (messages.length > 0 && currentUserId && isConnected) {
      const unreadIds = messages
        .filter(m => m.senderId !== currentUserId && !m.readStatus)
        .map(m => m.id);
      
      if (unreadIds.length > 0) {
        sendReadReceipt(unreadIds);
      }
    }
  }, [messages, currentUserId, isConnected, bookingId]);

  if (!booking) {
    return (
      <div className="max-w-md mx-auto mt-20 px-4 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Conversation Expired</h2>
        <p className="text-sm text-slate-500 mb-6">This chat session could not be established or has expired.</p>
        <button
          onClick={() => router.push('/vendor/jobs')}
          className="px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors"
        >
          Back to Jobs Center
        </button>
      </div>
    );
  }

  // Handle input change & emit typing status
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputContent(e.target.value);

    if (!typingState) {
      setTypingState(true);
      sendTyping(true);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setTypingState(false);
      sendTyping(false);
    }, 2000);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = inputContent.trim();
    if (!txt) return;

    setInputContent('');
    
    // Clear typing state
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    setTypingState(false);
    sendTyping(false);

    // Send via Socket.IO connection
    sendMessage(txt);
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-10rem)]">
      
      {/* Header bar */}
      <div className="p-4 rounded-t-2xl bg-white border-t border-x border-slate-200/80 shadow-sm flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-xl transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          
          <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-sm text-primary shrink-0 border border-slate-200/50">
            C
          </div>

          <div>
            <h2 className="font-bold text-xs text-slate-900">Customer (Active Booking #{booking.bookingNumber})</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Circle className={`h-2 w-2 ${isConnected ? 'fill-emerald-500 text-emerald-500' : 'fill-amber-500 text-amber-500'} animate-pulse`} />
              <span className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider">
                {isConnected ? 'Online • Live Link' : 'Connecting...'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <a href="tel:+919876543210" className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50">
            <Phone className="h-4 w-4" />
          </a>
          <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50">
            <Video className="h-4 w-4" />
          </button>
          <button onClick={() => router.push('/vendor/jobs')} className="p-2 text-slate-400 hover:text-primary rounded-lg hover:bg-slate-50" title="View Job Details">
            <Info className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 bg-slate-50 border-x border-slate-200/80 overflow-y-auto p-6 flex flex-col gap-4">
        
        <div className="mx-auto my-2 px-3 py-1.5 rounded-full bg-slate-200/50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
          Secure encrypted conversation
        </div>

        {isLoadingMessages ? (
          <div className="text-center py-12 text-slate-500 text-sm flex items-center justify-center gap-2">
            <Activity className="animate-spin text-primary" /> Initializing chat streams...
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === currentUserId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[75%] ${isMe ? 'self-end items-end' : 'self-start items-start'}`}
              >
                <div
                  className={`p-3.5 rounded-2xl text-xs font-medium leading-relaxed ${
                    isMe
                      ? 'bg-primary text-white rounded-tr-none shadow-md shadow-primary/5'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-none shadow-sm'
                  }`}
                >
                  {msg.content}
                </div>
                <div className="flex items-center gap-1.5 mt-1 px-1 text-[9px] text-slate-400 font-semibold">
                  <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {isMe && (
                    <span className={msg.readStatus ? 'text-primary' : 'text-slate-300'}>
                      {msg.readStatus ? '✓ Read' : '✓ Sent'}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Customer Typing Dot Bubble */}
        {isCustomerTyping && (
          <div className="flex flex-col max-w-[75%] self-start items-start">
            <div className="p-3 bg-white border border-slate-200/80 rounded-2xl rounded-tl-none flex items-center gap-1">
              <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Composer Input Footer */}
      <form
        onSubmit={handleSend}
        className="p-4 bg-white border-b border-x border-slate-200/80 rounded-b-2xl flex gap-3 shrink-0"
      >
        <input
          type="text"
          placeholder="Reply to customer..."
          value={inputContent}
          onChange={handleInputChange}
          className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
        />
        <button
          type="submit"
          disabled={!inputContent.trim() || !isConnected}
          className="px-5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

    </div>
  );
}
