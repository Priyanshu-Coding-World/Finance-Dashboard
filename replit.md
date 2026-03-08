# MindCare – AI Mental Health Support Chatbot

## Overview
A full-stack mental health chatbot web application built as a BCA final year project. Provides emotional support through rule-based AI responses, mood tracking, and positive affirmations.

## Architecture
- **Frontend**: React + TypeScript + Tailwind CSS + shadcn/ui components
- **Backend**: Node.js + Express.js (REST API)
- **Storage**: In-memory (MemStorage) — data is session-scoped
- **Routing**: wouter (client-side)
- **Data Fetching**: TanStack React Query

## Key Features
1. **Chat Interface** — WhatsApp/ChatGPT-style chat with message bubbles, typing animation, timestamps, and auto-scroll
2. **Keyword-Based Bot Responses** — Detects emotions (sad, stressed, anxious, lonely, happy, etc.) and replies with appropriate support messages
3. **Mood Tracker** — Log Happy / Neutral / Sad moods, stored with timestamp
4. **Positive Affirmations** — Randomly selected from 15 curated affirmations
5. **Wellness Tips** — Quick self-care tips in the sidebar
6. **Session Stats** — Live count of chat exchanges and logged moods

## API Routes
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/chat` | Process user message, return bot response |
| GET | `/api/messages` | Get full chat history |
| POST | `/api/mood` | Log a user mood |
| GET | `/api/moods` | Get mood history |
| GET | `/api/affirmation` | Get a random affirmation |

## File Structure
```
client/src/
  pages/chat.tsx        — Main chat page (all UI)
  App.tsx               — Root app + routing
  index.css             — Global styles / theme tokens

server/
  routes.ts             — API routes + chatbot logic
  storage.ts            — In-memory storage (IStorage interface)
  index.ts              — Express server entry

shared/
  schema.ts             — Drizzle schema: messages + moods tables
```

## Running
The "Start application" workflow runs `npm run dev` which starts both the Express backend and Vite dev server on port 5000.
