import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquarePlus,
  Trash2,
  Send,
  Bot,
  User,
  Sparkles,
  Menu,
  X,
  Globe,
} from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'bot';
  content: string;
  timestamp: string;
}

interface Thread {
  id: string;
  title: string;
  updatedAt: number;
  messages: Message[];
}

const DOMAIN = 'xyzzx.duckdns.org';
const STORAGE_KEY = 'zyxbot_xyzzx_threads_v1';

// Moteur local sans API pour ZyxBot (xyzzx.duckdns.org)
function generateZyxResponse(input: string, history: Message[]): string {
  const clean = input.trim();
  const lower = clean.toLowerCase();

  // 1. Calculs mathématiques simples
  const mathMatch = lower.match(/^(?:what is |calculate |solve )?([0-9+\-*/().\s]+)\??$/);
  if (mathMatch && /[+\-*/]/.test(mathMatch[1])) {
    try {
      // eslint-disable-next-line no-new-func
      const result = Function(`"use strict"; return (${mathMatch[1]})`)();
      if (typeof result === 'number' && !Number.isNaN(result)) {
        return `The result of \`${mathMatch[1].trim()}\` is **${result}**.`;
      }
    } catch {
      // Ignorer si l'expression est invalide
    }
  }

  // 2. Identité et domaine xyzzx.duckdns.org
  if (lower.includes('who are you') || lower.includes('zyxbot') || lower.includes('what are you')) {
    return `I'm **ZyxBot**, a zero-API client-side assistant built for **https://${DOMAIN}**. All your threads stay saved locally in your browser!`;
  }
  if (lower.includes('xyzzx') || lower.includes('duckdns') || lower.includes('domain')) {
    return `You are chatting on **https://${DOMAIN}**, hosted via GitHub Pages with zero external API calls.`;
  }

  // 3. Heure et date
  if (lower.includes('time')) {
    return `Your local time is **${new Date().toLocaleTimeString()}**.`;
  }
  if (lower.includes('date') || lower.includes('today') || lower.includes('day is it')) {
    return `Today is **${new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}**.`;
  }

  // 4. Salutations
  if (/^(hi|hello|hey|yo|sup|greetings)\b/.test(lower)) {
    return `Hey there! Welcome to **ZyxBot** on \`${DOMAIN}\`. Start a new thread anytime or ask me to solve math, tell a joke, or summarize this thread!`;
  }
  if (lower.includes('how are you')) {
    return `Running smoothly right inside your browser on \`${DOMAIN}\` with zero API latency! How can I help?`;
  }

  // 5. Résumé du fil de discussion
  if (lower.includes('summarize') || lower.includes('history') || lower.includes('how many messages')) {
    const userMsgs = history.filter((m) => m.role === 'user').length;
    return `This thread on \`${DOMAIN}\` has **${history.length} total messages** (${userMsgs} from you), saved in localStorage.`;
  }

  // 6. Blagues
  if (lower.includes('joke')) {
    const jokes = [
      'Why do programmers prefer dark mode? Because light attracts bugs.',
      'There are 10 types of people in the world: those who understand binary, and those who don’t.',
      'A SQL query walks into a bar, walks up to two tables, and asks: "Can I join you?"',
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  }

  // 7. Réponse contextuelle par défaut
  const keywords = clean
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3);
  const topic = keywords.length > 0 ? keywords[keywords.length - 1] : 'that';

  const fallbacks = [
    `Interesting point about **${topic}**! Since I run 100% locally on \`${DOMAIN}\` with no external API, I can keep tracking this thread, calculate math, or log your ideas.`,
    `Note saved on **${topic}** in this thread on \`${DOMAIN}\`. Want to test my math solver (e.g., \`(42 * 8) / 4\`) or open a new thread?`,
    `Got it—let's keep exploring **${topic}**. Everything stays stored right in your browser on \`${DOMAIN}\`.`,
  ];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}
export default function App() {
  const [threads, setThreads] = useState<Thread[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // Ignore parse error
      }
    }
    return [
      {
        id: 'welcome-thread',
        title: 'Welcome to ZyxBot',
        updatedAt: Date.now(),
        messages: [
          {
            id: 'm1',
            role: 'bot',
            content: `Welcome to **ZyxBot** (\`${DOMAIN}\`)! I run completely offline in your browser with **no APIs**. Try asking me math, the time, a joke, or create new threads on the left.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ],
      },
    ];
  });

  const [activeId, setActiveId] = useState<string>(() => threads[0]?.id || '');
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  }, [threads]);

  const activeThread = threads.find((t) => t.id === activeId) || threads[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages, isTyping]);

  const createNewThread = () => {
    const newThread: Thread = {
      id: crypto.randomUUID(),
      title: 'New Conversation',
      updatedAt: Date.now(),
      messages: [
        {
          id: crypto.randomUUID(),
          role: 'bot',
          content: `New thread ready on ${DOMAIN}! What is on your mind?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveId(newThread.id);
    setSidebarOpen(false);
  };

  const deleteThread = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setThreads((prev) => {
      const filtered = prev.filter((t) => t.id !== id);
      if (filtered.length === 0) {
        const fallback: Thread = {
          id: crypto.randomUUID(),
          title: 'New Conversation',
          updatedAt: Date.now(),
          messages: [],
        };
        setActiveId(fallback.id);
        return [fallback];
      }
      if (id === activeId) {
        setActiveId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeThread || isTyping) return;

    const userText = input.trim();
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: userText,
      timestamp: nowTime,
    };

    const updatedHistory = [...activeThread.messages, userMsg];
    const shouldRename =
      activeThread.title === 'New Conversation' || activeThread.title === 'Welcome to ZyxBot';
    const nextTitle = shouldRename
      ? userText.slice(0, 28) + (userText.length > 28 ? '...' : '')
      : activeThread.title;

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, title: nextTitle, updatedAt: Date.now(), messages: updatedHistory }
          : t
      )
    );
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const replyText = generateZyxResponse(userText, updatedHistory);
      const botMsg: Message = {
        id: crypto.randomUUID(),
        role: 'bot',
        content: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? { ...t, updatedAt: Date.now(), messages: [...updatedHistory, botMsg] }
            : t
        )
      );
      setIsTyping(false);
    }, 450);
  };
  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar: Thread Manager */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-zinc-800 bg-zinc-900 transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 p-4">
          <div className="flex items-center gap-2 font-bold text-indigo-400">
            <Sparkles className="h-5 w-5" />
            <span className="text-lg tracking-tight text-white">ZyxBot</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-3">
          <button
            onClick={createNewThread}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Thread
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Threads
          </p>
          {threads.map((thread) => (
            <div
              key={thread.id}
              onClick={() => {
                setActiveId(thread.id);
                setSidebarOpen(false);
              }}
              className={`group flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm transition ${
                thread.id === activeThread?.id
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
              }`}
            >
              <span className="truncate pr-2">{thread.title}</span>
              <button
                onClick={(e) => deleteThread(thread.id, e)}
                title="Delete thread"
                className="opacity-0 transition group-hover:opacity-100 hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="border-t border-zinc-800 p-4 text-xs text-zinc-400">
          <a
            href={`https://${DOMAIN}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-emerald-400 hover:underline"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{DOMAIN}</span>
          </a>
          <p className="mt-1 text-zinc-500">100% Local • No External APIs</p>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/60 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm font-semibold text-white">
                {activeThread?.title || 'ZyxBot'}
              </h1>
              <p className="text-xs text-zinc-400">{DOMAIN} • Offline Local Engine</p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
            Zero-API Mode
          </span>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
          {activeThread?.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'border border-zinc-700 bg-zinc-800 text-indigo-400'
                }`}
              >
                {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'border border-zinc-800 bg-zinc-900 text-zinc-200'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                <span
                  className={`mt-1 block text-[10px] ${
                    msg.role === 'user' ? 'text-indigo-200' : 'text-zinc-500'
                  }`}
                >
                  {msg.timestamp}
                </span>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-indigo-400">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-xs text-zinc-400">
                ZyxBot is thinking...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="border-t border-zinc-800 bg-zinc-900/60 p-4 backdrop-blur"
        >
          <div className="mx-auto flex max-w-3xl items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message ZyxBot on ${DOMAIN}...`}
              className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="flex items-center justify-center rounded-xl bg-indigo-600 p-3 text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
