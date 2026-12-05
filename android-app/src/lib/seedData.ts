import { getAddisNowParts } from "./ethiopianTime";
import type { ForgeAppState } from "./types";

export function createInitialForgeState(): ForgeAppState {
  const now = getAddisNowParts();

  return {
    serverUrl: "http://10.0.2.2:3000",
    authToken: null,
    userName: "Mikiyas",
    totalXp: 120,
    currentStreak: 3,
    longestStreak: 7,

    scriptures: [
      {
        id: "sc-1",
        order: 1,
        reference: "Proverbs 3:1–12",
        theme: "Wisdom & Trust",
        prayerFocus: "Clarity and steadiness before starting today's work.",
        status: "queued",
      },
      {
        id: "sc-2",
        order: 2,
        reference: "Psalm 1:1–6",
        theme: "Grounded Routine",
        prayerFocus: "Consistency over distraction.",
        status: "queued",
      },
      {
        id: "sc-3",
        order: 3,
        reference: "Philippians 4:4–13",
        theme: "Peace & Endurance",
        prayerFocus: "Calm confidence in Grade 12 exam prep.",
        status: "queued",
      },
    ],
    faithToday: { scriptureDone: false, prayerDone: false, reflection: "" },

    subjects: [
      {
        id: "subj-math",
        key: "MATHEMATICS",
        name: "Mathematics",
        targetMinutesPerDay: 60,
        topics: [
          { id: "m1", unitTitle: "Unit 1: Sequence & Series", title: "Arithmetic & Geometric Progressions", status: "IN_PROGRESS", confidence: 3 },
          { id: "m2", unitTitle: "Unit 2: Calculus", title: "Limits, Continuity & Derivatives", status: "NOT_STARTED", confidence: 2 },
          { id: "m3", unitTitle: "Unit 3: Integration", title: "Definite Integrals & Area Under Curves", status: "NOT_STARTED", confidence: 1 },
        ],
      },
      {
        id: "subj-phys",
        key: "PHYSICS",
        name: "Physics",
        targetMinutesPerDay: 50,
        topics: [
          { id: "p1", unitTitle: "Unit 1: Mechanics", title: "Rotational Motion & Torque", status: "IN_PROGRESS", confidence: 3 },
          { id: "p2", unitTitle: "Unit 2: Electromagnetism", title: "Electrostatics & Gauss's Law", status: "NOT_STARTED", confidence: 2 },
        ],
      },
      {
        id: "subj-chem",
        key: "CHEMISTRY",
        name: "Chemistry",
        targetMinutesPerDay: 50,
        topics: [
          { id: "c1", unitTitle: "Unit 1: Acid-Base", title: "pH, Buffers & Equilibria", status: "IN_PROGRESS", confidence: 3 },
          { id: "c2", unitTitle: "Unit 2: Electrochemistry", title: "Redox & Galvanic Cells", status: "NOT_STARTED", confidence: 2 },
        ],
      },
      {
        id: "subj-bio",
        key: "BIOLOGY",
        name: "Biology",
        targetMinutesPerDay: 45,
        topics: [
          { id: "b1", unitTitle: "Unit 1: Energetics", title: "Cellular Respiration & Photosynthesis", status: "IN_PROGRESS", confidence: 3 },
          { id: "b2", unitTitle: "Unit 2: Genetics", title: "DNA Replication & Translation", status: "NOT_STARTED", confidence: 2 },
        ],
      },
      {
        id: "subj-eng",
        key: "ENGLISH",
        name: "English",
        targetMinutesPerDay: 30,
        topics: [
          { id: "e1", unitTitle: "Comprehension", title: "Inference & Main Idea Strategy", status: "IN_PROGRESS", confidence: 4 },
        ],
      },
      {
        id: "subj-apt",
        key: "APTITUDE",
        name: "Aptitude",
        targetMinutesPerDay: 30,
        topics: [
          { id: "a1", unitTitle: "Verbal & Quantitative", title: "Analogies, Syllogisms & Ratios", status: "IN_PROGRESS", confidence: 3 },
        ],
      },
    ],
    studyBlocks: [
      { id: "sb-1", subjectKey: "MATHEMATICS", subjectName: "Mathematics", title: "Sequence & Series Practice Set", plannedMinutes: 45, startTime: "13:30", completed: false },
      { id: "sb-2", subjectKey: "PHYSICS", subjectName: "Physics", title: "Rotational Torque Problems", plannedMinutes: 45, startTime: "15:00", completed: false },
    ],

    workoutSplit: [
      {
        dayOfWeek: 0,
        title: "Shoulders & Upper Back",
        location: "HOME",
        targetBodyParts: "Delts · Upper Back · Posture",
        exercises: [
          { id: "w0-1", name: "Pike Push-ups", targetSets: 3, targetReps: "8–12", equipment: "Bodyweight", cue: "Tuck elbows and lower crown forward." },
          { id: "w0-2", name: "Jar Lateral Raises", targetSets: 3, targetReps: "12–15", equipment: "5L Jar", cue: "Lead with elbows, 2s controlled descent." },
          { id: "w0-3", name: "Bent-Over Rows", targetSets: 3, targetReps: "12–15", equipment: "5L Jar / Pack", cue: "Flat spine, squeeze shoulder blades." },
          { id: "w0-4", name: "Superman Hold", targetSets: 3, targetReps: "30s", equipment: "Bodyweight", cue: "Steady breathing at peak contraction.", isTimed: true },
        ],
      },
      {
        dayOfWeek: 1,
        title: "Push — Chest & Triceps",
        location: "HOME",
        targetBodyParts: "Chest · Triceps · Core",
        exercises: [
          { id: "w1-1", name: "Standard Push-ups", targetSets: 4, targetReps: "12–20", equipment: "Bodyweight", cue: "45° elbow tuck, full range." },
          { id: "w1-2", name: "Feet-Elevated Push-ups", targetSets: 3, targetReps: "10–15", equipment: "Chair", cue: "Brace core and keep hips level." },
          { id: "w1-3", name: "Diamond Push-ups", targetSets: 3, targetReps: "8–12", equipment: "Bodyweight", cue: "Elbows close to ribs." },
          { id: "w1-4", name: "Plank Hold", targetSets: 3, targetReps: "45s", equipment: "Bodyweight", cue: "Squeeze glutes & 360° brace.", isTimed: true },
        ],
      },
      {
        dayOfWeek: 2,
        title: "Legs & Athletic Core",
        location: "HOME",
        targetBodyParts: "Quads · Glutes · Core",
        exercises: [
          { id: "w2-1", name: "Tempo Bodyweight Squats", targetSets: 4, targetReps: "15–20", equipment: "Bodyweight", cue: "3s descent, drive knees out." },
          { id: "w2-2", name: "Bulgarian Split Squats", targetSets: 3, targetReps: "10–12 / leg", equipment: "Chair", cue: "Steady balance, slight lean." },
          { id: "w2-3", name: "Leg Raises", targetSets: 3, targetReps: "12–15", equipment: "Bodyweight", cue: "Lower back pressed to floor." },
        ],
      },
      {
        dayOfWeek: 3,
        title: "Pull & Biceps Conditioning",
        location: "HOME",
        targetBodyParts: "Lats · Biceps · Grip",
        exercises: [
          { id: "w3-1", name: "Pull-ups / Inverted Rows", targetSets: 4, targetReps: "6–12", equipment: "Bar / Table", cue: "Chest toward bar, slow lower." },
          { id: "w3-2", name: "Loaded Pack Bicep Curls", targetSets: 3, targetReps: "12–15", equipment: "Backpack", cue: "Keep elbows pinned." },
          { id: "w3-3", name: "Dead Hang", targetSets: 3, targetReps: "35s", equipment: "Bar", cue: "Active shoulders, firm grip.", isTimed: true },
        ],
      },
      {
        dayOfWeek: 4,
        title: "Active Recovery & Mobility",
        location: "HOME",
        targetBodyParts: "Mobility · Zone 2 · Obliques",
        isRecovery: true,
        exercises: [
          { id: "w4-1", name: "Brisk Walk / Zone 2 Jog", targetSets: 1, targetReps: "25 min", equipment: "None", cue: "Conversational pace.", isTimed: true },
          { id: "w4-2", name: "Side Plank Hold", targetSets: 2, targetReps: "30s / side", equipment: "Mat", cue: "Hips high, straight alignment.", isTimed: true },
        ],
      },
      {
        dayOfWeek: 5,
        title: "Gym Upper Strength",
        location: "GYM",
        targetBodyParts: "Chest · Back · Arms",
        exercises: [
          { id: "w5-1", name: "Incline Press", targetSets: 4, targetReps: "8–10", equipment: "Gym", cue: "Control 2s down, explosive press." },
          { id: "w5-2", name: "Lat Pulldown", targetSets: 4, targetReps: "8–12", equipment: "Gym", cue: "Drive elbows down to hips." },
          { id: "w5-3", name: "Cable Seated Row", targetSets: 3, targetReps: "10–12", equipment: "Gym", cue: "Pause 1s at sternum." },
        ],
      },
      {
        dayOfWeek: 6,
        title: "Gym Lower & Conditioning",
        location: "GYM",
        targetBodyParts: "Legs · Posterior Chain · Core",
        exercises: [
          { id: "w6-1", name: "Back / Goblet Squat", targetSets: 4, targetReps: "8–10", equipment: "Gym", cue: "Hit parallel depth." },
          { id: "w6-2", name: "Romanian Deadlift", targetSets: 3, targetReps: "10–12", equipment: "Gym", cue: "Push hips back, bar close." },
          { id: "w6-3", name: "Hanging Leg Raises", targetSets: 3, targetReps: "12–15", equipment: "Gym", cue: "No swinging." },
        ],
      },
    ],
    assignedDayOfWeek: now.dayOfWeek,
    completedExerciseIds: [],
    workoutCompletedToday: false,

    calorieTarget: 2500,
    proteinTarget: 150,
    hydrationTargetMl: 3000,
    hydrationMl: 500,
    mealPresets: [
      { id: "mp-1", name: "3 Boiled Eggs + Oats & Banana", slot: "MORNING", calories: 560, protein: 28, carbs: 72, fat: 18, itemsSummary: "3 eggs, 80g oats, 1 banana" },
      { id: "mp-2", name: "Injera + Shiro + 2 Eggs", slot: "MIDDAY", calories: 710, protein: 34, carbs: 96, fat: 19, itemsSummary: "2 injera, shiro, 2 eggs" },
      { id: "mp-3", name: "Chicken Tibs + Injera", slot: "EVENING", calories: 760, protein: 52, carbs: 82, fat: 22, itemsSummary: "200g chicken, 2 injera" },
      { id: "mp-4", name: "Besso Shake + Peanut Butter", slot: "SNACK", calories: 410, protein: 16, carbs: 56, fat: 14, itemsSummary: "60g barley, 1 tbsp PB, milk" },
    ],
    mealsToday: [],

    books: [
      {
        id: "bk-1",
        title: "Atomic Habits",
        author: "James Clear",
        category: "Psychology",
        status: "reading",
        currentPage: 44,
        totalPages: 320,
        goals: "Build identity-based habits, habit stacking, and 1% compounding systems.",
      },
      {
        id: "bk-2",
        title: "The Personal MBA",
        author: "Josh Kaufman",
        category: "Business",
        status: "queued",
        currentPage: 0,
        totalPages: 496,
        goals: "Master the 5 pillars: Value Creation, Marketing, Sales, Delivery, and Finance.",
      },
      {
        id: "bk-3",
        title: "How to Win Friends and Influence People",
        author: "Dale Carnegie",
        category: "Communication",
        status: "queued",
        currentPage: 0,
        totalPages: 288,
        goals: "Active listening, genuine appreciation, and ethical persuasion.",
      },
    ],
    takeaways: [
      {
        id: "tk-1",
        bookId: "bk-1",
        bookTitle: "Atomic Habits",
        category: "Psychology",
        title: "Every action is a vote for identity",
        content: "Cast daily votes for becoming someone who never misses twice.",
        pageRef: "pp. 38–40",
        sectionRef: "Ch. 2",
      },
    ],
    companionMessages: [],

    techProjects: [
      {
        id: "tp-1",
        name: "FORGE Android Native App",
        stack: "Expo · React Native · TypeScript",
        milestones: [
          { id: "tm-1", title: "Navy/Blue/Gold theme & bottom tab shell", completed: true },
          { id: "tm-2", title: "Exam countdowns & study blocks", completed: true },
          { id: "tm-3", title: "PDF auto-categorizer & active recall quiz", completed: false },
        ],
      },
    ],
    codingBlocks: [
      {
        id: "cb-1",
        projectName: "FORGE Android Native App",
        title: "Mirror PC business logic & compile Android 11 APK",
        minutes: 45,
        focusTime: "19:30",
        completed: false,
      },
    ],

    dailyScores: {
      [now.cycleDateKey]: 25,
    },
  };
}
