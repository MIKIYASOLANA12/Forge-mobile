import type { BookCategory } from "./bookEngine";

export interface ScriptureItem {
  id: string;
  order: number;
  reference: string;
  theme: string;
  prayerFocus: string;
  status: "queued" | "done";
}

export interface AcademicTopic {
  id: string;
  unitTitle: string;
  title: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "MASTERED";
  confidence: number;
}

export interface AcademicSubject {
  id: string;
  key: "MATHEMATICS" | "PHYSICS" | "CHEMISTRY" | "BIOLOGY" | "ENGLISH" | "APTITUDE";
  name: string;
  targetMinutesPerDay: number;
  topics: AcademicTopic[];
}

export interface StudyBlock {
  id: string;
  subjectKey: string;
  subjectName: string;
  title: string;
  plannedMinutes: number;
  startTime?: string;
  completed: boolean;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  targetSets: number;
  targetReps: string;
  equipment: string;
  cue: string;
  isTimed?: boolean;
}

export interface WorkoutDaySplit {
  dayOfWeek: number;
  title: string;
  location: "HOME" | "GYM";
  targetBodyParts: string;
  isRecovery?: boolean;
  exercises: WorkoutExercise[];
}

export interface MealPreset {
  id: string;
  name: string;
  slot: "MORNING" | "MIDDAY" | "EVENING" | "SNACK";
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  itemsSummary: string;
}

export interface MealLogItem {
  id: string;
  slot: "MORNING" | "MIDDAY" | "EVENING" | "SNACK";
  title: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: BookCategory;
  status: "reading" | "queued" | "finished";
  currentPage: number;
  totalPages: number;
  goals: string;
}

export interface TakeawayItem {
  id: string;
  bookId: string;
  bookTitle: string;
  category: BookCategory;
  title: string;
  content: string;
  pageRef?: string;
  sectionRef?: string;
}

export interface CompanionChatItem {
  id: string;
  bookId: string;
  role: "user" | "assistant";
  content: string;
  citedRef?: string;
}

export interface TechMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface TechProject {
  id: string;
  name: string;
  stack: string;
  milestones: TechMilestone[];
}

export interface CodingBlock {
  id: string;
  projectName: string;
  title: string;
  minutes: number;
  focusTime: string;
  completed: boolean;
}

export interface ForgeAppState {
  serverUrl: string;
  authToken: string | null;
  userName: string;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  // Priority 1
  scriptures: ScriptureItem[];
  faithToday: { scriptureDone: boolean; prayerDone: boolean; reflection: string };
  // Priority 2
  subjects: AcademicSubject[];
  studyBlocks: StudyBlock[];
  // Priority 3
  workoutSplit: WorkoutDaySplit[];
  assignedDayOfWeek: number;
  completedExerciseIds: string[];
  workoutCompletedToday: boolean;
  // Priority 4
  calorieTarget: number;
  proteinTarget: number;
  hydrationTargetMl: number;
  hydrationMl: number;
  mealPresets: MealPreset[];
  mealsToday: MealLogItem[];
  // Priority 5
  books: BookItem[];
  takeaways: TakeawayItem[];
  companionMessages: CompanionChatItem[];
  // Priority 6
  techProjects: TechProject[];
  codingBlocks: CodingBlock[];
  // Consistency history
  dailyScores: Record<string, number>;
}
