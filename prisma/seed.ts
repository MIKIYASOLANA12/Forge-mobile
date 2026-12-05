import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { getCurrentAddisDateKey } from "../src/lib/time/addisTime";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.FORGE_USER_EMAIL || "mikiyas@forge.local").toLowerCase().trim();
  const name = process.env.FORGE_USER_NAME || "Mikiyas";
  const password =
    process.env.FORGE_USER_PASSWORD ||
    process.env.FORGE_INITIAL_PASSWORD ||
    "forge2026";
  const todayKey = getCurrentAddisDateKey();

  // 1. User & Profile
  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name,
      passwordHash: hashPassword(password),
    },
    update: { name },
  });

  await prisma.userProfile.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      displayName: name,
      totalXp: 0,
      level: 1,
      currentStreak: 0,
      longestStreak: 0,
      wakeTime: "11:00",
      sleepTime: "23:00",
      calorieTarget: 2500,
      proteinTarget: 150,
      carbTarget: 300,
      fatTarget: 80,
      hydrationTargetMl: 3000,
    },
    update: {},
  });

  // 2. Priority 1: Faith & Spiritual Growth
  const scriptureCount = await prisma.scriptureItem.count();
  if (scriptureCount === 0) {
    await prisma.scriptureItem.createMany({
      data: [
        { order: 1, reference: "Proverbs 3:1–12", theme: "Wisdom & Trust", prayerFocus: "Guidance and discipline before starting today's work" },
        { order: 2, reference: "Psalm 1:1–6", theme: "Grounded Routine", prayerFocus: "Consistency and avoiding distractions" },
        { order: 3, reference: "Philippians 4:4–13", theme: "Peace & Endurance", prayerFocus: "Calm focus during exam preparation" },
        { order: 4, reference: "Joshua 1:1–9", theme: "Courage & Strength", prayerFocus: "Steadiness under pressure" },
        { order: 5, reference: "James 1:1–18", theme: "Perseverance", prayerFocus: "Patience in daily habits and learning" },
        { order: 6, reference: "Colossians 3:12–24", theme: "Excellence in Work", prayerFocus: "Serving wholeheartedly in every task" },
        { order: 7, reference: "Matthew 6:25–34", theme: "First Things First", prayerFocus: "Letting go of anxiety about tomorrow" },
      ],
    });
  }

  // 3. Priority 2: Academics (Grade 12 Core Subjects)
  const subjectsData = [
    {
      key: "MATHEMATICS",
      name: "Mathematics",
      icon: "sigma",
      priorityOrder: 1,
      targetMinutesPerDay: 60,
      topics: [
        { unitTitle: "Unit 1: Sequence & Series", title: "Arithmetic & Geometric Progressions", order: 1, status: "IN_PROGRESS", confidence: 3 },
        { unitTitle: "Unit 2: Calculus", title: "Limits, Continuity & Derivatives", order: 2, status: "NOT_STARTED", confidence: 2 },
        { unitTitle: "Unit 3: Integration", title: "Definite Integrals & Area Under Curves", order: 3, status: "NOT_STARTED", confidence: 1 },
        { unitTitle: "Unit 4: Vectors & Matrices", title: "Determinants & Systems of Equations", order: 4, status: "NOT_STARTED", confidence: 2 },
      ],
    },
    {
      key: "PHYSICS",
      name: "Physics",
      icon: "atom",
      priorityOrder: 2,
      targetMinutesPerDay: 50,
      topics: [
        { unitTitle: "Unit 1: Mechanics", title: "Rotational Motion & Torque", order: 1, status: "IN_PROGRESS", confidence: 3 },
        { unitTitle: "Unit 2: Electromagnetism", title: "Electrostatics & Gauss's Law", order: 2, status: "NOT_STARTED", confidence: 2 },
        { unitTitle: "Unit 3: Circuits", title: "DC Circuits, Kirchhoff's Rules & Capacitance", order: 3, status: "NOT_STARTED", confidence: 2 },
        { unitTitle: "Unit 4: Waves & Optics", title: "Interference, Diffraction & Snell's Law", order: 4, status: "NOT_STARTED", confidence: 2 },
      ],
    },
    {
      key: "CHEMISTRY",
      name: "Chemistry",
      icon: "flask",
      priorityOrder: 3,
      targetMinutesPerDay: 50,
      topics: [
        { unitTitle: "Unit 1: Solutions & Acid-Base", title: "pH, Buffers & Acid-Base Equilibria", order: 1, status: "IN_PROGRESS", confidence: 3 },
        { unitTitle: "Unit 2: Electrochemistry", title: "Redox Reactions & Galvanic Cells", order: 2, status: "NOT_STARTED", confidence: 2 },
        { unitTitle: "Unit 3: Chemical Kinetics", title: "Reaction Rates & Rate Laws", order: 3, status: "NOT_STARTED", confidence: 2 },
        { unitTitle: "Unit 4: Organic Chemistry", title: "Hydrocarbons, Alcohols & Esters", order: 4, status: "NOT_STARTED", confidence: 2 },
      ],
    },
    {
      key: "BIOLOGY",
      name: "Biology",
      icon: "dna",
      priorityOrder: 4,
      targetMinutesPerDay: 45,
      topics: [
        { unitTitle: "Unit 1: Cellular Energetics", title: "Cellular Respiration & Photosynthesis", order: 1, status: "IN_PROGRESS", confidence: 3 },
        { unitTitle: "Unit 2: Genetics", title: "DNA Replication, Transcription & Translation", order: 2, status: "NOT_STARTED", confidence: 2 },
        { unitTitle: "Unit 3: Ecology", title: "Ecosystems, Energy Flow & Biodiversity", order: 3, status: "NOT_STARTED", confidence: 3 },
      ],
    },
    {
      key: "ENGLISH",
      name: "English",
      icon: "book-open",
      priorityOrder: 5,
      targetMinutesPerDay: 30,
      topics: [
        { unitTitle: "Comprehension", title: "Passage Inference & Main Idea Strategy", order: 1, status: "IN_PROGRESS", confidence: 4 },
        { unitTitle: "Grammar & Usage", title: "Conditionals, Passive Voice & Reported Speech", order: 2, status: "NOT_STARTED", confidence: 3 },
        { unitTitle: "Vocabulary", title: "Contextual Synonyms & Sentence Completion", order: 3, status: "NOT_STARTED", confidence: 3 },
      ],
    },
    {
      key: "APTITUDE",
      name: "Aptitude",
      icon: "brain",
      priorityOrder: 6,
      targetMinutesPerDay: 30,
      topics: [
        { unitTitle: "Verbal Reasoning", title: "Analogies, Logic & Syllogisms", order: 1, status: "IN_PROGRESS", confidence: 3 },
        { unitTitle: "Quantitative Reasoning", title: "Ratios, Probability & Data Interpretation", order: 2, status: "NOT_STARTED", confidence: 3 },
      ],
    },
  ];

  for (const s of subjectsData) {
    const existing = await prisma.academicSubject.findUnique({ where: { key: s.key } });
    if (!existing) {
      await prisma.academicSubject.create({
        data: {
          key: s.key,
          name: s.name,
          icon: s.icon,
          priorityOrder: s.priorityOrder,
          targetMinutesPerDay: s.targetMinutesPerDay,
          status: "ACTIVE",
          topics: {
            create: s.topics,
          },
        },
      });
    }
  }

  const blockCount = await prisma.academicStudyBlock.count({ where: { dateKey: todayKey } });
  if (blockCount === 0) {
    const math = await prisma.academicSubject.findUnique({ where: { key: "MATHEMATICS" }, include: { topics: true } });
    const physics = await prisma.academicSubject.findUnique({ where: { key: "PHYSICS" }, include: { topics: true } });
    if (math) {
      await prisma.academicStudyBlock.create({
        data: {
          subjectId: math.id,
          topicId: math.topics[0]?.id,
          dateKey: todayKey,
          title: "Math: Sequence & Series Practice Set",
          plannedMinutes: 45,
          startTime: "13:30",
        },
      });
    }
    if (physics) {
      await prisma.academicStudyBlock.create({
        data: {
          subjectId: physics.id,
          topicId: physics.topics[0]?.id,
          dateKey: todayKey,
          title: "Physics: Torque & Rotational Equilibrium",
          plannedMinutes: 45,
          startTime: "15:00",
        },
      });
    }
  }

  // 4. Priority 3: Sports & Physical Training (7-day split)
  const workoutDays = [
    {
      dayOfWeek: 0,
      title: "Shoulders & Upper Back",
      location: "HOME",
      targetBodyParts: "Delts · Upper Back · Posture",
      focusBadgesJson: JSON.stringify(["Side Delts", "Rear Delts", "Posture"]),
      isRecovery: false,
      exercises: [
        { order: 1, name: "Pike Push-ups", targetMuscle: "Shoulders", targetSets: 3, targetReps: "8–12", equipment: "Bodyweight", cue: "Keep elbows tucked and lower crown of head forward." },
        { order: 2, name: "Weighted / Jar Lateral Raises", targetMuscle: "Side Delts", targetSets: 3, targetReps: "12–15", equipment: "5L Jar / Dumbbells", cue: "Lead with elbows, control 2s descent." },
        { order: 3, name: "Inverted / Bent-Over Rows", targetMuscle: "Upper Back", targetSets: 3, targetReps: "10–15", equipment: "Table / Weights", cue: "Squeeze shoulder blades at the top." },
        { order: 4, name: "Superman Hold", targetMuscle: "Lower Back & Rear Delts", targetSets: 3, targetReps: "30s", targetDurationSeconds: 30, equipment: "Bodyweight", isTimed: true, cue: "Pause and breathe steadily at peak lift." },
      ],
    },
    {
      dayOfWeek: 1,
      title: "Push — Chest & Triceps",
      location: "HOME",
      targetBodyParts: "Chest · Triceps · Anterior Core",
      focusBadgesJson: JSON.stringify(["Push-ups", "Upper Chest", "Triceps"]),
      isRecovery: false,
      exercises: [
        { order: 1, name: "Standard Push-ups", targetMuscle: "Chest", targetSets: 4, targetReps: "12–20", equipment: "Bodyweight", cue: "Full range of motion, 45° elbow angle." },
        { order: 2, name: "Decline / Feet-Elevated Push-ups", targetMuscle: "Upper Chest", targetSets: 3, targetReps: "10–15", equipment: "Chair / Step", cue: "Brace core and keep hips level." },
        { order: 3, name: "Diamond Push-ups", targetMuscle: "Triceps", targetSets: 3, targetReps: "8–12", equipment: "Bodyweight", cue: "Keep elbows tight to ribs." },
        { order: 4, name: "Plank Hold", targetMuscle: "Core", targetSets: 3, targetReps: "45s", targetDurationSeconds: 45, equipment: "Bodyweight", isTimed: true, cue: "Squeeze glutes and brace 360°." },
      ],
    },
    {
      dayOfWeek: 2,
      title: "Legs & Athletic Core",
      location: "HOME",
      targetBodyParts: "Quads · Glutes · Hamstrings · Core",
      focusBadgesJson: JSON.stringify(["Squats", "Lunges", "Explosiveness"]),
      isRecovery: false,
      exercises: [
        { order: 1, name: "Tempo Bodyweight Squats", targetMuscle: "Quads & Glutes", targetSets: 4, targetReps: "15–20", equipment: "Bodyweight", cue: "3 seconds down, drive knees out." },
        { order: 2, name: "Bulgarian Split Squats", targetMuscle: "Quads & Glutes", targetSets: 3, targetReps: "10–12 / leg", equipment: "Chair / Bench", cue: "Slight forward torso lean, steady balance." },
        { order: 3, name: "Single-Leg Glute Bridges", targetMuscle: "Hamstrings & Glutes", targetSets: 3, targetReps: "12 / leg", equipment: "Bodyweight", cue: "Pause 1s at full hip extension." },
        { order: 4, name: "Hollow Body / Leg Raises", targetMuscle: "Lower Abs", targetSets: 3, targetReps: "12–15", equipment: "Bodyweight", cue: "Keep lower back pressed into floor." },
      ],
    },
    {
      dayOfWeek: 3,
      title: "Pull & Biceps Conditioning",
      location: "HOME",
      targetBodyParts: "Lats · Biceps · Forearms",
      focusBadgesJson: JSON.stringify(["Pull-ups", "Rows", "Grip"]),
      isRecovery: false,
      exercises: [
        { order: 1, name: "Pull-ups / Doorway Rows", targetMuscle: "Lats", targetSets: 4, targetReps: "6–12", equipment: "Bar / Sturdy Anchor", cue: "Chest to bar, controlled eccentric." },
        { order: 2, name: "Bicep Curls (Backpack / Jar)", targetMuscle: "Biceps", targetSets: 3, targetReps: "12–15", equipment: "Loaded Backpack", cue: "Keep elbows pinned to sides." },
        { order: 3, name: "Reverse Snow Angels", targetMuscle: "Mid Back & Traps", targetSets: 3, targetReps: "12–15", equipment: "Bodyweight", cue: "Slow sweep overhead without shrugging." },
        { order: 4, name: "Dead Hang / Towel Hold", targetMuscle: "Forearms", targetSets: 3, targetReps: "35s", targetDurationSeconds: 35, equipment: "Bar", isTimed: true, cue: "Active shoulders, firm grip." },
      ],
    },
    {
      dayOfWeek: 4,
      title: "Active Recovery & Mobility",
      location: "HOME",
      targetBodyParts: "Mobility · Walk · Light Core",
      focusBadgesJson: JSON.stringify(["Recovery", "Hip Mobility", "Zone 2"]),
      isRecovery: true,
      exercises: [
        { order: 1, name: "Brisk Walk / Zone 2 Jog", targetMuscle: "Cardio", targetSets: 1, targetReps: "25 min", targetDurationSeconds: 1500, equipment: "None", isTimed: true, cue: "Conversational pace." },
        { order: 2, name: "Thoracic & Hip Mobility Flow", targetMuscle: "Joints", targetSets: 2, targetReps: "5 min", targetDurationSeconds: 300, equipment: "Mat", isTimed: true, cue: "Deep nasal breathing." },
        { order: 3, name: "Side Plank Hold", targetMuscle: "Obliques", targetSets: 2, targetReps: "30s / side", targetDurationSeconds: 30, equipment: "Bodyweight", isTimed: true, cue: "Straight line from heels to head." },
      ],
    },
    {
      dayOfWeek: 5,
      title: "Gym Upper Strength",
      location: "GYM",
      targetBodyParts: "Chest · Back · Arms",
      focusBadgesJson: JSON.stringify(["Compound Lifts", "Lat Pulldown", "Progressive Overload"]),
      isRecovery: false,
      exercises: [
        { order: 1, name: "Incline Dumbbell / Barbell Press", targetMuscle: "Upper Chest", targetSets: 4, targetReps: "8–10", equipment: "Gym", cue: "Control 2s down, explosive press." },
        { order: 2, name: "Lat Pulldown / Weighted Pull-ups", targetMuscle: "Lats", targetSets: 4, targetReps: "8–12", equipment: "Gym", cue: "Drive elbows down to hips." },
        { order: 3, name: "Cable Seated Row", targetMuscle: "Mid Back", targetSets: 3, targetReps: "10–12", equipment: "Gym", cue: "Full stretch forward, crisp pause." },
        { order: 4, name: "Dumbbell Lateral Raise + Curl Superset", targetMuscle: "Delts & Biceps", targetSets: 3, targetReps: "12–15", equipment: "Gym", cue: "Minimal momentum." },
      ],
    },
    {
      dayOfWeek: 6,
      title: "Gym Lower & Full Conditioning",
      location: "GYM",
      targetBodyParts: "Legs · Posterior Chain · Core",
      focusBadgesJson: JSON.stringify(["Squats", "RDL", "Conditioning"]),
      isRecovery: false,
      exercises: [
        { order: 1, name: "Goblet / Barbell Back Squat", targetMuscle: "Quads & Glutes", targetSets: 4, targetReps: "8–10", equipment: "Gym", cue: "Hit parallel depth with braced core." },
        { order: 2, name: "Romanian Deadlift (RDL)", targetMuscle: "Hamstrings", targetSets: 3, targetReps: "10–12", equipment: "Gym", cue: "Push hips back, keep bar close to shins." },
        { order: 3, name: "Hanging Knee / Leg Raises", targetMuscle: "Core", targetSets: 3, targetReps: "12–15", equipment: "Gym", cue: "No swinging." },
        { order: 4, name: "Farmer's Carry", targetMuscle: "Traps & Grip", targetSets: 3, targetReps: "40s", targetDurationSeconds: 40, equipment: "Gym", isTimed: true, cue: "Tall posture, brisk steps." },
      ],
    },
  ];

  for (const day of workoutDays) {
    const exists = await prisma.workoutDayPlan.findUnique({ where: { dayOfWeek: day.dayOfWeek } });
    if (!exists) {
      await prisma.workoutDayPlan.create({
        data: {
          dayOfWeek: day.dayOfWeek,
          title: day.title,
          location: day.location,
          targetBodyParts: day.targetBodyParts,
          focusBadgesJson: day.focusBadgesJson,
          isRecovery: day.isRecovery,
          exercises: {
            create: day.exercises,
          },
        },
      });
    }
  }

  // 5. Priority 4: Food & Nutrition Staple Presets
  const presetCount = await prisma.mealPreset.count();
  if (presetCount === 0) {
    await prisma.mealPreset.createMany({
      data: [
        { name: "3 Boiled Eggs + Oats & Banana", slot: "MORNING", calories: 560, protein: 28, carbs: 72, fat: 18, itemsSummary: "3 eggs, 80g oats, 1 banana" },
        { name: "Chechebsa (Small) + Milk", slot: "MORNING", calories: 620, protein: 20, carbs: 78, fat: 24, itemsSummary: "Spiced flatbread, 1 cup milk" },
        { name: "Injera + Shiro + 2 Boiled Eggs", slot: "MIDDAY", calories: 710, protein: 34, carbs: 96, fat: 19, itemsSummary: "2 injera, shiro wat, 2 eggs" },
        { name: "Chicken Tibs + Injera + Salad", slot: "MIDDAY", calories: 760, protein: 52, carbs: 82, fat: 22, itemsSummary: "200g chicken breast, 2 injera, greens" },
        { name: "Beef Tibs + Rice / Injera", slot: "EVENING", calories: 790, protein: 48, carbs: 84, fat: 26, itemsSummary: "200g lean beef, 2 injera or rice" },
        { name: "Misir Wat + Injera + Cottage Cheese", slot: "EVENING", calories: 680, protein: 32, carbs: 94, fat: 16, itemsSummary: "Red lentils, ayib, 2 injera" },
        { name: "Besso Shake + Peanut Butter", slot: "SNACK", calories: 410, protein: 16, carbs: 56, fat: 14, itemsSummary: "60g roasted barley, 1 tbsp peanut butter, milk" },
        { name: "Banana + Roasted Peanuts", slot: "SNACK", calories: 320, protein: 11, carbs: 36, fat: 16, itemsSummary: "1 banana, 40g peanuts" },
      ],
    });
  }

  // 6. Priority 5: Personal Growth & Lifelong Learning (Books + Sections + Sample Takeaway)
  const bookCount = await prisma.book.count();
  if (bookCount === 0) {
    const atomicHabits = await prisma.book.create({
      data: {
        title: "Atomic Habits",
        author: "James Clear",
        category: "Psychology",
        status: "reading",
        currentPage: 44,
        totalPages: 320,
        deadlineDays: 28,
        goals: "Build identity-based habits, habit stacking, and 1% daily compounding systems.",
        startedAt: new Date(),
        sectionsJson: JSON.stringify([
          {
            index: 1,
            title: "Chapter 1: The Surprising Power of Atomic Habits",
            pageStart: 13,
            pageEnd: 28,
            content: "Small 1% daily improvements compound massively over time. Focus on systems rather than isolated goals; you fall to the level of your systems.",
          },
          {
            index: 2,
            title: "Chapter 2: How Your Habits Shape Your Identity",
            pageStart: 29,
            pageEnd: 44,
            content: "True behavior change is identity change. Every action you take is a vote for the type of person you wish to become.",
          },
          {
            index: 3,
            title: "Chapter 3: How to Build Better Habits in 4 Simple Steps",
            pageStart: 45,
            pageEnd: 60,
            content: "Every habit follows the neurological loop: Cue -> Craving -> Response -> Reward. Make it obvious, attractive, easy, and satisfying.",
          },
          {
            index: 4,
            title: "Chapter 5: The Best Way to Start a New Habit (Habit Stacking)",
            pageStart: 69,
            pageEnd: 82,
            content: "Implementation intentions ('I will [BEHAVIOR] at [TIME] in [LOCATION]') and habit stacking ('After [CURRENT HABIT], I will [NEW HABIT]').",
          },
        ]),
      },
    });

    await prisma.bookTakeaway.create({
      data: {
        bookId: atomicHabits.id,
        title: "Every action is a vote for identity",
        content: "Don't chase a one-time outcome—cast daily votes for becoming someone who never misses twice.",
        pageRef: "pp. 38–40",
        sectionRef: "Chapter 2: Identity",
        tag: "Core Principle",
      },
    });

    await prisma.book.createMany({
      data: [
        {
          title: "Deep Work",
          author: "Cal Newport",
          category: "Psychology",
          status: "queued",
          currentPage: 0,
          totalPages: 296,
          deadlineDays: 25,
          goals: "Protect distraction-free cognitive blocks for hard technical and academic mastery.",
        },
        {
          title: "The Psychology of Money",
          author: "Morgan Housel",
          category: "Business",
          status: "queued",
          currentPage: 0,
          totalPages: 256,
          deadlineDays: 24,
          goals: "Understand compounding, patience, and rational long-term decision making.",
        },
        {
          title: "How to Win Friends and Influence People",
          author: "Dale Carnegie",
          category: "Communication",
          status: "queued",
          currentPage: 0,
          totalPages: 288,
          deadlineDays: 28,
          goals: "Active listening, empathy, and clear interpersonal communication.",
        },
      ],
    });
  }

  // 7. Priority 6: Coding & Technical Skill Development
  const projectCount = await prisma.techProject.count();
  if (projectCount === 0) {
    const project = await prisma.techProject.create({
      data: {
        name: "Forge Mobile PWA",
        stack: "Next.js 16 · TypeScript · Tailwind · Prisma",
        description: "Personal 6-priority life management OS with Duolingo-style simplicity.",
        status: "ACTIVE",
        milestones: {
          create: [
            { title: "Streamlined Prisma schema & auth shell", order: 1, completed: true, completedAt: new Date() },
            { title: "6-pillar mobile-first UI & fixed nav", order: 2, completed: false },
            { title: "AI Book Study Companion with page citations", order: 3, completed: false },
            { title: "Consistency calendar & analytics charts", order: 4, completed: false },
          ],
        },
      },
    });

    await prisma.codingSession.create({
      data: {
        projectId: project.id,
        dateKey: todayKey,
        title: "Build TypeScript API route & UI components",
        minutes: 45,
        focusBlockTime: "19:30",
        notes: "Keep components small and mobile-friendly.",
        completed: false,
      },
    });
  }

  console.log("Forge Mobile seed complete.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
