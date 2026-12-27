import { ArrowUpRight, Check, Copy, Menu, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ChatSidebar from "../components/assistant/ChatSidebar";
import Composer from "../components/assistant/Composer";
import { EdithAvatar, EdithCompanionStage } from "../components/mascot/EdithMascot";
import { suggestions } from "../data/answers";
import { createBlankConversation } from "../data/conversations";
import { api } from "../services/api";
import { formatTime, uid } from "../utils/format";

const THINKING_PHRASES = ["Checking the parking data...", "Writing a reply..."];

const POSE_STATUS = {
  welcome: "Ready to help",
  listening: "Listening — type your question below",
  thinking: "Thinking...",
  responding: "Here is what I found",
};

const QUICK_REPLIES = [
  "Which level has the most open slots?",
  "When is parking busiest?",
  "Check camera status",
];

const HELLO_QUIPS = [
  "Hi there! Ask me about open slots anytime.",
  "I answer from your live parking data.",
  "Ready when you are — let’s check the garage.",
];

export default function AssistantPage() {
  const [conversations, setConversations] = useState(() => [createBlankConversation()]);
  const [language, setLanguage] = useState("en-IN");
  const [speak, setSpeak] = useState(false);
  const recognitionRef = useRef(null);
  const [activeId, setActiveId] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [chatsOpen, setChatsOpen] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [thinkIndex, setThinkIndex] = useState(0);
  const [companionNote, setCompanionNote] = useState("");
  const scrollerRef = useRef(null);
  const quipIndexRef = useRef(0);

  const active = conversations.find((conversation) => conversation.id === activeId) ?? conversations[0];
  const isWelcome = Boolean(active && active.messages.length === 0);

  useEffect(() => {
    const node = scrollerRef.current;
    if (node) node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [active?.id, active?.messages.length, busy]);

  useEffect(() => {
    if (!busy) {
      setThinkIndex(0);
      return undefined;
    }
    const interval = window.setInterval(() => {
      setThinkIndex((i) => (i + 1) % THINKING_PHRASES.length);
    }, 950);
    return () => window.clearInterval(interval);
  }, [busy]);

  useEffect(() => {
    if (!companionNote) return undefined;
    const timer = window.setTimeout(() => setCompanionNote(""), 3600);
    return () => window.clearTimeout(timer);
  }, [companionNote]);

  function toggleMic() {
    if (listening) return recognitionRef.current?.stop();
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return setCompanionNote("Voice input needs Chrome or Edge.");
    const recognition = new Recognition();
    recognition.lang = language;
    recognition.onresult = (event) => setDraft(event.results[0][0].transcript);
    recognition.onerror = () => setCompanionNote("I could not hear that. Check microphone access.");
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  function appendMessage(conversationId, message) {
    setConversations((current) =>
      current.map((conversation) => {
        if (conversation.id !== conversationId) return conversation;
        const title =
          conversation.title === "New conversation" && message.role === "user"
            ? message.content.slice(0, 42)
            : conversation.title;
        return {
          ...conversation,
          title,
          updatedAt: message.createdAt,
          messages: [...conversation.messages, message],
        };
      }),
    );
  }

  async function send(text) {
    const content = (text ?? draft).trim();
    if (!content || busy || !active) return;
    const conversationId = active.id;
    const history = active.messages.map((message) => ({ role: message.role, content: message.content }));
    const createdAt = new Date().toISOString();
    appendMessage(conversationId, { id: uid(), role: "user", content, createdAt });
    setDraft("");
    setListening(false);
    setCompanionNote("");
    setBusy(true);
    try {
      const reply = await api("/chat", { method: "POST", json: { message: content, history: history.slice(-8), language } });
      if (speak && window.speechSynthesis) {
        const utterance = new SpeechSynthesisUtterance(reply.reply);
        utterance.lang = language;
        window.speechSynthesis.speak(utterance);
      }
      appendMessage(conversationId, {
        id: uid(),
        role: "assistant",
        content: reply.reply || "I do not have a response for that yet.",
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      appendMessage(conversationId, {
        id: uid(),
        role: "assistant",
        content: err.message || "The assistant could not reply.",
        createdAt: new Date().toISOString(),
        demo: false,
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  function startNewChat() {
    const existing = conversations.find((conversation) => conversation.messages.length === 0);
    if (existing) {
      setActiveId(existing.id);
    } else {
      const blank = createBlankConversation();
      setConversations((current) => [blank, ...current]);
      setActiveId(blank.id);
    }
    setDraft("");
    setListening(false);
    setCompanionNote("");
    setChatsOpen(false);
  }

  function deleteConversation(id) {
    setConversations((current) => {
      if (current.length <= 1) return current;
      const next = current.filter((item) => item.id !== id);
      if (activeId === id || active?.id === id) {
        setActiveId(next[0].id);
      }
      return next;
    });
  }

  function handleMascotTap() {
    const text = HELLO_QUIPS[quipIndexRef.current % HELLO_QUIPS.length];
    quipIndexRef.current += 1;
    setCompanionNote(text);
  }

  async function copyMessage(message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === message.id ? "" : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  const typingActive = listening || draft.trim().length > 0;
  const pose = busy
    ? "thinking"
    : typingActive
      ? "listening"
      : active?.messages.length
        ? "responding"
        : "welcome";

  const statusLine = companionNote || (busy ? THINKING_PHRASES[thinkIndex] : POSE_STATUS[pose]);

  return (
    <div className="relative flex h-full min-h-0">
      {chatsOpen && (
        <button
          type="button"
          className="absolute inset-0 z-10 bg-black/55 md:hidden"
          aria-label="Close chats"
          onClick={() => setChatsOpen(false)}
        />
      )}

      {/* Left Conversation History Sidebar */}
      <div
        className={`${
          chatsOpen ? "absolute inset-y-0 left-0 z-20 w-[280px] shadow-card" : "hidden"
        } md:static md:z-0 md:block md:w-[276px] md:shrink-0 md:shadow-none`}
      >
        <ChatSidebar
          className="h-full border-r"
          conversations={conversations}
          activeId={active?.id}
          query={query}
          onQuery={setQuery}
          onSelect={(id) => {
            setActiveId(id);
            setCompanionNote("");
            setChatsOpen(false);
          }}
          onNew={startNewChat}
          onDelete={deleteConversation}
        />
      </div>

      {/* Center Main Companion & Conversation Column */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-line bg-midnight/80 px-4 py-3 backdrop-blur-sm sm:px-6">
          <button
            type="button"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink hover:bg-surface md:hidden"
            aria-label="Open chats"
            onClick={() => setChatsOpen(true)}
          >
            <Menu size={18} />
          </button>
          <EdithAvatar pose={pose} className="h-9 w-9" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-ink">EDITH · ParkVision AI Assistant</h2>
            <p className="truncate text-xs text-muted">
              {busy ? "Thinking..." : isWelcome ? "Online" : active?.title || "Active conversation"}
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap font-mono text-xs text-violet-mist">
            Connected
          </span>
        </header>

        <div ref={scrollerRef} className="min-h-0 flex-1 overflow-auto px-4 py-6 sm:px-6" aria-live="polite">
          {isWelcome ? (
            /* Prominent Animated Welcome Companion Stage */
            <div key="welcome-stage" className="edith-stage-in mx-auto flex max-w-2xl flex-col items-center pt-2 text-center sm:pt-5">
              <EdithCompanionStage
                pose={pose}
                sizeClass="h-60 w-60 sm:h-72 sm:w-72"
                onInteract={handleMascotTap}
              />

              <p
                key={statusLine}
                className="edith-msg-in mt-1 min-h-[20px] text-xs font-medium text-violet-mist"
              >
                {statusLine}
              </p>

              <h3 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-[40px]">
                Hello! I’m <span className="text-violet-mist">EDITH</span>.
              </h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-body sm:text-[15px]">
                Your intelligent parking companion.
              </p>

              <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                {suggestions.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => send(item.title)}
                    style={{ animationDelay: `${idx * 60}ms` }}
                    className="edith-msg-in group flex items-start justify-between gap-3 rounded-2xl border border-line bg-surface/85 px-4 py-4 text-left transition duration-150 hover:-translate-y-0.5 hover:border-violet/60 hover:bg-elevated"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink">{item.title}</span>
                      <span className="mt-1 block text-xs text-muted">{item.detail}</span>
                    </span>
                    <ArrowUpRight
                      size={15}
                      className="mt-0.5 shrink-0 text-muted transition-colors group-hover:text-violet-mist"
                    />
                  </button>
                ))}
              </div>

              <p className="mt-6 text-xs text-muted">
                Tip: Click EDITH to say hello ·{" "}
                {"Replies come from Groq; answers use your parking data"}
              </p>
            </div>
          ) : (
            /* Active Conversation Thread with Smooth Message Entrances */
            <div key={active?.id} className="edith-stage-in mx-auto flex max-w-3xl flex-col gap-5 pb-4">
              {active?.messages.map((message) =>
                message.role === "user" ? (
                  <div key={message.id} className="edith-msg-in ml-auto flex max-w-[85%] flex-col items-end gap-1">
                    <div className="rounded-2xl rounded-br-sm bg-violet px-4 py-2.5 text-sm font-medium leading-6 text-[#0A0D18] shadow-soft">
                      {message.content}
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-muted">
                      {formatTime(message.createdAt)}
                    </span>
                  </div>
                ) : (
                  <div key={message.id} className="edith-msg-in flex max-w-[88%] items-start gap-3">
                    <EdithAvatar pose={message.error ? "thinking" : "responding"} className="mt-0.5 h-8 w-8" />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`rounded-2xl rounded-bl-sm border px-4 py-3 text-sm leading-6 ${
                          message.error
                            ? "border-[#F87171]/40 bg-[#F87171]/10 text-[#FCA5A5]"
                            : "border-line bg-surface/95 text-ink shadow-soft"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      </div>
                      <div className="mt-1.5 flex items-center gap-3 px-1 text-[11px] text-muted">
                        <span className="font-mono tabular-nums">{formatTime(message.createdAt)}</span>
                        {message.demo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Demo reply</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => copyMessage(message)}
                          className="inline-flex items-center gap-1 font-medium text-violet-mist transition hover:text-ink"
                        >
                          {copiedId === message.id ? (
                            <>
                              <Check size={12} />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ),
              )}

              {/* Animated Thinking State */}
              {busy && (
                <div className="edith-msg-in flex items-start gap-3 text-sm text-muted">
                  <EdithAvatar pose="thinking" className="mt-0.5 h-8 w-8 ring-violet/60" />
                  <div className="min-w-[220px] max-w-[82%] overflow-hidden rounded-2xl rounded-bl-sm border border-violet/35 bg-surface px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1">
                        <span className="typing-dot h-2 w-2 rounded-full bg-violet" />
                        <span className="typing-dot h-2 w-2 rounded-full bg-azure" />
                        <span className="typing-dot h-2 w-2 rounded-full bg-violet-mist" />
                      </span>
                      <span className="text-xs font-medium text-ink">{THINKING_PHRASES[thinkIndex]}</span>
                    </div>
                    <div className="relative mt-2.5 h-1 w-full overflow-hidden rounded-full bg-inset">
                      <span className="edith-shimmer absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-violet to-transparent" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <Composer
          value={draft}
          onChange={setDraft}
          onSend={() => send()}
          disabled={busy}
          listening={listening}
          onToggleMic={toggleMic}
        />
        <div className="flex justify-center gap-4 bg-midnight/90 pb-2 text-xs text-muted">
          <select aria-label="Chat and voice language" className="rounded bg-inset px-1.5 py-0.5 text-ink" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="en-IN">English</option><option value="te-IN">Telugu (తెలుగు)</option><option value="hi-IN">Hindi (हिन्दी)</option>
          </select>
          <label className="inline-flex items-center gap-1"><input type="checkbox" checked={speak} onChange={(e) => setSpeak(e.target.checked)} />Read replies aloud</label>
        </div>
      </section>

      {/* Right Persistent Living Companion Rail (desktop, visible during active conversations) */}
      {!isWelcome && (
        <aside className="edith-stage-in hidden w-[264px] shrink-0 flex-col justify-between border-l border-line bg-midnight/75 p-5 xl:flex">
          <div className="flex flex-col items-center text-center">
            <EdithCompanionStage
              pose={pose}
              sizeClass="h-48 w-48"
              onInteract={handleMascotTap}
            />
            <p className="mt-1 text-sm font-semibold text-ink">EDITH</p>
            <p
              key={statusLine}
              className="edith-msg-in mt-1 min-h-[32px] text-xs leading-4 text-violet-mist"
            >
              {statusLine}
            </p>
          </div>

          <div className="border-t border-line pt-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <Sparkles size={13} className="text-violet-mist" />
              Quick follow-ups
            </p>
            <div className="mt-2.5 flex flex-col gap-2">
              {QUICK_REPLIES.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy}
                  onClick={() => send(prompt)}
                  className="rounded-xl border border-line bg-surface/90 px-3 py-2 text-left text-xs font-medium text-body transition hover:border-violet/50 hover:bg-elevated hover:text-ink disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <p className="mt-4 text-[11px] leading-4 text-muted">
              {"Replies from Groq · Answers use your parking data"}
            </p>
          </div>
        </aside>
      )}
    </div>
  );
}
