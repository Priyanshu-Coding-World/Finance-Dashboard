import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { type Message, type Mood } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Send,
  Heart,
  Sparkles,
  Brain,
  SmilePlus,
  Minus,
  Frown,
  Smile,
  BarChart2,
  MessageCircle,
  Clock,
  RefreshCw,
} from "lucide-react";

// ─── Mood type helpers ──────────────────────────────────────────────────────

type MoodType = "happy" | "neutral" | "sad";

const MOOD_CONFIG: Record<
  MoodType,
  { label: string; icon: React.ElementType; color: string; bg: string; dotColor: string }
> = {
  happy: {
    label: "Happy",
    icon: Smile,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800",
    dotColor: "bg-emerald-500",
  },
  neutral: {
    label: "Neutral",
    icon: Minus,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800",
    dotColor: "bg-amber-400",
  },
  sad: {
    label: "Sad",
    icon: Frown,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-800",
    dotColor: "bg-blue-400",
  },
};

// ─── Typing Indicator ────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 mb-4" data-testid="typing-indicator">
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 border border-primary/20">
        <Brain className="w-4 h-4 text-primary" />
      </div>
      <div className="bg-card border border-card-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </div>
  );
}

// ─── Message Bubble ──────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: Message }) {
  const time = new Date(msg.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex flex-col gap-3 mb-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* User message — right side */}
      <div className="flex items-end gap-2 flex-row-reverse" data-testid={`msg-user-${msg.id}`}>
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 shadow-sm">
          <SmilePlus className="w-4 h-4 text-primary-foreground" />
        </div>
        <div className="max-w-[72%] flex flex-col items-end gap-1">
          <div className="bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-4 py-2.5 shadow-sm">
            <p className="text-sm leading-relaxed">{msg.userMessage}</p>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground/70">
            <Clock className="w-3 h-3" />
            <span className="text-xs">{time}</span>
          </div>
        </div>
      </div>

      {/* Bot response — left side */}
      <div className="flex items-end gap-2" data-testid={`msg-bot-${msg.id}`}>
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 border border-primary/20">
          <Brain className="w-4 h-4 text-primary" />
        </div>
        <div className="max-w-[72%] flex flex-col gap-1">
          <div className="bg-card border border-card-border rounded-2xl rounded-bl-sm px-4 py-2.5 shadow-sm">
            <p className="text-sm leading-relaxed text-card-foreground">{msg.botResponse}</p>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground/70 pl-1">
            <Clock className="w-3 h-3" />
            <span className="text-xs">{time}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Mood History Item ───────────────────────────────────────────────────────

function MoodHistoryItem({ mood }: { mood: Mood }) {
  const config = MOOD_CONFIG[mood.mood as MoodType];
  if (!config) return null;
  const Icon = config.icon;
  const time = new Date(mood.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div
      className={`flex items-center justify-between px-3 py-2 rounded-md border ${config.bg} gap-2`}
      data-testid={`mood-item-${mood.id}`}
    >
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${config.dotColor}`} />
        <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${config.color}`} />
        <span className={`text-xs font-medium capitalize ${config.color}`}>{mood.mood}</span>
      </div>
      <span className="text-xs text-muted-foreground">{time}</span>
    </div>
  );
}

// ─── Main Chat Page ──────────────────────────────────────────────────────────

export default function ChatPage() {
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [affirmation, setAffirmation] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const qc = useQueryClient();
  const { toast } = useToast();

  // Load chat history
  const { data: messages = [], isLoading: msgsLoading } = useQuery<Message[]>({
    queryKey: ["/api/messages"],
  });

  // Load mood history
  const { data: moodHistory = [] } = useQuery<Mood[]>({
    queryKey: ["/api/moods"],
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isTyping]);

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async (userMessage: string) => {
      setIsTyping(true);
      await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));
      const res = await apiRequest("POST", "/api/chat", { userMessage });
      return res.json() as Promise<Message>;
    },
    onSuccess: () => {
      setIsTyping(false);
      qc.invalidateQueries({ queryKey: ["/api/messages"] });
    },
    onError: () => {
      setIsTyping(false);
      toast({ title: "Error", description: "Could not send message. Please try again.", variant: "destructive" });
    },
  });

  // Log mood mutation
  const moodMutation = useMutation({
    mutationFn: async (mood: MoodType) => {
      const res = await apiRequest("POST", "/api/mood", { mood });
      return res.json() as Promise<Mood>;
    },
    onSuccess: (_, mood) => {
      setSelectedMood(mood);
      qc.invalidateQueries({ queryKey: ["/api/moods"] });
      toast({ title: "Mood logged", description: `Your ${mood} mood has been recorded.` });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not log mood.", variant: "destructive" });
    },
  });

  // Fetch affirmation
  const affirmationMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("GET", "/api/affirmation");
      return res.json() as Promise<{ affirmation: string }>;
    },
    onSuccess: (data) => {
      setAffirmation(data.affirmation);
    },
    onError: () => {
      toast({ title: "Error", description: "Could not fetch affirmation.", variant: "destructive" });
    },
  });

  const handleSend = () => {
    const text = input.trim();
    if (!text || sendMutation.isPending) return;
    setInput("");
    sendMutation.mutate(text);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const recentMoods = moodHistory.slice(-5).reverse();

  return (
    <div className="flex h-screen bg-background overflow-hidden">

      {/* ── Left: Chat panel ─────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0">

        {/* Chat header */}
        <header className="flex items-center gap-3 px-5 py-4 border-b bg-card/50 backdrop-blur-sm flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Brain className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold text-foreground text-base leading-tight">MindCare</h1>
            <p className="text-xs text-muted-foreground">AI Mental Health Support</p>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Online</span>
          </div>
        </header>

        {/* Messages scroll area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4" data-testid="chat-scroll-area">
          <div className="flex flex-col">

            {/* Welcome / empty state */}
            {messages.length === 0 && !msgsLoading && (
              <div className="flex flex-col items-center justify-center py-12 gap-4 text-center animate-in fade-in duration-500">
                <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <Heart className="w-8 h-8 text-primary" />
                </div>
                <div className="max-w-xs">
                  <h2 className="font-semibold text-foreground mb-1">Hello, I'm MindCare</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    I'm here to listen and support you. Share how you're feeling — whether it's stress, sadness, loneliness, or joy.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 justify-center mt-2">
                  {["I'm feeling stressed", "I'm a bit sad today", "I feel lonely", "I'm happy!"].map((s) => (
                    <button
                      key={s}
                      data-testid={`suggestion-${s}`}
                      onClick={() => { setInput(s); inputRef.current?.focus(); }}
                      className="text-xs px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover-elevate cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading skeleton */}
            {msgsLoading && (
              <div className="flex flex-col gap-4 py-4">
                {[1, 2].map((i) => (
                  <div key={i} className="flex items-end gap-2">
                    <div className="w-8 h-8 rounded-full bg-muted animate-pulse flex-shrink-0" />
                    <div className="h-10 rounded-2xl bg-muted animate-pulse" style={{ width: `${30 + i * 15}%` }} />
                  </div>
                ))}
              </div>
            )}

            {/* Rendered messages */}
            {messages.map((msg) => (
              <MessageBubble key={msg.id} msg={msg} />
            ))}

            {/* Typing indicator */}
            {isTyping && <TypingIndicator />}

          </div>
        </div>

        {/* Chat input */}
        <div className="border-t bg-card/50 backdrop-blur-sm px-4 py-3 flex-shrink-0">
          <div className="flex items-end gap-2">
            <Textarea
              ref={inputRef}
              data-testid="input-message"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Share how you're feeling… (Enter to send)"
              className="resize-none min-h-[44px] max-h-32 text-sm bg-background border-border focus-visible:ring-1 focus-visible:ring-primary"
              rows={1}
              disabled={sendMutation.isPending}
            />
            <Button
              data-testid="button-send"
              onClick={handleSend}
              disabled={!input.trim() || sendMutation.isPending}
              size="icon"
              className="flex-shrink-0 h-11 w-11"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground/60 mt-1.5">
            Press Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>

      {/* ── Right: Wellness sidebar ───────────────────────────────────── */}
      <aside className="w-72 border-l bg-card/30 flex flex-col flex-shrink-0 overflow-hidden">

        {/* Sidebar header */}
        <div className="px-4 py-4 border-b flex-shrink-0">
          <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-primary" />
            Wellness Tools
          </h2>
        </div>

        {/* Scrollable sidebar body */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 py-4 flex flex-col gap-5">

            {/* Mood Tracker */}
            <section data-testid="section-mood-tracker">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                How are you feeling?
              </h3>
              <div className="flex flex-col gap-2">
                {(Object.entries(MOOD_CONFIG) as [MoodType, typeof MOOD_CONFIG[MoodType]][]).map(
                  ([key, config]) => {
                    const Icon = config.icon;
                    const isSelected = selectedMood === key;
                    return (
                      <button
                        key={key}
                        data-testid={`button-mood-${key}`}
                        onClick={() => moodMutation.mutate(key)}
                        disabled={moodMutation.isPending}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-md border text-left transition-all duration-150 hover-elevate
                          ${isSelected
                            ? `${config.bg} ${config.color}`
                            : "border-border bg-background/50"
                          }`}
                      >
                        <Icon className={`w-4 h-4 flex-shrink-0 ${isSelected ? config.color : "text-muted-foreground"}`} />
                        <span className={`text-sm font-medium ${isSelected ? config.color : "text-foreground"}`}>
                          {config.label}
                        </span>
                        {isSelected && (
                          <span className={`ml-auto text-xs ${config.color}`}>Logged</span>
                        )}
                      </button>
                    );
                  }
                )}
              </div>
            </section>

            {/* Positive Affirmation */}
            <section data-testid="section-affirmation">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Positive Affirmation
              </h3>
              <div className="flex flex-col gap-3">
                {affirmation && (
                  <div
                    className="px-4 py-3 rounded-md bg-primary/5 border border-primary/20 animate-in fade-in slide-in-from-top-1 duration-300"
                    data-testid="text-affirmation"
                  >
                    <p className="text-sm leading-relaxed text-foreground italic">
                      "{affirmation}"
                    </p>
                  </div>
                )}
                <Button
                  data-testid="button-affirmation"
                  variant="outline"
                  size="sm"
                  onClick={() => affirmationMutation.mutate()}
                  disabled={affirmationMutation.isPending}
                  className="w-full gap-2"
                >
                  {affirmationMutation.isPending ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {affirmation ? "New Affirmation" : "Give me an affirmation"}
                </Button>
              </div>
            </section>

            {/* Mood History */}
            {recentMoods.length > 0 && (
              <section data-testid="section-mood-history">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                  <MessageCircle className="w-3.5 h-3.5" />
                  Recent Mood Log
                </h3>
                <div className="flex flex-col gap-1.5">
                  {recentMoods.map((mood) => (
                    <MoodHistoryItem key={mood.id} mood={mood} />
                  ))}
                </div>
              </section>
            )}

            {/* Session Stats */}
            {messages.length > 0 && (
              <section data-testid="section-stats">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Session Summary
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col items-center justify-center py-3 rounded-md bg-card border border-card-border gap-1">
                    <span className="text-xl font-bold text-foreground" data-testid="stat-messages">
                      {messages.length}
                    </span>
                    <span className="text-xs text-muted-foreground text-center leading-tight">Exchanges</span>
                  </div>
                  <div className="flex flex-col items-center justify-center py-3 rounded-md bg-card border border-card-border gap-1">
                    <span className="text-xl font-bold text-foreground" data-testid="stat-moods">
                      {moodHistory.length}
                    </span>
                    <span className="text-xs text-muted-foreground text-center leading-tight">Moods Logged</span>
                  </div>
                </div>
              </section>
            )}

            {/* Quick Wellness Tips */}
            <section data-testid="section-tips">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Quick Wellness Tips
              </h3>
              <div className="flex flex-col gap-2">
                {[
                  { label: "Box breathing: 4s in, 4s hold, 4s out" },
                  { label: "A 10-min walk can lift your mood" },
                  { label: "Stay hydrated — drink water regularly" },
                ].map(({ label }, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 px-3 py-2.5 rounded-md bg-background/50 border border-border"
                    data-testid={`tip-${i}`}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-primary/60 flex-shrink-0 mt-1.5" />
                    <p className="text-xs text-muted-foreground leading-relaxed">{label}</p>
                  </div>
                ))}
              </div>
            </section>

          </div>
        </div>

        {/* Disclaimer footer */}
        <div className="px-4 py-3 border-t bg-muted/30 flex-shrink-0">
          <p className="text-xs text-muted-foreground/70 leading-relaxed text-center">
            MindCare offers emotional support, not medical advice. For serious concerns, please consult a professional.
          </p>
        </div>
      </aside>
    </div>
  );
}
