import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMessageSchema, insertMoodSchema } from "@shared/schema";

// ─── Chatbot Intelligence ────────────────────────────────────────────────────
// Rule-based keyword detection for emotional support responses

const KEYWORD_RESPONSES: Record<string, string[]> = {
  sad: [
    "I'm sorry you're feeling sad. Remember that emotions change with time, and it's completely okay to feel this way. Would you like to try a short breathing exercise to help you relax?",
    "I hear you — feeling sad is hard. You're not alone in this. Would you like to talk more about what's on your mind?",
  ],
  depressed: [
    "I'm really sorry you're going through this. Depression can feel overwhelming, but you've taken a brave step by talking about it. Please consider reaching out to a mental health professional — you deserve support.",
    "Feeling depressed is exhausting, and it takes strength to acknowledge it. I'm here to listen. What's been weighing on you?",
  ],
  stressed: [
    "Let's take a moment together. Try this: inhale slowly for 4 seconds, hold for 4 seconds, then exhale for 4 seconds. Repeat a few times — you'll notice a difference.",
    "Stress can feel overwhelming. Break things into smaller steps — one thing at a time. What's causing you the most stress right now?",
  ],
  stress: [
    "Let's try a calming breathing exercise. Inhale for 4 seconds, hold for 4 seconds, exhale for 4 seconds. Do this a few times and notice how your body relaxes.",
    "It's okay to feel stressed — life can be a lot. Let's talk through it. What's on your plate right now?",
  ],
  anxious: [
    "Anxiety can feel like a storm inside. Try grounding yourself: name 5 things you can see, 4 you can touch, 3 you can hear. This can help bring you back to the present.",
    "I understand the feeling — anxiety is tough. Remember that these feelings are temporary. Would you like to talk about what's making you anxious?",
  ],
  anxiety: [
    "Deep breaths can help when anxiety strikes. Inhale for 4 counts, hold for 4, exhale for 6. You've gotten through every anxious moment before — you can do this.",
    "Anxiety can be really hard to deal with. You're not alone. What's been triggering these feelings lately?",
  ],
  lonely: [
    "You are not alone — I'm here with you, and I'm listening. Loneliness can be painful, but reaching out like this is a meaningful first step. What's been making you feel disconnected?",
    "Feeling lonely happens to everyone at times. It doesn't mean you're unloved or unimportant. Would you like to talk about it?",
  ],
  alone: [
    "I'm here with you. You don't have to face things alone. What's been on your mind?",
  ],
  tired: [
    "It's okay to feel tired — your mind and body are telling you they need rest. Be gentle with yourself today. Have you been able to get enough sleep?",
    "Exhaustion — mental or physical — is a real challenge. Rest when you can, and remember that self-care isn't selfish.",
  ],
  exhausted: [
    "You sound really drained. Please take some time to rest and recharge — you matter and deserve care. Is there something specific wearing you out?",
  ],
  happy: [
    "That's wonderful to hear! Keep nurturing the things that bring you joy. What made you feel happy today?",
    "I'm so glad you're feeling happy! Positive energy is contagious — keep spreading it!",
  ],
  good: [
    "It's great that you're feeling good! Keep that momentum going. What's been going well for you?",
  ],
  great: [
    "Fantastic! Sounds like things are going well. Celebrate those positive moments — they matter!",
  ],
  angry: [
    "It's completely valid to feel angry. Take a few slow, deep breaths to cool down. Once you feel calmer, try to identify what triggered this feeling.",
    "Anger can be a powerful emotion. Give yourself a moment to breathe — then we can talk through what happened if you'd like.",
  ],
  frustrated: [
    "Frustration is tough to sit with. Take a step back if you can, breathe, and remind yourself that this moment will pass.",
  ],
  overwhelmed: [
    "Feeling overwhelmed is a sign you're carrying a lot. Let's slow down — what's the one most pressing thing right now? Taking it one step at a time can help.",
  ],
  hopeless: [
    "I hear you, and I want you to know that things can get better even when they feel impossible. Please consider talking to a counselor or trusted person in your life — you deserve support.",
  ],
  scared: [
    "Fear is a natural response, and it's okay to feel scared. Take a deep breath. What is it that's frightening you?",
  ],
};

// Finds the first matching emotional keyword in the user's message
function detectEmotion(text: string): string | null {
  const lower = text.toLowerCase();
  for (const keyword of Object.keys(KEYWORD_RESPONSES)) {
    if (lower.includes(keyword)) {
      return keyword;
    }
  }
  return null;
}

// Picks a random response from the keyword's response array
function getBotResponse(userMessage: string): string {
  const emotion = detectEmotion(userMessage);
  if (emotion && KEYWORD_RESPONSES[emotion]) {
    const responses = KEYWORD_RESPONSES[emotion];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  // Default fallback response when no keyword is detected
  const fallbacks = [
    "I'm here to listen. Tell me more about how you're feeling.",
    "Thank you for sharing. How are things going for you right now?",
    "I'm listening. What's on your mind today?",
    "That's interesting — tell me more. I'm here for you.",
  ];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

// ─── Positive Affirmations ────────────────────────────────────────────────────

const AFFIRMATIONS = [
  "You are stronger than you think.",
  "Every day is a new opportunity to grow.",
  "You deserve peace and happiness.",
  "Your feelings are valid and important.",
  "You have the power to create positive change.",
  "You are enough, exactly as you are.",
  "Small steps forward are still progress.",
  "You are worthy of love and kindness.",
  "Difficult roads often lead to beautiful destinations.",
  "Believe in yourself — you've overcome challenges before.",
  "Your presence makes the world a better place.",
  "It's okay to not be okay — healing takes time.",
  "You are capable of amazing things.",
  "Take a deep breath. You've got this.",
  "Every setback is a setup for a comeback.",
];

// ─── API Routes ──────────────────────────────────────────────────────────────

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // POST /api/chat — Process user message and return bot response
  app.post("/api/chat", async (req, res) => {
    try {
      const parsed = insertMessageSchema.safeParse({
        userMessage: req.body.userMessage,
        botResponse: "", // will be filled below
      });

      if (!parsed.success || !req.body.userMessage?.trim()) {
        return res.status(400).json({ error: "userMessage is required" });
      }

      const botResponse = getBotResponse(req.body.userMessage);

      const message = await storage.createMessage({
        userMessage: req.body.userMessage,
        botResponse,
      });

      return res.json(message);
    } catch (err) {
      console.error("Chat error:", err);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /api/messages — Retrieve full chat history
  app.get("/api/messages", async (_req, res) => {
    try {
      const messages = await storage.getMessages();
      return res.json(messages);
    } catch (err) {
      console.error("Get messages error:", err);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // POST /api/mood — Save a user mood entry
  app.post("/api/mood", async (req, res) => {
    try {
      const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
      const parsed = insertMoodSchema.safeParse({
        mood: req.body.mood,
        date: today,
      });

      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid mood data", details: parsed.error.flatten() });
      }

      const mood = await storage.createMood(parsed.data);
      return res.json(mood);
    } catch (err) {
      console.error("Mood error:", err);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /api/moods — Retrieve all mood history
  app.get("/api/moods", async (_req, res) => {
    try {
      const moods = await storage.getMoods();
      return res.json(moods);
    } catch (err) {
      console.error("Get moods error:", err);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /api/affirmation — Return a random positive affirmation
  app.get("/api/affirmation", async (_req, res) => {
    const affirmation = AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)];
    return res.json({ affirmation });
  });

  return httpServer;
}
