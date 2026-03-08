import { type User, type InsertUser, type Message, type InsertMessage, type Mood, type InsertMood } from "@shared/schema";
import { randomUUID } from "crypto";

// Storage interface — defines all CRUD operations for the app
export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Message operations — stores chat history
  getMessages(): Promise<Message[]>;
  createMessage(msg: InsertMessage): Promise<Message>;

  // Mood operations — stores mood log entries
  getMoods(): Promise<Mood[]>;
  createMood(mood: InsertMood): Promise<Mood>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private messages: Map<string, Message>;
  private moods: Map<string, Mood>;

  constructor() {
    this.users = new Map();
    this.messages = new Map();
    this.moods = new Map();
  }

  // -- User methods --

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // -- Message methods --

  async getMessages(): Promise<Message[]> {
    return Array.from(this.messages.values()).sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
  }

  async createMessage(msg: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = { ...msg, id, timestamp: new Date() };
    this.messages.set(id, message);
    return message;
  }

  // -- Mood methods --

  async getMoods(): Promise<Mood[]> {
    return Array.from(this.moods.values()).sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
  }

  async createMood(moodData: InsertMood): Promise<Mood> {
    const id = randomUUID();
    const mood: Mood = { ...moodData, id, timestamp: new Date() };
    this.moods.set(id, mood);
    return mood;
  }
}

export const storage = new MemStorage();
