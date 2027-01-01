import React, { useEffect, useRef, useState } from 'react';
import { Send, MessageSquare, Circle, CheckCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMessaging } from '../../context/MessagingContext';
import { formatMessageTime } from '../../lib/utils';

export const StudentMessages: React.FC = () => {
  const { user } = useAuth();
  const {
    messages,
    anyAdminOnline,
    activeConversationId,
    ensureStudentConversation,
    sendMessage,
    markConversationRead,
    sending,
  } = useMessaging();

  const [draft, setDraft] = useState('');
  const [initializing, setInitializing] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setInitializing(true);
      const conv = await ensureStudentConversation();
      if (active && conv) {
        await markConversationRead(conv.id);
      }
      if (active) setInitializing(false);
    };
    init();
    return () => {
      active = false;
    };
  }, [ensureStudentConversation, markConversationRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (activeConversationId && messages.some(m => m.sender_role === 'admin' && !m.read_at)) {
      markConversationRead(activeConversationId);
    }
  }, [messages, activeConversationId, markConversationRead]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeConversationId || sending) return;
    setErrorMsg('');
    const text = draft;
    setDraft('');
    const res = await sendMessage(activeConversationId, text);
    if (!res.success) {
      setDraft(text);
      setErrorMsg(res.message || 'Could not send message.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Messages — Library Help Desk</h1>
          <p className="text-xs text-slate-400 mt-1">
            Private real-time chat directly with the college librarians. Only you and library staff can view this thread.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border self-start ${
            anyAdminOnline
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : 'bg-slate-900 text-slate-400 border-slate-700'
          }`}
        >
          <Circle className={`w-2.5 h-2.5 fill-current ${anyAdminOnline ? 'text-emerald-400' : 'text-slate-500'}`} />
          {anyAdminOnline ? 'Librarian Online' : 'Librarian Offline'}
        </span>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-900/75 overflow-hidden shadow-2xl flex flex-col h-[65vh] min-h-[420px]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-library-600/20 border border-library-500/30 flex items-center justify-center text-library-300">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Central Library Desk</h3>
            <p className="text-[11px] text-slate-400">
              {anyAdminOnline ? 'Replies usually within minutes' : 'Messages are saved and answered when staff return'}
            </p>
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {initializing ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
              <Loader2 className="w-6 h-6 animate-spin text-library-400" />
              <span>Opening your secure conversation...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-600" />
              <p className="text-sm font-semibold text-slate-300">Start a conversation</p>
              <p className="text-xs max-w-xs">
                Ask about book availability, rack locations, renewals, requests, or fine clarifications.
              </p>
            </div>
          ) : (
            messages.map(msg => {
              const isMine = msg.sender_id === user?.id || msg.sender_role === 'student';
              return (
                <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs space-y-1 shadow ${
                      isMine
                        ? 'bg-library-600 text-white rounded-br-sm'
                        : 'bg-slate-800 text-slate-100 border border-slate-700/80 rounded-bl-sm'
                    }`}
                  >
                    {!isMine && (
                      <p className="text-[10px] font-bold text-library-300 uppercase tracking-wide">
                        Librarian
                      </p>
                    )}
                    <p className="leading-relaxed whitespace-pre-wrap break-words">{msg.body}</p>
                    <div
                      className={`flex items-center gap-1 text-[10px] ${
                        isMine ? 'text-library-100/80 justify-end' : 'text-slate-400'
                      }`}
                    >
                      <span>{formatMessageTime(msg.created_at)}</span>
                      {isMine && msg.read_at && <CheckCheck className="w-3 h-3 text-emerald-300" />}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {errorMsg && (
          <div className="px-5 py-2 bg-rose-500/15 border-t border-rose-500/30 text-rose-200 text-xs">
            {errorMsg}
          </div>
        )}

        {/* Composer */}
        <form onSubmit={handleSend} className="p-4 bg-slate-950 border-t border-slate-800 flex items-center gap-3">
          <input
            type="text"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            maxLength={2000}
            placeholder="Write a message to the librarian..."
            disabled={!activeConversationId || sending}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
          />
          <button
            type="submit"
            disabled={!draft.trim() || !activeConversationId || sending}
            className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
