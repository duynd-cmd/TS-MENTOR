export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number; // index
  explanation: string;
}

export interface Task {
  id: string;
  description: string;
  completed: boolean;
  quiz?: Question; // The question generated for this task
  quizTaken?: boolean;
}

export interface DayPlan {
  day: number;
  tasks: Task[];
}

export interface WeekPlan {
  week: number;
  days: DayPlan[];
}

export interface StudyPlan {
  id: string;
  subject: string;
  duration: string;
  weeks: WeekPlan[];
  createdAt: number;
}

export interface Resource {
  id: string;
  title: string;
  type: 'video' | 'article' | 'exercise';
  url: string;
  authority: 'High' | 'Medium';
  description: string;
}

export interface Note {
  id: string;
  title: string;
  subject: string;
  content: string; // Markdown
  tags: string[];
  lastEdited: number;
}

export interface ChatSession {
  id: string;
  title: string;
  fileName?: string;
  documentContext: string; // Extracted text
  messages: {
    id: string;
    role: 'user' | 'model';
    text: string;
    timestamp: number;
  }[];
  createdAt: number;
  lastUpdated: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

// --- Social & Connect Features ---

export type FriendStatus = 'pending' | 'accepted' | 'blocked';

export interface FriendRequest {
  id: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  status: FriendStatus;
  timestamp: number;
}

export interface SharedItem {
  id: string;
  type: 'note' | 'plan' | 'scriba';
  title: string;
  content: any; // Snapshot of the content
  sharedByEmail: string;
  sharedByName: string;
  sharedAt: number;
}

export interface DirectMessage {
  id: string;
  fromEmail: string;
  toEmail: string;
  content: string;
  timestamp: number;
}

export interface UserProfile {
  email: string;
  name: string;
  grade: string;
  level: number;
  avatar?: string;
}

export interface UserMemory {
  name: string;
  grade: string;
  goals: string[];
  strengths: string[];
  weaknesses: string[];
  subjectsStudied: string[];
  pomodoroSessions: number;
  totalFocusTime: number; // minutes
  
  // Gamification Stats
  xp: number;
  level: number;
  questionsAnswered: number;
  questionsCorrect: number;
  
  // Rewards & Resources
  savedResources: Resource[];
  unlockedBadges: string[]; // e.g. "Novice Scholar", "Time Keeper"

  // Social Data
  friends: string[]; // List of emails
  friendRequests: FriendRequest[];
  sharedWithMe: SharedItem[];
  directMessages: DirectMessage[];
}

export enum ViewState {
  LANDING = 'LANDING',
  AUTH = 'AUTH',
  ONBOARDING = 'ONBOARDING',
  DASHBOARD = 'DASHBOARD',
  PLANNER = 'PLANNER',
  RESOURCES = 'RESOURCES',
  SCRIBA = 'SCRIBA',
  TIMER = 'TIMER',
  NOTES = 'NOTES',
  CONNECT = 'CONNECT',
  SETTINGS = 'SETTINGS'
}