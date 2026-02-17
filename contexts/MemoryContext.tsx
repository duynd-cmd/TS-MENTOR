import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserMemory, Note, StudyPlan, ViewState, Task, Resource, ChatSession, UserProfile, FriendRequest, SharedItem, DirectMessage } from '../types';

interface MemoryContextType {
  memory: UserMemory;
  updateMemory: (updates: Partial<UserMemory>) => void;
  view: ViewState;
  setView: (view: ViewState) => void;
  activePlan: StudyPlan | null;
  setActivePlan: (plan: StudyPlan | null) => void;
  completeTask: (weekIndex: number, dayIndex: number, taskId: string, xpGained: number, isCorrect?: boolean) => void;
  
  notes: Note[];
  addNote: (note: Note) => void;
  updateNote: (id: string, content: string) => void;
  deleteNote: (id: string) => void;

  // Scriba Sessions (Like Notes)
  chatSessions: ChatSession[];
  addChatSession: (session: ChatSession) => void;
  updateChatSession: (id: string, updates: Partial<ChatSession>) => void;
  deleteChatSession: (id: string) => void;
  
  // Resource Management
  saveResource: (resource: Resource) => void;
  removeResource: (resourceId: string) => void;

  // Social & Connect
  searchUsers: (query: string) => UserProfile[];
  sendFriendRequest: (toEmail: string) => boolean;
  acceptFriendRequest: (requestId: string) => void;
  rejectFriendRequest: (requestId: string) => void;
  shareContent: (type: 'note' | 'plan' | 'scriba', item: any, toEmail: string) => void;
  sendDirectMessage: (toEmail: string, content: string) => void;
  refreshSocialData: () => void; // Poll for changes

  apiKey: string | null;
  setApiKey: (key: string) => void;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => void;
  currentUserEmail: string | null;
}

// STRICT ZERO INITIALIZATION
const defaultMemory: UserMemory = {
  name: 'Học sinh',
  grade: '',
  goals: [],
  strengths: [],
  weaknesses: [],
  subjectsStudied: [],
  pomodoroSessions: 0,
  totalFocusTime: 0,
  xp: 0,
  level: 1,
  questionsAnswered: 0,
  questionsCorrect: 0,
  savedResources: [],
  unlockedBadges: ['Học viên Mới'],
  friends: [],
  friendRequests: [],
  sharedWithMe: [],
  directMessages: []
};

// Rewards System Configuration
const LEVEL_THRESHOLDS = 100; // XP needed per level
const BADGES: Record<number, string> = {
  1: 'Học viên Mới',
  3: 'Nhà Nghiên cứu Đồng',
  5: 'Học giả Bạc',
  10: 'Triết gia Vàng',
  20: 'Đại kiện tướng Tri thức'
};

const MemoryContext = createContext<MemoryContextType | undefined>(undefined);

export const MemoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  
  const [memory, setMemoryState] = useState<UserMemory>(defaultMemory);
  const [view, setView] = useState<ViewState>(ViewState.LANDING);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activePlan, setActivePlan] = useState<StudyPlan | null>(null);
  
  // Persistent Arrays
  const [notes, setNotes] = useState<Note[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);

  const [apiKey, setApiKeyState] = useState<string | null>(() => {
    return process.env.API_KEY || localStorage.getItem('gemini_api_key') || 'AIzaSyDNSH2fFi4d74NSA4gvwBHyeC1c4iNmKoQ';
  });

  // --- Database Helper (LocalStorage) ---
  const getUsersDB = () => {
    const db = localStorage.getItem('mind_mentor_users');
    return db ? JSON.parse(db) : {};
  };

  const saveToUserDB = (email: string, userData: any) => {
    const db = getUsersDB();
    db[email] = { ...db[email], ...userData };
    localStorage.setItem('mind_mentor_users', JSON.stringify(db));
  };

  // --- Social Helper Functions (Simulating Backend) ---
  const refreshSocialData = () => {
    if (!currentUserEmail) return;
    const db = getUsersDB();
    const user = db[currentUserEmail];
    if (user && user.memory) {
       // Only update social fields to avoid overwriting local state for other things
       setMemoryState(prev => ({
         ...prev,
         friends: user.memory.friends || [],
         friendRequests: user.memory.friendRequests || [],
         sharedWithMe: user.memory.sharedWithMe || [],
         directMessages: user.memory.directMessages || []
       }));
    }
  };

  const searchUsers = (query: string): UserProfile[] => {
    if (!query) return [];
    const db = getUsersDB();
    return Object.values(db)
      .filter((u: any) => 
        u.email !== currentUserEmail && // Exclude self
        (u.name.toLowerCase().includes(query.toLowerCase()) || u.email.includes(query.toLowerCase()))
      )
      .map((u: any) => ({
        email: u.email,
        name: u.name,
        grade: u.memory.grade,
        level: u.memory.level || 1
      }));
  };

  const sendFriendRequest = (toEmail: string): boolean => {
    if (!currentUserEmail) return false;
    const db = getUsersDB();
    
    // Check if user exists
    if (!db[toEmail]) return false;
    
    // Check if already friends or requested
    const targetUser = db[toEmail];
    const existingReq = targetUser.memory.friendRequests?.find((r: FriendRequest) => r.fromEmail === currentUserEmail);
    const isFriend = targetUser.memory.friends?.includes(currentUserEmail);

    if (existingReq || isFriend) return false;

    // Create Request
    const newReq: FriendRequest = {
      id: Date.now().toString(),
      fromEmail: currentUserEmail,
      fromName: memory.name,
      toEmail,
      status: 'pending',
      timestamp: Date.now()
    };

    // Update Target DB
    targetUser.memory.friendRequests = [...(targetUser.memory.friendRequests || []), newReq];
    saveToUserDB(toEmail, { memory: targetUser.memory });
    
    return true;
  };

  const acceptFriendRequest = (requestId: string) => {
    if (!currentUserEmail) return;
    const db = getUsersDB();
    const myUser = db[currentUserEmail];
    
    const req = myUser.memory.friendRequests.find((r: FriendRequest) => r.id === requestId);
    if (!req) return;

    // Add to my friends
    myUser.memory.friends = [...(myUser.memory.friends || []), req.fromEmail];
    // Remove request
    myUser.memory.friendRequests = myUser.memory.friendRequests.filter((r: FriendRequest) => r.id !== requestId);
    
    // Add me to their friends
    const senderUser = db[req.fromEmail];
    if (senderUser) {
      senderUser.memory.friends = [...(senderUser.memory.friends || []), currentUserEmail];
      saveToUserDB(req.fromEmail, { memory: senderUser.memory });
    }

    saveToUserDB(currentUserEmail, { memory: myUser.memory });
    refreshSocialData();
  };

  const rejectFriendRequest = (requestId: string) => {
    if (!currentUserEmail) return;
    const db = getUsersDB();
    const myUser = db[currentUserEmail];
    myUser.memory.friendRequests = myUser.memory.friendRequests.filter((r: FriendRequest) => r.id !== requestId);
    saveToUserDB(currentUserEmail, { memory: myUser.memory });
    refreshSocialData();
  };

  const shareContent = (type: 'note' | 'plan' | 'scriba', item: any, toEmail: string) => {
    if (!currentUserEmail) return;
    const db = getUsersDB();
    const targetUser = db[toEmail];
    if (!targetUser) return;

    const newItem: SharedItem = {
      id: Date.now().toString(),
      type,
      title: item.title || item.subject || 'Shared Content',
      content: item, // Snapshot copy
      sharedByEmail: currentUserEmail,
      sharedByName: memory.name,
      sharedAt: Date.now()
    };

    targetUser.memory.sharedWithMe = [...(targetUser.memory.sharedWithMe || []), newItem];
    saveToUserDB(toEmail, { memory: targetUser.memory });
  };

  const sendDirectMessage = (toEmail: string, content: string) => {
    if (!currentUserEmail) return;
    const db = getUsersDB();
    
    const sender = db[currentUserEmail];
    const receiver = db[toEmail];
    
    if (!sender || !receiver) return;

    const msg: DirectMessage = {
      id: Date.now().toString(),
      fromEmail: currentUserEmail,
      toEmail,
      content,
      timestamp: Date.now()
    };

    // Update sender
    sender.memory.directMessages = [...(sender.memory.directMessages || []), msg];
    
    // Update receiver
    receiver.memory.directMessages = [...(receiver.memory.directMessages || []), msg];
    
    saveToUserDB(currentUserEmail, { memory: sender.memory });
    saveToUserDB(toEmail, { memory: receiver.memory });
    
    // Update local state immediately
    setMemoryState(prev => ({
        ...prev,
        directMessages: [...(prev.directMessages || []), msg]
    }));
  };

  // --- Sync State to LocalStorage on Change ---
  useEffect(() => {
    if (currentUserEmail) {
      saveToUserDB(currentUserEmail, { memory });
    }
  }, [memory, currentUserEmail]);

  useEffect(() => {
    if (currentUserEmail) {
      saveToUserDB(currentUserEmail, { notes });
    }
  }, [notes, currentUserEmail]);

  useEffect(() => {
    if (currentUserEmail) {
      saveToUserDB(currentUserEmail, { chatSessions });
    }
  }, [chatSessions, currentUserEmail]);

  useEffect(() => {
    if (currentUserEmail) {
      saveToUserDB(currentUserEmail, { activePlan });
    }
  }, [activePlan, currentUserEmail]);

  const setApiKey = (key: string) => {
    setApiKeyState(key);
    localStorage.setItem('gemini_api_key', key);
  };

  const updateMemory = (updates: Partial<UserMemory>) => {
    setMemoryState(prev => ({ ...prev, ...updates }));
  };

  const signup = async (email: string, password: string, name: string): Promise<boolean> => {
    const db = getUsersDB();
    if (db[email]) {
      return false; // User already exists
    }

    // Create new user with STRICT DEFAULT MEMORY
    const newUser = {
      email,
      password,
      name,
      memory: { ...defaultMemory, name }, // Ensure clean slate
      notes: [],
      chatSessions: [],
      activePlan: null
    };

    // Save to DB
    db[email] = newUser;
    localStorage.setItem('mind_mentor_users', JSON.stringify(db));

    // Auto login
    setCurrentUserEmail(email);
    setMemoryState(newUser.memory);
    setNotes([]);
    setChatSessions([]);
    setActivePlan(null);
    setIsAuthenticated(true);
    return true;
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    const db = getUsersDB();
    const user = db[email];
    
    if (user && user.password === password) {
      setCurrentUserEmail(email);
      // Fallback to defaultMemory if properties are missing in old data
      setMemoryState({ ...defaultMemory, ...user.memory }); 
      setNotes(user.notes || []);
      setChatSessions(user.chatSessions || []);
      setActivePlan(user.activePlan || null);
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUserEmail(null);
    setMemoryState(defaultMemory);
    setNotes([]);
    setChatSessions([]);
    setActivePlan(null);
    setView(ViewState.LANDING);
  };

  // --- Resource Logic ---
  const saveResource = (resource: Resource) => {
    setMemoryState(prev => {
      // Prevent duplicates
      if (prev.savedResources.some(r => r.id === resource.id)) return prev;
      return { ...prev, savedResources: [...prev.savedResources, resource] };
    });
  };

  const removeResource = (resourceId: string) => {
    setMemoryState(prev => ({
      ...prev,
      savedResources: prev.savedResources.filter(r => r.id !== resourceId)
    }));
  };

  // --- Task & Leveling Logic ---
  const completeTask = (weekIndex: number, dayIndex: number, taskId: string, xpGained: number, isCorrect?: boolean) => {
    if (!activePlan) return;

    const newPlan = { ...activePlan };
    const task = newPlan.weeks[weekIndex].days[dayIndex].tasks.find(t => t.id === taskId);
    
    if (task) {
      task.completed = true;
      task.quizTaken = true;
      setActivePlan(newPlan);

      // Update Memory Stats
      setMemoryState(prev => {
        const newXp = prev.xp + xpGained;
        let newLevel = prev.level;
        let unlockedBadges = [...(prev.unlockedBadges || [])];
        
        // Calculate Level based on threshold
        const calculatedLevel = Math.floor(newXp / LEVEL_THRESHOLDS) + 1;

        if (calculatedLevel > newLevel) {
          newLevel = calculatedLevel;
          // Check for rewards
          const newBadge = BADGES[newLevel];
          if (newBadge && !unlockedBadges.includes(newBadge)) {
            unlockedBadges.push(newBadge);
            alert(`🎉 Chúc mừng! Bạn đã đạt Cấp độ ${newLevel} và nhận danh hiệu: ${newBadge}`);
          }
        }

        return {
          ...prev,
          xp: newXp,
          level: newLevel,
          unlockedBadges,
          questionsAnswered: isCorrect !== undefined ? prev.questionsAnswered + 1 : prev.questionsAnswered,
          questionsCorrect: isCorrect ? prev.questionsCorrect + 1 : prev.questionsCorrect
        };
      });
    }
  };

  // --- Note Logic ---
  const addNote = (note: Note) => {
    setNotes(prev => [note, ...prev]);
  };

  const updateNote = (id: string, content: string) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, content, lastEdited: Date.now() } : n));
  };

  const deleteNote = (id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id));
  };

  // --- Scriba Session Logic ---
  const addChatSession = (session: ChatSession) => {
    setChatSessions(prev => [session, ...prev]);
  };

  const updateChatSession = (id: string, updates: Partial<ChatSession>) => {
    setChatSessions(prev => prev.map(s => s.id === id ? { ...s, ...updates, lastUpdated: Date.now() } : s));
  };

  const deleteChatSession = (id: string) => {
    setChatSessions(prev => prev.filter(s => s.id !== id));
  };

  return (
    <MemoryContext.Provider value={{
      memory,
      updateMemory,
      view,
      setView,
      activePlan,
      setActivePlan,
      completeTask,
      
      notes,
      addNote,
      updateNote,
      deleteNote,
      
      chatSessions,
      addChatSession,
      updateChatSession,
      deleteChatSession,

      saveResource,
      removeResource,

      // Social
      searchUsers,
      sendFriendRequest,
      acceptFriendRequest,
      rejectFriendRequest,
      shareContent,
      sendDirectMessage,
      refreshSocialData,
      currentUserEmail,

      apiKey,
      setApiKey,
      isAuthenticated,
      login,
      signup,
      logout
    }}>
      {children}
    </MemoryContext.Provider>
  );
};

export const useMemory = () => {
  const context = useContext(MemoryContext);
  if (!context) throw new Error("useMemory must be used within a MemoryProvider");
  return context;
};