import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../theme/colors";
import {
  BOOK_CATEGORIES,
  buildLocalQuizForBook,
  classifyBookCategory,
  inferTitleFromFilename,
  type BookCategory,
  type QuizQuestion,
} from "../lib/bookEngine";
import { apiRequest } from "../lib/forgeStore";
import type { BookItem, ForgeAppState } from "../lib/types";

interface Props {
  state: ForgeAppState;
  onUpdate: (next: ForgeAppState) => void;
}

export function GrowthScreen({ state, onUpdate }: Props) {
  const [subTab, setSubTab] = useState<"tracker" | "library" | "takeaways" | "quiz">("tracker");
  const [categoryFilter, setCategoryFilter] = useState<"All" | BookCategory>("All");
  const [selectedBookId, setSelectedBookId] = useState<string>(
    state.books.find((b) => b.status === "reading")?.id || state.books[0]?.id || ""
  );
  const [importingPdf, setImportingPdf] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Manual add book
  const [manualTitle, setManualTitle] = useState("");
  const [manualAuthor, setManualAuthor] = useState("");
  const [manualGoals, setManualGoals] = useState("");
  const [manualPages, setManualPages] = useState("280");

  // Takeaway
  const [tkTitle, setTkTitle] = useState("");
  const [tkContent, setTkContent] = useState("");
  const [tkPageRef, setTkPageRef] = useState("");

  // Active Recall Quiz & Study Companion
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  const activeBook =
    state.books.find((b) => b.id === selectedBookId) ||
    state.books.find((b) => b.status === "reading") ||
    state.books[0];

  const logPages = (pages: number) => {
    if (!activeBook) return;
    const nextPage = Math.min(activeBook.totalPages, activeBook.currentPage + pages);
    const finished = nextPage >= activeBook.totalPages;
    onUpdate({
      ...state,
      totalXp: state.totalXp + pages * 2,
      books: state.books.map((b) =>
        b.id === activeBook.id
          ? { ...b, currentPage: nextPage, status: finished ? "finished" : "reading" }
          : b
      ),
    });
  };

  const handleImportPdf = async () => {
    try {
      setStatusMsg(null);
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "text/plain"],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;

      const asset = picked.assets[0];
      setImportingPdf(true);

      // Try server-side automated PDF parsing + categorization first
      if (state.authToken && state.serverUrl) {
        try {
          const form = new FormData();
          form.append("file", {
            uri: asset.uri,
            name: asset.name,
            type: asset.mimeType || "application/pdf",
          } as unknown as Blob);

          const res = await apiRequest(state.serverUrl, state.authToken, "/api/growth/upload", {
            method: "POST",
            body: form,
          });
          if (res.ok) {
            const payload = await res.json();
            const srvBook = payload.book as BookItem;
            const imported: BookItem = {
              id: srvBook.id,
              title: srvBook.title,
              author: srvBook.author || "PDF Import",
              category: (srvBook.category as BookCategory) || "Psychology",
              status: "reading",
              currentPage: 0,
              totalPages: srvBook.totalPages || 250,
              goals: srvBook.goals || "Master core insights",
            };
            onUpdate({
              ...state,
              totalXp: state.totalXp + 30,
              books: [imported, ...state.books],
            });
            setSelectedBookId(imported.id);
            setStatusMsg(`Parsed & categorized as ${imported.category}: "${imported.title}"`);
            setImportingPdf(false);
            return;
          }
        } catch {
          // Fall through to local deterministic titling & categorization
        }
      }

      // Offline automated titling & categorization
      const inferredTitle = inferTitleFromFilename(asset.name);
      const inferredCategory = classifyBookCategory(inferredTitle);
      const localBook: BookItem = {
        id: `bk-${Date.now()}`,
        title: inferredTitle,
        author: "PDF Document",
        category: inferredCategory,
        status: "reading",
        currentPage: 0,
        totalPages: 240,
        goals: `Core ${inferredCategory.toLowerCase()} mastery from ${inferredTitle}.`,
      };
      onUpdate({
        ...state,
        totalXp: state.totalXp + 20,
        books: [localBook, ...state.books],
      });
      setSelectedBookId(localBook.id);
      setStatusMsg(`Auto-titled & categorized as ${inferredCategory}: "${inferredTitle}"`);
    } finally {
      setImportingPdf(false);
    }
  };

  const addManualBook = () => {
    if (!manualTitle.trim()) return;
    const autoCategory = classifyBookCategory(`${manualTitle} ${manualGoals}`);
    const newBook: BookItem = {
      id: `bk-${Date.now()}`,
      title: manualTitle.trim(),
      author: manualAuthor.trim() || "Author",
      category: autoCategory,
      status: "queued",
      currentPage: 0,
      totalPages: Math.max(20, Number(manualPages) || 260),
      goals: manualGoals.trim() || `Apply key ${autoCategory.toLowerCase()} models.`,
    };
    onUpdate({ ...state, books: [newBook, ...state.books] });
    setSelectedBookId(newBook.id);
    setManualTitle("");
    setManualAuthor("");
    setManualGoals("");
    setStatusMsg(`Auto-categorized under ${autoCategory}`);
  };

  const saveTakeaway = () => {
    if (!activeBook || !tkTitle.trim() || !tkContent.trim()) return;
    onUpdate({
      ...state,
      totalXp: state.totalXp + 15,
      takeaways: [
        {
          id: `tk-${Date.now()}`,
          bookId: activeBook.id,
          bookTitle: activeBook.title,
          category: activeBook.category,
          title: tkTitle.trim(),
          content: tkContent.trim(),
          pageRef: tkPageRef.trim() || `p. ${Math.max(1, activeBook.currentPage)}`,
          sectionRef: "Reading Journal",
        },
        ...state.takeaways,
      ],
    });
    setTkTitle("");
    setTkContent("");
    setTkPageRef("");
  };

  const startActiveRecallQuiz = async () => {
    if (!activeBook) return;
    setQuizSubmitted(false);
    setAnswers({});

    if (state.authToken && state.serverUrl) {
      try {
        const res = await apiRequest(state.serverUrl, state.authToken, "/api/growth/quiz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookId: activeBook.id, action: "GENERATE" }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.questions) && data.questions.length > 0) {
            setQuiz(data.questions);
            return;
          }
        }
      } catch {}
    }

    setQuiz(buildLocalQuizForBook(activeBook));
  };

  const submitQuiz = () => {
    if (quiz.length === 0) return;
    const correctCount = quiz.filter((q) => answers[q.id] === q.correctIndex).length;
    setQuizSubmitted(true);
    onUpdate({
      ...state,
      totalXp: state.totalXp + Math.max(15, correctCount * 15),
    });
  };

  const askStudyCompanion = async () => {
    if (!activeBook || !aiPrompt.trim()) return;
    const prompt = aiPrompt.trim();
    setAiPrompt("");
    setAiBusy(true);

    const userMsg = {
      id: `cm-u-${Date.now()}`,
      bookId: activeBook.id,
      role: "user" as const,
      content: prompt,
    };

    let replyContent = `Study Clarification (Ref: Around p. ${Math.max(1, activeBook.currentPage)} of "${activeBook.title}"):\nConnect "${prompt}" back to ${activeBook.category} principles: ${activeBook.goals}. Capture a 1-sentence takeaway to lock it in.`;
    let citedRef = `p. ${Math.max(1, activeBook.currentPage)}`;

    if (state.authToken && state.serverUrl) {
      try {
        const res = await apiRequest(state.serverUrl, state.authToken, "/api/growth/companion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookId: activeBook.id, mode: "clarify", prompt }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.message?.content) {
            replyContent = data.message.content;
            citedRef = data.message.citedRef || citedRef;
          }
        }
      } catch {}
    }

    const assistantMsg = {
      id: `cm-a-${Date.now()}`,
      bookId: activeBook.id,
      role: "assistant" as const,
      content: replyContent,
      citedRef,
    };

    onUpdate({
      ...state,
      totalXp: state.totalXp + 10,
      companionMessages: [...state.companionMessages, userMsg, assistantMsg],
    });
    setAiBusy(false);
  };

  const filteredBooks = state.books.filter(
    (b) => categoryFilter === "All" || b.category === categoryFilter
  );
  const bookMessages = state.companionMessages.filter((m) => m.bookId === activeBook?.id);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header + Automated PDF Import */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>PRIORITY 5 · PERSONAL GROWTH</Text>
          <Text style={styles.title}>Books, Quiz &amp; AI Study</Text>
        </View>
        <TouchableOpacity
          style={styles.pdfBtn}
          disabled={importingPdf}
          onPress={() => void handleImportPdf()}
        >
          {importingPdf ? (
            <ActivityIndicator size="small" color="#04101F" />
          ) : (
            <>
              <Ionicons name="document-text" size={15} color="#04101F" />
              <Text style={styles.pdfBtnText}>Import PDF</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {statusMsg ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>{statusMsg}</Text>
        </View>
      ) : null}

      {/* Strict Category Filter Pills: Business, Psychology, Communication */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
        {(["All", ...BOOK_CATEGORIES] as const).map((cat) => {
          const active = categoryFilter === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setCategoryFilter(cat)}
              style={[styles.catPill, active && styles.catPillActive]}
            >
              <Text style={[styles.catPillText, active && styles.catPillTextActive]}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Sub-navigation */}
      <View style={styles.subTabRow}>
        {[
          { id: "tracker", label: "Tracker" },
          { id: "library", label: "Library" },
          { id: "takeaways", label: "Takeaways" },
          { id: "quiz", label: "Quiz & AI" },
        ].map((t) => {
          const active = subTab === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              onPress={() => setSubTab(t.id as typeof subTab)}
              style={[styles.subTabBtn, active && styles.subTabBtnActive]}
            >
              <Text style={[styles.subTabText, active && styles.subTabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* TAB 1: TRACKER */}
      {subTab === "tracker" && activeBook ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.catBadge}>{activeBook.category.toUpperCase()}</Text>
            <Text style={styles.pageMeta}>
              {activeBook.currentPage}/{activeBook.totalPages} pages
            </Text>
          </View>
          <Text style={styles.bookTitle}>{activeBook.title}</Text>
          <Text style={styles.bookAuthor}>{activeBook.author}</Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.round((activeBook.currentPage / Math.max(1, activeBook.totalPages)) * 100))}%`,
                },
              ]}
            />
          </View>
          <Text style={styles.bookGoal}>{activeBook.goals}</Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
            <TouchableOpacity style={[styles.actionBtn, styles.cyanBtn]} onPress={() => logPages(10)}>
              <Text style={styles.cyanBtnText}>+10 Pages</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, styles.goldBtn]} onPress={() => logPages(20)}>
              <Text style={styles.goldBtnText}>+20 Pages</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* TAB 2: CATEGORIZED LIBRARY */}
      {subTab === "library" ? (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Categorized Books ({filteredBooks.length})</Text>
            {filteredBooks.map((book) => {
              const selected = book.id === activeBook?.id;
              return (
                <TouchableOpacity
                  key={book.id}
                  onPress={() => {
                    setSelectedBookId(book.id);
                    setSubTab("tracker");
                  }}
                  style={[styles.bookRow, selected && styles.bookRowActive]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.catBadge}>{book.category}</Text>
                    <Text style={styles.rowBookTitle}>{book.title}</Text>
                    <Text style={styles.bookAuthor}>
                      {book.author} · {book.currentPage}/{book.totalPages}p
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.cyanBright} />
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Add Book (Auto-Categorized)</Text>
            <TextInput
              style={styles.input}
              placeholder="Book title"
              placeholderTextColor={COLORS.textMuted}
              value={manualTitle}
              onChangeText={setManualTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="Author"
              placeholderTextColor={COLORS.textMuted}
              value={manualAuthor}
              onChangeText={setManualAuthor}
            />
            <TextInput
              style={styles.input}
              placeholder="Goals / topic focus (helps auto-categorize)"
              placeholderTextColor={COLORS.textMuted}
              value={manualGoals}
              onChangeText={setManualGoals}
            />
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Total pages"
              placeholderTextColor={COLORS.textMuted}
              value={manualPages}
              onChangeText={setManualPages}
            />
            <TouchableOpacity style={[styles.actionBtn, styles.cyanBtn]} onPress={addManualBook}>
              <Text style={styles.cyanBtnText}>Add &amp; Auto-Categorize</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : null}

      {/* TAB 3: KEY TAKEAWAYS JOURNAL */}
      {subTab === "takeaways" ? (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>New Key Takeaway ({activeBook?.title})</Text>
            <TextInput
              style={styles.input}
              placeholder="Takeaway headline"
              placeholderTextColor={COLORS.textMuted}
              value={tkTitle}
              onChangeText={setTkTitle}
            />
            <TextInput
              style={[styles.input, { minHeight: 74, textAlignVertical: "top" }]}
              multiline
              placeholder="Insight & real-life application..."
              placeholderTextColor={COLORS.textMuted}
              value={tkContent}
              onChangeText={setTkContent}
            />
            <TextInput
              style={styles.input}
              placeholder="Page reference (e.g. pp. 42-44)"
              placeholderTextColor={COLORS.textMuted}
              value={tkPageRef}
              onChangeText={setTkPageRef}
            />
            <TouchableOpacity style={[styles.actionBtn, styles.goldBtn]} onPress={saveTakeaway}>
              <Text style={styles.goldBtnText}>Save Takeaway (+15 XP)</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Journal Entries</Text>
            {state.takeaways.map((tk) => (
              <View key={tk.id} style={styles.takeawayCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.catBadge}>{tk.category} · {tk.bookTitle}</Text>
                  <Text style={styles.pageRef}>{tk.pageRef || ""}</Text>
                </View>
                <Text style={styles.tkTitle}>{tk.title}</Text>
                <Text style={styles.tkBody}>{tk.content}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* TAB 4: ACTIVE RECALL QUIZ & AI STUDY COMPANION */}
      {subTab === "quiz" && activeBook ? (
        <>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Active Recall Quiz</Text>
              <TouchableOpacity style={styles.quizGenBtn} onPress={() => void startActiveRecallQuiz()}>
                <Text style={styles.quizGenText}>{quiz.length ? "New Quiz" : "Start Quiz"}</Text>
              </TouchableOpacity>
            </View>

            {quiz.map((q, idx) => (
              <View key={q.id} style={styles.quizBlock}>
                <Text style={styles.quizRef}>
                  Q{idx + 1} · {q.citedRef}
                </Text>
                <Text style={styles.quizQ}>{q.question}</Text>
                {q.options.map((opt, optIdx) => {
                  const chosen = answers[q.id] === optIdx;
                  const isCorrect = quizSubmitted && optIdx === q.correctIndex;
                  const isWrong = quizSubmitted && chosen && optIdx !== q.correctIndex;
                  return (
                    <TouchableOpacity
                      key={optIdx}
                      onPress={() => !quizSubmitted && setAnswers((a) => ({ ...a, [q.id]: optIdx }))}
                      style={[
                        styles.quizOpt,
                        chosen && styles.quizOptChosen,
                        isCorrect && styles.quizOptCorrect,
                        isWrong && styles.quizOptWrong,
                      ]}
                    >
                      <Text style={styles.quizOptText}>{opt}</Text>
                    </TouchableOpacity>
                  );
                })}
                {quizSubmitted ? <Text style={styles.quizExp}>{q.explanation}</Text> : null}
              </View>
            ))}

            {quiz.length > 0 && !quizSubmitted ? (
              <TouchableOpacity style={[styles.actionBtn, styles.goldBtn]} onPress={submitQuiz}>
                <Text style={styles.goldBtnText}>Check Answers</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>AI Study Companion · {activeBook.title}</Text>
            {bookMessages.map((m) => (
              <View
                key={m.id}
                style={[styles.chatBubble, m.role === "user" ? styles.chatUser : styles.chatBot]}
              >
                {m.citedRef ? <Text style={styles.pageRef}>Ref: {m.citedRef}</Text> : null}
                <Text style={styles.chatText}>{m.content}</Text>
              </View>
            ))}

            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Ask for clarification or concept breakdown..."
                placeholderTextColor={COLORS.textMuted}
                value={aiPrompt}
                onChangeText={setAiPrompt}
              />
              <TouchableOpacity
                disabled={aiBusy}
                style={styles.sendBtn}
                onPress={() => void askStudyCompanion()}
              >
                {aiBusy ? (
                  <ActivityIndicator size="small" color="#04101F" />
                ) : (
                  <Ionicons name="send" size={17} color="#04101F" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgBase },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kicker: { color: "#A5B4FC", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  title: { color: COLORS.textPrimary, fontSize: 21, fontWeight: "900", marginTop: 2 },
  pdfBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.cyanBright,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  pdfBtnText: { color: "#04101F", fontSize: 12, fontWeight: "900" },
  noticeBox: {
    backgroundColor: "rgba(6,182,212,0.14)",
    borderWidth: 1,
    borderColor: COLORS.cyan,
    borderRadius: 12,
    padding: 10,
  },
  noticeText: { color: COLORS.cyanBright, fontSize: 12, fontWeight: "700" },
  pillRow: { gap: 8 },
  catPill: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  catPillActive: { backgroundColor: "rgba(59,130,246,0.22)", borderColor: COLORS.blue },
  catPillText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "800" },
  catPillTextActive: { color: COLORS.textPrimary },
  subTabRow: { flexDirection: "row", gap: 8 },
  subTabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  subTabBtnActive: { backgroundColor: "rgba(6,182,212,0.16)", borderColor: COLORS.cyan },
  subTabText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "800" },
  subTabTextActive: { color: COLORS.cyanBright },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  catBadge: { color: COLORS.goldBright, fontSize: 10, fontWeight: "800" },
  pageMeta: { color: COLORS.cyanBright, fontSize: 12, fontWeight: "800" },
  bookTitle: { color: COLORS.textPrimary, fontSize: 20, fontWeight: "900" },
  bookAuthor: { color: COLORS.textSecondary, fontSize: 12 },
  bookGoal: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18 },
  progressTrack: { height: 8, borderRadius: 999, backgroundColor: COLORS.bgBase, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: COLORS.cyan, borderRadius: 999 },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cyanBtn: { backgroundColor: COLORS.cyanBright },
  cyanBtnText: { color: "#04101F", fontSize: 13, fontWeight: "900" },
  goldBtn: { backgroundColor: COLORS.gold },
  goldBtnText: { color: "#1A1002", fontSize: 13, fontWeight: "900" },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: "800" },
  bookRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
  },
  bookRowActive: { borderColor: COLORS.cyan },
  rowBookTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "800", marginTop: 2 },
  input: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  takeawayCard: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  pageRef: { color: COLORS.goldBright, fontSize: 10, fontWeight: "800" },
  tkTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "800" },
  tkBody: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  quizGenBtn: {
    backgroundColor: "rgba(59,130,246,0.2)",
    borderWidth: 1,
    borderColor: COLORS.blue,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quizGenText: { color: COLORS.sky, fontSize: 12, fontWeight: "800" },
  quizBlock: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  quizRef: { color: COLORS.goldBright, fontSize: 10, fontWeight: "800" },
  quizQ: { color: COLORS.textPrimary, fontSize: 13, fontWeight: "800" },
  quizOpt: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quizOptChosen: { borderColor: COLORS.blue, backgroundColor: "rgba(59,130,246,0.18)" },
  quizOptCorrect: { borderColor: COLORS.cyan, backgroundColor: "rgba(6,182,212,0.2)" },
  quizOptWrong: { borderColor: COLORS.danger, backgroundColor: "rgba(244,63,94,0.16)" },
  quizOptText: { color: COLORS.textPrimary, fontSize: 12 },
  quizExp: { color: COLORS.cyanBright, fontSize: 11, marginTop: 2 },
  chatBubble: { borderRadius: 12, padding: 12, gap: 4 },
  chatUser: { backgroundColor: "rgba(59,130,246,0.2)", alignSelf: "flex-end", maxWidth: "88%" },
  chatBot: { backgroundColor: COLORS.bgElevated, alignSelf: "flex-start", maxWidth: "92%" },
  chatText: { color: COLORS.textPrimary, fontSize: 12, lineHeight: 18 },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.cyanBright,
    alignItems: "center",
    justifyContent: "center",
  },
});
