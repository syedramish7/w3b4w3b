'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  isTextUIPart,
  isToolUIPart,
  getToolName,
  type UIMessage,
} from 'ai';
import {
  AlertCircle,
  ArrowUp,
  CheckCircle2,
  FileCode2,
  Loader2,
  Package,
  ShieldCheck,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';

interface ChatPanelProps {
  messages: UIMessage[];
  status: string;
  error: Error | undefined;
  onSend: (text: string) => void;
  onStop: () => void;
}

function getToolLabel(toolName: string, input: unknown): { icon: React.ReactNode; label: string } {
  const args = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const path = typeof args.path === 'string' ? args.path : '';
  const pkgName = typeof args.name === 'string' ? args.name : '';
  const cmd = typeof args.command === 'string' ? args.command : '';

  switch (toolName) {
    case 'writeFiles': {
      const count = Array.isArray(args.files) ? args.files.length : 0;
      return {
        icon: <FileCode2 className="w-3.5 h-3.5 text-zinc-200" />,
        label: count > 0 ? `Wrote ${count} files` : 'Writing files',
      };
    }
    case 'writeFile':
      return { icon: <FileCode2 className="w-3.5 h-3.5 text-zinc-300" />, label: `Wrote ${path || 'file'}` };
    case 'patchFile':
      return { icon: <FileCode2 className="w-3.5 h-3.5 text-amber-300" />, label: `Edited ${path || 'file'}` };
    case 'readFile':
      return { icon: <FileCode2 className="w-3.5 h-3.5 text-zinc-500" />, label: `Read ${path || 'file'}` };
    case 'deleteFile':
      return { icon: <Trash2 className="w-3.5 h-3.5 text-red-400" />, label: `Deleted ${path || 'file'}` };
    case 'installPackage':
      return { icon: <Package className="w-3.5 h-3.5 text-emerald-400" />, label: `Installed ${pkgName || 'package'}` };
    case 'verifyBuild':
      return { icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />, label: 'Typecheck build' };
    case 'runCommand':
      return { icon: <Terminal className="w-3.5 h-3.5 text-zinc-300" />, label: cmd || 'Run command' };
    default:
      return { icon: <FileCode2 className="w-3.5 h-3.5 text-zinc-400" />, label: toolName };
  }
}

export function ChatPanel({ messages, status, error, onSend, onStop }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isBusy = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isBusy) return;
    setInput('');
    onSend(trimmed);
  };

  return (
    <div className="flex flex-col h-full bg-black border-r border-zinc-800/90">
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex flex-col gap-2 ${
              message.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            {message.role === 'user' ? (
              <div className="max-w-[90%] rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-100 px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap">
                {message.parts.filter(isTextUIPart).map((p, i) => (
                  <span key={i}>{p.text}</span>
                ))}
              </div>
            ) : (
              <div className="w-full space-y-2">
                {message.parts.map((part, idx) => {
                  if (isTextUIPart(part)) {
                    if (!part.text.trim()) return null;
                    return (
                      <div
                        key={idx}
                        className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap px-0.5"
                      >
                        {part.text}
                      </div>
                    );
                  }

                  if (isToolUIPart(part)) {
                    const toolName = getToolName(part);
                    const { icon, label } = getToolLabel(toolName, part.input);
                    const done = part.state === 'output-available';
                    const failed = part.state === 'output-error';
                    return (
                      <div
                        key={part.toolCallId || idx}
                        className="inline-flex items-center gap-2 mr-1.5 rounded-lg border border-zinc-800/90 bg-zinc-950 px-2.5 py-1.5 text-[11px] text-zinc-300"
                      >
                        {icon}
                        <span className="font-mono max-w-[230px] truncate">{label}</span>
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : failed ? (
                          <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        ) : (
                          <Loader2 className="w-3.5 h-3.5 text-zinc-300 animate-spin shrink-0" />
                        )}
                      </div>
                    );
                  }

                  return null;
                })}
              </div>
            )}
          </div>
        ))}

        {isBusy && (
          <div className="flex items-center gap-2 text-xs text-zinc-400 px-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-200" />
            <span>Thinking &amp; writing files...</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="break-words">{error.message}</div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-zinc-800/90 bg-black">
        <div className="relative flex items-end gap-2 rounded-xl border border-zinc-800 bg-zinc-950 focus-within:border-zinc-600 p-2 transition-colors">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Ask a follow-up..."
            className="flex-1 resize-none bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none px-1 py-0.5 max-h-36"
          />
          {isBusy ? (
            <button
              type="button"
              onClick={onStop}
              title="Stop generation"
              className="shrink-0 rounded-lg bg-zinc-200 hover:bg-white text-black p-2 transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              title="Send prompt"
              className="shrink-0 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-30 text-black p-2 transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
