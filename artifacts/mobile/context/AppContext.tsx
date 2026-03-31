import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface User {
  id: string;
  name: string;
  email: string;
  department: string;
  semester: number;
  isPremium: boolean;
  uploadsCount: number;
  downloadCount: number;
}

export interface Note {
  id: string;
  title: string;
  subject: string;
  department: string;
  semester: number;
  fileType: "pdf" | "image";
  uploaderId: string;
  uploaderName: string;
  ratingAvg: number;
  ratingCount: number;
  downloadsCount: number;
  timestamp: string;
  size: string;
  description: string;
  tags: string[];
}

export interface Rating {
  userId: string;
  noteId: string;
  ratingValue: number;
}

const DEPARTMENTS = ["CSE", "ISE", "ECE", "MECH", "CIVIL", "EEE", "BCA", "MBA"];
const SUBJECTS_BY_DEPT: Record<string, string[]> = {
  CSE: ["Data Structures", "Algorithms", "OS", "DBMS", "CN", "Compiler Design", "Machine Learning"],
  ISE: ["Software Engineering", "Web Technology", "DBMS", "CN", "Data Mining"],
  ECE: ["Signals & Systems", "Digital Electronics", "VLSI", "Microprocessors", "Communication"],
  MECH: ["Thermodynamics", "Fluid Mechanics", "Machine Design", "Manufacturing"],
  CIVIL: ["Structural Analysis", "Fluid Mechanics", "Surveying", "Geotechnical"],
  EEE: ["Power Systems", "Electrical Machines", "Control Systems", "Power Electronics"],
  BCA: ["Programming Fundamentals", "Web Development", "DBMS", "Computer Networks"],
  MBA: ["Financial Management", "Marketing", "HR Management", "Business Strategy"],
};

function generateSampleNotes(): Note[] {
  const now = Date.now();
  const notes: Note[] = [];
  let idx = 0;
  for (const dept of DEPARTMENTS) {
    const subjects = SUBJECTS_BY_DEPT[dept] ?? [];
    for (let sem = 1; sem <= 4; sem++) {
      for (const subject of subjects.slice(0, 3)) {
        notes.push({
          id: `note_${idx++}`,
          title: `${subject} – Complete Notes Sem ${sem}`,
          subject,
          department: dept,
          semester: sem,
          fileType: idx % 3 === 0 ? "image" : "pdf",
          uploaderId: `user_${idx % 5}`,
          uploaderName: ["Ananya K.", "Rohan M.", "Priya S.", "Vikram N.", "Meera J."][idx % 5],
          ratingAvg: parseFloat((3.5 + Math.random() * 1.4).toFixed(1)),
          ratingCount: Math.floor(10 + Math.random() * 120),
          downloadsCount: Math.floor(20 + Math.random() * 500),
          timestamp: new Date(now - idx * 3600 * 1000 * 12).toISOString(),
          size: `${(0.5 + Math.random() * 5).toFixed(1)} MB`,
          description: `Comprehensive ${subject} notes covering all important topics for Semester ${sem}. Includes diagrams, examples, and past paper solutions.`,
          tags: [dept, `Sem ${sem}`, subject],
        });
      }
    }
  }
  return notes;
}

const SAMPLE_NOTES = generateSampleNotes();

interface AppContextValue {
  user: User | null;
  notes: Note[];
  savedNotes: string[];
  downloadedNotes: string[];
  ratings: Rating[];
  login: (email: string, name: string, dept: string, sem: number) => Promise<void>;
  logout: () => void;
  uploadNote: (note: Omit<Note, "id" | "uploaderId" | "uploaderName" | "ratingAvg" | "ratingCount" | "downloadsCount" | "timestamp">) => void;
  downloadNote: (noteId: string) => void;
  toggleSave: (noteId: string) => void;
  rateNote: (noteId: string, value: number) => void;
  getUserRating: (noteId: string) => number;
  upgradeToPremium: () => void;
  departments: string[];
  subjectsByDept: Record<string, string[]>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [notes, setNotes] = useState<Note[]>(SAMPLE_NOTES);
  const [savedNotes, setSavedNotes] = useState<string[]>([]);
  const [downloadedNotes, setDownloadedNotes] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);

  useEffect(() => {
    AsyncStorage.multiGet(["user", "savedNotes", "downloadedNotes", "ratings"]).then((results) => {
      const [userEntry, savedEntry, downloadedEntry, ratingsEntry] = results;
      if (userEntry[1]) setUser(JSON.parse(userEntry[1]));
      if (savedEntry[1]) setSavedNotes(JSON.parse(savedEntry[1]));
      if (downloadedEntry[1]) setDownloadedNotes(JSON.parse(downloadedEntry[1]));
      if (ratingsEntry[1]) setRatings(JSON.parse(ratingsEntry[1]));
    });
  }, []);

  const login = useCallback(async (email: string, name: string, dept: string, sem: number) => {
    const newUser: User = {
      id: `user_${Date.now()}`,
      name,
      email,
      department: dept,
      semester: sem,
      isPremium: false,
      uploadsCount: 0,
      downloadCount: 0,
    };
    setUser(newUser);
    await AsyncStorage.setItem("user", JSON.stringify(newUser));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    AsyncStorage.removeItem("user");
  }, []);

  const uploadNote = useCallback((note: Omit<Note, "id" | "uploaderId" | "uploaderName" | "ratingAvg" | "ratingCount" | "downloadsCount" | "timestamp">) => {
    if (!user) return;
    const newNote: Note = {
      ...note,
      id: `note_user_${Date.now()}`,
      uploaderId: user.id,
      uploaderName: user.name,
      ratingAvg: 0,
      ratingCount: 0,
      downloadsCount: 0,
      timestamp: new Date().toISOString(),
    };
    setNotes((prev) => [newNote, ...prev]);
    setUser((prev) => prev ? { ...prev, uploadsCount: prev.uploadsCount + 1 } : prev);
  }, [user]);

  const downloadNote = useCallback((noteId: string) => {
    if (downloadedNotes.includes(noteId)) return;
    const updated = [...downloadedNotes, noteId];
    setDownloadedNotes(updated);
    AsyncStorage.setItem("downloadedNotes", JSON.stringify(updated));
    setNotes((prev) => prev.map((n) => n.id === noteId ? { ...n, downloadsCount: n.downloadsCount + 1 } : n));
    setUser((prev) => prev ? { ...prev, downloadCount: prev.downloadCount + 1 } : prev);
  }, [downloadedNotes]);

  const toggleSave = useCallback((noteId: string) => {
    setSavedNotes((prev) => {
      const updated = prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId];
      AsyncStorage.setItem("savedNotes", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const rateNote = useCallback((noteId: string, value: number) => {
    if (!user) return;
    setRatings((prev) => {
      const existing = prev.find((r) => r.noteId === noteId && r.userId === user.id);
      const updated = existing
        ? prev.map((r) => r.noteId === noteId && r.userId === user.id ? { ...r, ratingValue: value } : r)
        : [...prev, { userId: user.id, noteId, ratingValue: value }];
      AsyncStorage.setItem("ratings", JSON.stringify(updated));
      return updated;
    });
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== noteId) return n;
        const noteRatings = ratings.filter((r) => r.noteId === noteId && r.userId !== user.id);
        const allRatings = [...noteRatings, { userId: user.id, noteId, ratingValue: value }];
        const avg = allRatings.reduce((sum, r) => sum + r.ratingValue, 0) / allRatings.length;
        return { ...n, ratingAvg: parseFloat(avg.toFixed(1)), ratingCount: allRatings.length };
      })
    );
  }, [user, ratings]);

  const getUserRating = useCallback((noteId: string) => {
    if (!user) return 0;
    return ratings.find((r) => r.noteId === noteId && r.userId === user.id)?.ratingValue ?? 0;
  }, [user, ratings]);

  const upgradeToPremium = useCallback(() => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, isPremium: true };
      AsyncStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AppContext.Provider value={{
      user, notes, savedNotes, downloadedNotes, ratings,
      login, logout, uploadNote, downloadNote, toggleSave,
      rateNote, getUserRating, upgradeToPremium,
      departments: DEPARTMENTS,
      subjectsByDept: SUBJECTS_BY_DEPT,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
