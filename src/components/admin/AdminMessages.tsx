import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Search, MessageSquare, Circle, CheckCircle2, RotateCcw, CheckCheck } from 'lucide-react';
import { useMessaging } from '../../context/MessagingContext';
import { Badge } from '../ui/Badge';
import { formatMessageTime } from '../../lib/utils';

export const AdminMessages: React.FC = () => {
  const {
    conversations,
    activeConversationId,
    setActiveConversationId,
    messages,
    onlineUserIds,
    sendMessage,
    markConversationRead,
    updateConversationStatus,
    sending,
  } = useMessaging();

  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return conversations.filter(c => {
      if (!q) return true;
      return (
        c.student?.full_name.toLowerCase().includes(q) ||
        (c.student?.roll_number || '').toLowerCase().includes(q) ||
        (c.student?.email || '').toLowerCase().includes(q) ||
        (c.last_message_preview || '').toLowerCase().includes(q)
      );
    });
  }, [conversations, searchQuery]);

  const activeConv = useMemo(
    () => conversations.find(c => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  useEffect(() => {
    if (!activeConversationId && filteredConversations.length > 0) {
      setActiveConversationId(filteredConversations[0].id);
    }
  }, [activeConversationId, filteredConversations, setActiveConversationId]);

  useEffect(() => {
    if (activeConversationId) {
      markConversationRead(activeConversationId);
    }
  }, [activeConversationId, messages.length, markConversationRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeConversationId || sending) return;
    setErrorMsg('');
    const text = draft;
    setDraft('');
    const res = await sendMessage(activeConversationId, text);
    if (!res.success) {
      setDraft(text);
      setErrorMsg(res.message || 'Failed to send reply.');
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Student Messages Inbox</h1>
        <p className="text-xs text-slate-400 mt-1">
          Respond to student inquiries in real time with live online presence and complete conversation history.
        </p>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-900/75 overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 h-[70vh] min-h-[480px]">
        {/* Left Conversation List */}
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col bg-slate-950/60 max-h-64 md:max-h-none">
          <div className="p-3 border-b border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search student or roll no..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No student conversations yet.
              </div>
            ) : (
              filteredConversations.map(conv => {
                const isSelected = conv.id === activeConversationId;
                const isOnline = onlineUserIds.has(conv.student_id);
                const unread = conv.unread_count || 0;

                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConversationId(conv.id)}
                    className={`w-full p-3.5 text-left transition-colors flex items-start justify-between gap-2 ${
                      isSelected ? 'bg-library-600/15 border-l-2 border-library-500' : 'hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Circle
                          className={`w-2 h-2 fill-current shrink-0 ${
                            isOnline ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                        />
                        <span className="text-xs font-bold text-white truncate">
                          {conv.student?.full_name || 'Student'}
                        </span>
                      </div>
                      <p className="text-[10px] font-mono text-library-300">
                        {conv.student?.roll_number || conv.student?.email || ''}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {conv.last_message_preview || 'No messages yet'}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[10px] text-slate-500">
                        {formatMessageTime(conv.last_message_at)}
                      </span>
                      {unread > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-library-600 text-white text-[10px] font-bold">
                          {unread}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Chat Thread */}
        <section className="md:col-span-8 flex flex-col">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-2 p-6 text-center">
              <MessageSquare className="w-10 h-10 text-slate-700" />
              <p className="text-sm font-semibold text-slate-300">Select a conversation</p>
              <p className="text-xs">Choose a student thread on the left to view history and reply live.</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate">
                      {activeConv.student?.full_name || 'Student'}
                    </h3>
                    <Badge status={activeConv.status} size="sm" />
                  </div>
                  <p className="text-[11px] text-slate-400 flex items-center gap-2">
                    <span className="font-mono">{activeConv.student?.roll_number || 'N/A'}</span>
                    <span>•</span>
                    <span
                      className={
                        onlineUserIds.has(activeConv.student_id)
                          ? 'text-emerald-400 font-medium'
                          : 'text-slate-500'
                      }
                    >
                      {onlineUserIds.has(activeConv.student_id) ? 'Online now' : 'Offline'}
                    </span>
                  </p>
                </div>

                <button
                  onClick={() =>
                    updateConversationStatus(
                      activeConv.id,
                      activeConv.status === 'open' ? 'resolved' : 'open'
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  {activeConv.status === 'open' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      Resolve
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                      Reopen
                    </>
                  )}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {messages.map(msg => {
                  const isMine = msg.sender_role === 'admin';
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs space-y-1 shadow ${
                          isMine
                            ? 'bg-rose-600/90 text-white rounded-br-sm'
                            : 'bg-slate-800 text-slate-100 border border-slate-700/80 rounded-bl-sm'
                        }`}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap break-words">{msg.body}</p>
                        <div
                          className={`flex items-center gap-1 text-[10px] ${
                            isMine ? 'text-rose-100/80 justify-end' : 'text-slate-400'
                          }`}
                        >
                          <span>{formatMessageTime(msg.created_at)}</span>
                          {isMine && msg.read_at && <CheckCheck className="w-3 h-3 text-emerald-300" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {errorMsg && (
                <div className="px-5 py-2 bg-rose-500/15 border-t border-rose-500/30 text-rose-200 text-xs">
                  {errorMsg}
                </div>
              )}

              <form
                onSubmit={handleSend}
                className="p-4 bg-slate-950 border-t border-slate-800 flex items-center gap-3"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder="Type your reply to the student..."
                  disabled={sending}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-rose-500"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{sending ? 'Sending...' : 'Reply'}</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
