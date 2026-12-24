import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  Maximize2,
  MessageSquare,
  Minimize2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { siteCopy } from '../config/siteCopy';
import {
  getOrCreateSessionId,
  isMockChatMode,
  resetSessionId,
  streamChatMessage,
} from '../services/chatApi';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

function formatTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialMessages(): ChatMessage[] {
  return [
    {
      id: 'greeting',
      role: 'assistant',
      content: siteCopy.miri.greeting,
      timestamp: formatTime(),
    },
  ];
}

function resolveStatusMessage(rawStatus: string): string | null {
  const messages = siteCopy.miri.statusMessages;
  if (Object.prototype.hasOwnProperty.call(messages, rawStatus)) {
    return messages[rawStatus as keyof typeof messages];
  }
  return null;
}

export function MiriChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(createInitialMessages);
  const [sessionId, setSessionId] = useState<string>(getOrCreateSessionId);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAwaitingStream, setIsAwaitingStream] = useState(false);
  const [activityStatus, setActivityStatus] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{
    message: string;
    failedPrompt: string;
    partialAssistantId?: string;
  } | null>(null);

  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestTokenRef = useRef(0);
  const hasConversation = messages.some((m) => m.role === 'user');
  const mockMode = isMockChatMode();
  const activeStatusKey = activityStatus ?? 'default';
  const activeStatusLabel =
    (activityStatus ? resolveStatusMessage(activityStatus) : null) ??
    siteCopy.miri.loadingText;

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const hasReplyOrPrompt = messages.length > 1 || isLoading || Boolean(errorState);
    if (!hasReplyOrPrompt) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, errorState, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const closePanel = () => {
    setIsOpen(false);
    launcherRef.current?.focus();
  };

  const appendOrCreateAssistantMessage = (
    messageId: string,
    chunk: string,
    timestamp: string
  ) => {
    setMessages((prev) => {
      const idx = prev.findIndex((item) => item.id === messageId);
      if (idx === -1) {
        return [
          ...prev,
          {
            id: messageId,
            role: 'assistant',
            content: chunk,
            timestamp,
          },
        ];
      }
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        content: next[idx].content + chunk,
      };
      return next;
    });
  };

  const requestReply = async (promptText: string) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestToken = ++requestTokenRef.current;
    const assistantMessageId = `assistant-${Date.now()}-${requestToken}`;
    const assistantTimestamp = formatTime();
    let streamErrorMessage: string | null = null;
    let hasReceivedText = false;

    setIsLoading(true);
    setIsAwaitingStream(true);
    setActivityStatus(null);
    setErrorState(null);

    try {
      await streamChatMessage(promptText, sessionId, {
        signal: controller.signal,
        onEvent: (event) => {
          if (requestToken !== requestTokenRef.current) return;

          if (event.type === 'status') {
            if (hasReceivedText) return;
            const normalized = event.text.trim();
            if (resolveStatusMessage(normalized) !== null) {
              setActivityStatus((prev) =>
                prev === normalized ? prev : normalized
              );
            }
            return;
          }

          if (event.type === 'text') {
            if (event.text.length > 0) {
              hasReceivedText = true;
              setActivityStatus(null);
              setIsAwaitingStream(false);
            }
            appendOrCreateAssistantMessage(
              assistantMessageId,
              event.text,
              assistantTimestamp
            );
            return;
          }

          if (event.type === 'guard_rejection') {
            setActivityStatus(null);
            setIsAwaitingStream(false);
            appendOrCreateAssistantMessage(
              assistantMessageId,
              event.text,
              assistantTimestamp
            );
            return;
          }

          if (event.type === 'error') {
            streamErrorMessage = event.message;
            setErrorState({
              message: event.message,
              failedPrompt: promptText,
              partialAssistantId: assistantMessageId,
            });
            setActivityStatus(null);
            setIsAwaitingStream(false);
            setIsLoading(false);
            return;
          }

          if (event.type === 'done') {
            setActivityStatus(null);
            setIsAwaitingStream(false);
            setIsLoading(false);
          }
        },
      });
    } catch (error) {
      if (
        controller.signal.aborted ||
        requestToken !== requestTokenRef.current ||
        (error instanceof DOMException && error.name === 'AbortError')
      ) {
        return;
      }

      if (!streamErrorMessage) {
        const detail =
          error instanceof Error && error.message
            ? error.message
            : 'Please try again in a moment.';
        setErrorState({
          message: `${siteCopy.miri.errorPrefix} ${detail}`,
          failedPrompt: promptText,
          partialAssistantId: assistantMessageId,
        });
      }
    } finally {
      if (requestToken === requestTokenRef.current) {
        setActivityStatus(null);
        setIsAwaitingStream(false);
        setIsLoading(false);
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    }
  };

  const handleSend = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isLoading) return;

    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: formatTime(),
      },
    ]);
    setInput('');
    await requestReply(trimmed);
  };

  const handleRetry = async () => {
    if (!errorState || isLoading) return;
    if (errorState.partialAssistantId) {
      const idToRemove = errorState.partialAssistantId;
      setMessages((prev) => prev.filter((item) => item.id !== idToRemove));
    }
    await requestReply(errorState.failedPrompt);
  };

  const handleReset = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    requestTokenRef.current += 1;
    setMessages(createInitialMessages());
    setSessionId(resetSessionId());
    setErrorState(null);
    setActivityStatus(null);
    setIsAwaitingStream(false);
    setIsLoading(false);
    setInput('');
    inputRef.current?.focus();
  };

  const handleComposerKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 44), 132);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 132 ? 'auto' : 'hidden';
  }, [input, isOpen]);

  return (
    <div className="no-print">
      {!isOpen && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-expanded={false}
          aria-controls="miri-chat-panel"
          className="fixed bottom-4 right-4 z-50 inline-flex h-11 items-center gap-2 rounded-full border border-accent/65 bg-surface px-4 text-[13.5px] font-medium text-fg shadow-[0_8px_28px_-8px_rgba(69,230,220,0.3)] transition-colors hover:border-accent hover:bg-surface-muted cursor-pointer sm:bottom-6 sm:right-6"
        >
          <MessageSquare className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>{siteCopy.miri.launcherLabel}</span>
        </button>
      )}

      {isOpen && (
        <>
          {/* Dimmed scrim on mobile/tablet so tapping outside closes the sheet */}
          <div
            aria-hidden="true"
            onClick={closePanel}
            className="fixed inset-0 z-[55] bg-black/50 backdrop-blur-[1px] md:hidden"
          />

          <section
            id="miri-chat-panel"
            role="dialog"
            aria-modal="true"
            aria-label={`${siteCopy.miri.name} — ${siteCopy.miri.roleSubtitle}`}
            className={`animate-panel-enter fixed inset-x-0 bottom-0 z-[60] flex w-full flex-col rounded-t-2xl border-t border-border bg-surface shadow-2xl transition-[height] duration-200 md:inset-auto md:bottom-6 md:right-6 md:h-[540px] md:max-h-[calc(100dvh-5rem)] md:w-[392px] md:max-w-[calc(100vw-3rem)] md:rounded-xl md:border ${
              isExpanded ? 'h-[92dvh]' : 'h-[70dvh]'
            }`}
          >
            {/* Subtle mobile grab bar cue */}
            <div
              aria-hidden="true"
              className="flex justify-center pt-2 pb-0.5 md:hidden"
            >
              <span className="h-1 w-9 rounded-full bg-border-strong/80" />
            </div>

            {/* Panel Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 md:py-3.5">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-[14.5px] font-semibold tracking-tight text-fg">
                    {siteCopy.miri.name}
                  </h2>
                  <span className="truncate font-mono text-[11px] text-fg-subtle">
                    {siteCopy.miri.roleSubtitle}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  title={
                    isExpanded
                      ? siteCopy.miri.collapseLabel
                      : siteCopy.miri.expandLabel
                  }
                  aria-label={
                    isExpanded
                      ? siteCopy.miri.collapseLabel
                      : siteCopy.miri.expandLabel
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg cursor-pointer md:hidden"
                >
                  {isExpanded ? (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title={siteCopy.miri.clearLabel}
                  aria-label={siteCopy.miri.clearLabel}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={closePanel}
                  title={siteCopy.miri.closeLabel}
                  aria-label={siteCopy.miri.closeLabel}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

          {/* Explicit AI Disclosure */}
          <div className="shrink-0 border-b border-border/70 bg-surface-muted/60 px-4 py-2 text-[11.5px] leading-snug text-fg-subtle">
            <p>{siteCopy.miri.disclosure}</p>
            {mockMode && (
              <p className="mt-0.5 font-mono text-[10.5px] text-fg-subtle/90">
                {siteCopy.miri.mockNotice}
              </p>
            )}
          </div>

          {/* Messages List */}
          <div
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            className="dark-scroll min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4"
          >
            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  className={`flex flex-col ${
                    isUser ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-lg px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                      isUser
                        ? 'bg-accent text-accent-fg'
                        : 'border border-border bg-bg text-fg-muted'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    ) : (
                      <div className="space-y-1.5 [&_strong]:font-semibold [&_strong]:text-fg [&_ul]:ml-4 [&_ul]:list-[square] [&_ul]:space-y-1 [&_code]:rounded [&_code]:bg-surface-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[12px] [&_code]:text-fg [&_a]:underline [&_a]:text-accent">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                  <span className="mt-1 px-1 font-mono text-[10.5px] tabular-nums text-fg-subtle/80">
                    {isUser ? 'You' : siteCopy.miri.name} · {message.timestamp}
                  </span>
                </div>
              );
            })}

            {!hasConversation && !isLoading && (
              <div className="pt-1">
                <p className="mb-2 font-mono text-[10.5px] text-fg-subtle">
                  Suggested questions
                </p>
                <div className="flex flex-col gap-1.5">
                  {siteCopy.miri.suggestedQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => void handleSend(question)}
                      className="rounded-md border border-border bg-surface px-3 py-2 text-left text-[12.5px] text-fg-muted transition-colors hover:border-accent/60 hover:text-fg cursor-pointer"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading && isAwaitingStream && (
              <div className="flex items-start">
                <div className="relative overflow-hidden rounded-lg border border-border bg-bg px-3.5 py-2.5 text-[13px] text-fg-subtle">
                  <span
                    key={activeStatusKey}
                    className="miri-status-swap block font-mono text-[12px]"
                  >
                    <span className="miri-status-shimmer">
                      {activeStatusLabel}
                    </span>
                  </span>
                  <span aria-hidden="true" className="miri-status-hairline" />
                </div>
              </div>
            )}

            {errorState && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-bg px-3 py-2.5 text-[12.5px] text-danger"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p>{errorState.message}</p>
                  <button
                    type="button"
                    onClick={() => void handleRetry()}
                    disabled={isLoading}
                    className="mt-1.5 inline-flex items-center gap-1 font-medium underline underline-offset-2 transition-opacity hover:opacity-80 disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>{siteCopy.miri.retryLabel}</span>
                  </button>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleSend();
            }}
            className="shrink-0 border-t border-border bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-end gap-2.5">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder={siteCopy.miri.inputPlaceholder}
                aria-label="Message MIRI"
                disabled={isLoading}
                className="max-h-[132px] min-h-[44px] flex-1 resize-none overflow-hidden rounded-lg border border-border-strong bg-bg px-3.5 py-2.5 text-[13.5px] leading-[1.45] text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/40 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label={siteCopy.miri.sendLabel}
                className="inline-flex h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accent px-4 text-[13px] font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{siteCopy.miri.sendLabel}</span>
              </button>
            </div>
          </form>
        </section>
        </>
      )}
    </div>
  );
}
