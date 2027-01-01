import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import type { ChatMessage, Conversation, UserProfile } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface MessagingContextType {
  conversations: Conversation[];
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  messages: ChatMessage[];
  unreadTotal: number;
  onlineUserIds: Set<string>;
  anyAdminOnline: boolean;
  loading: boolean;
  sending: boolean;
  ensureStudentConversation: () => Promise<Conversation | null>;
  sendMessage: (conversationId: string, body: string) => Promise<{ success: boolean; message?: string }>;
  markConversationRead: (conversationId: string) => Promise<void>;
  updateConversationStatus: (conversationId: string, status: 'open' | 'resolved') => Promise<void>;
  refreshConversations: () => Promise<void>;
}

const MessagingContext = createContext<MessagingContextType | undefined>(undefined);

export const MessagingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({});
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [onlineRoles, setOnlineRoles] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const refreshConversations = useCallback(async () => {
    if (!isSupabaseConfigured || !user) {
      setConversations([]);
      setUnreadMap({});
      return;
    }

    setLoading(true);
    try {
      const { data: convRows, error: convErr } = await supabase
        .from('conversations')
        .select('*')
        .order('last_message_at', { ascending: false, nullsFirst: false });

      if (convErr) {
        console.error('Error fetching conversations:', convErr.message);
        return;
      }

      const rawConvs = (convRows ?? []) as Conversation[];
      const targetSenderRole = user.role === 'admin' ? 'student' : 'admin';

      // Fetch unread counts & student profiles
      const [unreadRes, studentsRes] = await Promise.all([
        supabase
          .from('messages')
          .select('conversation_id')
          .eq('sender_role', targetSenderRole)
          .is('read_at', null),
        user.role === 'admin'
          ? supabase.from('profiles').select('id, email, full_name, role, roll_number, department')
          : Promise.resolve({ data: [user], error: null }),
      ]);

      const counts: Record<string, number> = {};
      (unreadRes.data ?? []).forEach((row: { conversation_id: string }) => {
        counts[row.conversation_id] = (counts[row.conversation_id] || 0) + 1;
      });
      setUnreadMap(counts);

      const profileMap = new Map<string, UserProfile>();
      ((studentsRes.data ?? []) as UserProfile[]).forEach(p => profileMap.set(p.id, p));

      const hydrated = rawConvs.map(c => ({
        ...c,
        student: profileMap.get(c.student_id),
        unread_count: counts[c.id] || 0,
      }));

      setConversations(hydrated);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const fetchMessages = useCallback(async (conversationId: string) => {
    if (!isSupabaseConfigured || !user || !conversationId) {
      setMessages([]);
      return;
    }

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading messages:', error.message);
      return;
    }
    setMessages((data ?? []) as ChatMessage[]);
  }, [user]);

  const ensureStudentConversation = useCallback(async (): Promise<Conversation | null> => {
    if (!isSupabaseConfigured || !user || user.role !== 'student') return null;

    const { data, error } = await supabase.rpc('get_or_create_student_conversation');
    if (error || !data) {
      console.error('Could not initialize conversation:', error?.message);
      return null;
    }
    const conv = data as Conversation;
    setActiveConversationId(conv.id);
    await refreshConversations();
    return conv;
  }, [user, refreshConversations]);

  useEffect(() => {
    if (!user) {
      setConversations([]);
      setActiveConversationId(null);
      setMessages([]);
      setUnreadMap({});
      setOnlineUserIds(new Set());
      setOnlineRoles(new Set());
      return;
    }

    refreshConversations();
  }, [user, refreshConversations]);

  useEffect(() => {
    if (activeConversationId) {
      fetchMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId, fetchMessages]);

  // Realtime messages & conversations + Presence online/offline tracking
  useEffect(() => {
    if (!isSupabaseConfigured || !user) return;

    const dataChannel = supabase
      .channel(`chat-data-${user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
        const incoming = payload.new as ChatMessage;
        if (incoming.conversation_id === activeConversationId) {
          setMessages(prev => (prev.some(m => m.id === incoming.id) ? prev : [...prev, incoming]));
        }
        refreshConversations();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, payload => {
        const updated = payload.new as ChatMessage;
        if (updated.conversation_id === activeConversationId) {
          setMessages(prev => prev.map(m => (m.id === updated.id ? updated : m)));
        }
        refreshConversations();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => {
        refreshConversations();
      })
      .subscribe();

    const presenceChannel = supabase.channel('library-presence', {
      config: { presence: { key: user.id } },
    });

    const syncPresence = () => {
      const state = presenceChannel.presenceState<{ role?: string; name?: string }>();
      const ids = new Set<string>();
      const roles = new Set<string>();
      Object.entries(state).forEach(([key, metas]) => {
        ids.add(key);
        metas.forEach(meta => {
          if (meta.role) roles.add(meta.role);
        });
      });
      setOnlineUserIds(ids);
      setOnlineRoles(roles);
    };

    presenceChannel
      .on('presence', { event: 'sync' }, syncPresence)
      .on('presence', { event: 'join' }, syncPresence)
      .on('presence', { event: 'leave' }, syncPresence)
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            role: user.role,
            name: user.full_name,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase.removeChannel(dataChannel);
      supabase.removeChannel(presenceChannel);
    };
  }, [user, activeConversationId, refreshConversations]);

  const sendMessage = async (conversationId: string, body: string) => {
    const clean = body.trim();
    if (!clean) return { success: false, message: 'Message cannot be empty.' };
    setSending(true);
    try {
      const { data, error } = await supabase.rpc('send_chat_message', {
        p_conversation_id: conversationId,
        p_body: clean,
      });
      if (error) {
        return { success: false, message: error.message };
      }
      if (data) {
        const msg = data as ChatMessage;
        setMessages(prev => (prev.some(m => m.id === msg.id) ? prev : [...prev, msg]));
      }
      await refreshConversations();
      return { success: true };
    } finally {
      setSending(false);
    }
  };

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      if (!isSupabaseConfigured || !user || !conversationId) return;
      await supabase.rpc('mark_conversation_read', { p_conversation_id: conversationId });
      setUnreadMap(prev => ({ ...prev, [conversationId]: 0 }));
      setConversations(prev =>
        prev.map(c => (c.id === conversationId ? { ...c, unread_count: 0 } : c))
      );
    },
    [user]
  );

  const updateConversationStatus = async (conversationId: string, status: 'open' | 'resolved') => {
    if (!isSupabaseConfigured || user?.role !== 'admin') return;
    await supabase
      .from('conversations')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', conversationId);
    await refreshConversations();
  };

  const unreadTotal = useMemo(
    () => Object.values(unreadMap).reduce((sum, n) => sum + n, 0),
    [unreadMap]
  );

  const anyAdminOnline = useMemo(() => onlineRoles.has('admin'), [onlineRoles]);

  return (
    <MessagingContext.Provider
      value={{
        conversations,
        activeConversationId,
        setActiveConversationId,
        messages,
        unreadTotal,
        onlineUserIds,
        anyAdminOnline,
        loading,
        sending,
        ensureStudentConversation,
        sendMessage,
        markConversationRead,
        updateConversationStatus,
        refreshConversations,
      }}
    >
      {children}
    </MessagingContext.Provider>
  );
};

export const useMessaging = () => {
  const ctx = useContext(MessagingContext);
  if (!ctx) throw new Error('useMessaging must be used within a MessagingProvider');
  return ctx;
};
