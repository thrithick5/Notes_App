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
  googleId?: string | null;
  avatarUrl?: string | null;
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

const DEPARTMENTS = [
  "CSE", "IT", "ISE", "ECE", "EEE", "ETE",
  "MECH", "CIVIL", "CHEM", "AERO", "AUTO",
  "AIDS", "AIML", "BIO-TECH", "MINING",
  "TEXTILE", "AGRI", "ENV", "MARINE", "PETROLEUM",
];
const SUBJECTS_BY_DEPT: Record<string, string[]> = {
  CSE:      ["Data Structures", "Algorithms", "OS", "DBMS", "Computer Networks", "Compiler Design", "Machine Learning", "Software Engineering"],
  IT:       ["Web Technology", "DBMS", "Computer Networks", "Software Engineering", "Cloud Computing", "Cyber Security"],
  ISE:      ["Software Engineering", "Web Technology", "DBMS", "Data Mining", "Information Security", "Cloud Computing"],
  ECE:      ["Signals & Systems", "Digital Electronics", "VLSI Design", "Microprocessors", "Communication Systems", "Embedded Systems"],
  EEE:      ["Power Systems", "Electrical Machines", "Control Systems", "Power Electronics", "Circuit Analysis", "Renewable Energy"],
  ETE:      ["Telecommunications", "Signal Processing", "Microwave Engineering", "Optical Fiber", "Mobile Communications"],
  MECH:     ["Thermodynamics", "Fluid Mechanics", "Machine Design", "Manufacturing Processes", "Heat Transfer", "Robotics"],
  CIVIL:    ["Structural Analysis", "Fluid Mechanics", "Surveying", "Geotechnical Engineering", "Transportation Engineering", "Environmental Engineering"],
  CHEM:     ["Chemical Reaction Engineering", "Thermodynamics", "Mass Transfer", "Process Control", "Fluid Mechanics"],
  AERO:     ["Aerodynamics", "Flight Mechanics", "Aircraft Structures", "Propulsion", "Avionics"],
  AUTO:     ["Automotive Engineering", "IC Engines", "Vehicle Dynamics", "Transmission Systems", "CAD/CAM"],
  AIDS:     ["Machine Learning", "Deep Learning", "Data Analytics", "Big Data", "NLP", "Computer Vision"],
  AIML:     ["Artificial Intelligence", "Machine Learning", "Neural Networks", "Reinforcement Learning", "Computer Vision"],
  "BIO-TECH": ["Biochemistry", "Microbiology", "Genetic Engineering", "Bioprocess Technology", "Immunology"],
  MINING:   ["Mining Engineering", "Rock Mechanics", "Mine Ventilation", "Mineral Processing"],
  TEXTILE:  ["Textile Technology", "Fabric Science", "Textile Chemistry", "Spinning Technology"],
  AGRI:     ["Soil Science", "Crop Science", "Irrigation Engineering", "Farm Machinery", "Agricultural Economics"],
  ENV:      ["Environmental Engineering", "Waste Management", "Water Treatment", "Air Pollution Control"],
  MARINE:   ["Marine Engineering", "Naval Architecture", "Ship Propulsion", "Marine Hydrodynamics"],
  PETROLEUM:["Petroleum Engineering", "Reservoir Engineering", "Drilling Engineering", "Production Technology"],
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
          id: `sample_note_${idx++}`,
          title: `${subject} – Complete Notes Sem ${sem}`,
          subject,
          department: dept,
          semester: sem,
          fileType: idx % 3 === 0 ? "image" : "pdf",
          uploaderId: `sample_user_${idx % 5}`,
          uploaderName: ["Ananya K.", "Rohan M.", "Priya S.", "Vikram N.", "Meera J."][idx % 5],
          ratingAvg: parseFloat((3.5 + (idx * 0.07) % 1.4).toFixed(1)),
          ratingCount: 10 + (idx * 13) % 110,
          downloadsCount: 20 + (idx * 37) % 480,
          timestamp: new Date(now - idx * 3600 * 1000 * 12).toISOString(),
          size: `${(0.5 + (idx * 0.3) % 4.5).toFixed(1)} MB`,
          description: `Comprehensive ${subject} notes covering all important topics for Semester ${sem}. Includes diagrams, examples, and past paper solutions.`,
          tags: [dept, `Sem ${sem}`, subject],
        });
      }
    }
  }
  return notes;
}

const SAMPLE_NOTES = generateSampleNotes();

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

async function apiCall(path: string, options?: RequestInit) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

interface AppContextValue {
  user: User | null;
  notes: Note[];
  savedNotes: string[];
  downloadedNotes: string[];
  ratings: Rating[];
  login: (email: string, name: string, dept: string, sem: number, googleId?: string, avatarUrl?: string | null) => Promise<void>;
  logout: () => void;
  uploadNote: (note: Omit<Note, "id" | "uploaderId" | "uploaderName" | "ratingAvg" | "ratingCount" | "downloadsCount" | "timestamp">) => Promise<void>;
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
  const [dbNotes, setDbNotes] = useState<Note[]>([]);
  const [savedNotes, setSavedNotes] = useState<string[]>([]);
  const [downloadedNotes, setDownloadedNotes] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);

  const notes = [...dbNotes, ...SAMPLE_NOTES];

  useEffect(() => {
    AsyncStorage.multiGet(["user", "savedNotes", "downloadedNotes", "ratings"]).then((results) => {
      const [userEntry, savedEntry, downloadedEntry, ratingsEntry] = results;
      if (userEntry[1]) setUser(JSON.parse(userEntry[1]));
      if (savedEntry[1]) setSavedNotes(JSON.parse(savedEntry[1]));
      if (downloadedEntry[1]) setDownloadedNotes(JSON.parse(downloadedEntry[1]));
      if (ratingsEntry[1]) setRatings(JSON.parse(ratingsEntry[1]));
    });
    loadDbNotes();
  }, []);

  const loadDbNotes = async () => {
    const data = await apiCall("/notes");
    if (Array.isArray(data)) {
      const mapped: Note[] = data.map((n: any) => ({
        id: n.id,
        title: n.title,
        subject: n.subject,
        department: n.department,
        semester: n.semester,
        fileType: n.fileType ?? n.file_type ?? "pdf",
        uploaderId: n.uploaderId ?? n.uploader_id,
        uploaderName: n.uploaderName ?? n.uploader_name,
        ratingAvg: n.ratingAvg ?? n.rating_avg ?? 0,
        ratingCount: n.ratingCount ?? n.rating_count ?? 0,
        downloadsCount: n.downloadsCount ?? n.downloads_count ?? 0,
        timestamp: n.createdAt ?? n.created_at ?? new Date().toISOString(),
        size: n.size ?? "1 MB",
        description: n.description ?? "",
        tags: n.tags ?? [],
      }));
      setDbNotes(mapped);
    }
  };

  const login = useCallback(async (
    email: string,
    name: string,
    dept: string,
    sem: number,
    googleId?: string,
    avatarUrl?: string | null,
  ) => {
    const id = googleId
      ? `google_${googleId}`
      : `user_${email.replace(/[^a-zA-Z0-9]/g, "_")}`;

    const serverUser = await apiCall("/users/upsert", {
      method: "POST",
      body: JSON.stringify({ id, name, email, department: dept, semester: sem, googleId, avatarUrl }),
    });

    const newUser: User = serverUser
      ? {
          id: serverUser.id,
          name: serverUser.name,
          email: serverUser.email,
          department: serverUser.department ?? dept,
          semester: serverUser.semester ?? sem,
          isPremium: serverUser.isPremium ?? serverUser.is_premium ?? false,
          uploadsCount: serverUser.uploadsCount ?? serverUser.uploads_count ?? 0,
          downloadCount: serverUser.downloadCount ?? serverUser.download_count ?? 0,
          googleId: serverUser.googleId ?? serverUser.google_id,
          avatarUrl: serverUser.avatarUrl ?? serverUser.avatar_url,
        }
      : { id, name, email, department: dept, semester: sem, isPremium: false, uploadsCount: 0, downloadCount: 0, googleId, avatarUrl };

    setUser(newUser);
    await AsyncStorage.setItem("user", JSON.stringify(newUser));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    AsyncStorage.removeItem("user");
  }, []);

  const uploadNote = useCallback(async (note: Omit<Note, "id" | "uploaderId" | "uploaderName" | "ratingAvg" | "ratingCount" | "downloadsCount" | "timestamp">) => {
    if (!user) return;
    const id = `note_${user.id}_${Date.now()}`;
    const newNote: Note = {
      ...note,
      id,
      uploaderId: user.id,
      uploaderName: user.name,
      ratingAvg: 0,
      ratingCount: 0,
      downloadsCount: 0,
      timestamp: new Date().toISOString(),
    };

    setDbNotes((prev) => [newNote, ...prev]);
    setUser((prev) => prev ? { ...prev, uploadsCount: prev.uploadsCount + 1 } : prev);

    await apiCall("/notes", {
      method: "POST",
      body: JSON.stringify({
        id,
        title: note.title,
        subject: note.subject,
        department: note.department,
        semester: note.semester,
        fileType: note.fileType,
        uploaderId: user.id,
        uploaderName: user.name,
        size: note.size,
        description: note.description,
        tags: note.tags,
      }),
    });
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev };
      AsyncStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  }, [user]);

  const downloadNote = useCallback((noteId: string) => {
    if (downloadedNotes.includes(noteId)) return;
    const updated = [...downloadedNotes, noteId];
    setDownloadedNotes(updated);
    AsyncStorage.setItem("downloadedNotes", JSON.stringify(updated));
    setDbNotes((prev) => prev.map((n) => n.id === noteId ? { ...n, downloadsCount: n.downloadsCount + 1 } : n));
    setUser((prev) => {
      if (!prev) return prev;
      const u = { ...prev, downloadCount: prev.downloadCount + 1 };
      AsyncStorage.setItem("user", JSON.stringify(u));
      return u;
    });
    if (user) {
      apiCall(`/notes/${noteId}/download`, { method: "PATCH", body: JSON.stringify({ userId: user.id }) });
    }
  }, [downloadedNotes, user]);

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
    setDbNotes((prev) =>
      prev.map((n) => {
        if (n.id !== noteId) return n;
        const noteRatings = ratings.filter((r) => r.noteId === noteId && r.userId !== user.id);
        const allRatings = [...noteRatings, { userId: user.id, noteId, ratingValue: value }];
        const avg = allRatings.reduce((sum, r) => sum + r.ratingValue, 0) / allRatings.length;
        return { ...n, ratingAvg: parseFloat(avg.toFixed(1)), ratingCount: allRatings.length };
      })
    );
    apiCall(`/notes/${noteId}/rate`, { method: "POST", body: JSON.stringify({ userId: user.id, ratingValue: value }) });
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
      if (prev.id) apiCall(`/users/${prev.id}/premium`, { method: "PATCH" });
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
