"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookMarked,
  BookOpen,
  Bot,
  Check,
  Library,
  LoaderCircle,
  NotebookPen,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { clsx } from "clsx";
import ReactMarkdown from "react-markdown";
import { LearnHubSwitcher } from "@/components/layout/LearnHubSwitcher";

type Book = {
  id: string;
  title: string;
  author: string | null;
  category: string;
  status: string;
  currentPage: number;
  totalPages: number;
  deadlineDays: number;
  goals: string | null;
};

type Takeaway = {
  id: string;
  bookId: string;
  title: string;
  content: string;
  pageRef: string | null;
  sectionRef: string | null;
  tag: string | null;
  book: { id: string; title: string; category: string };
};

type CompanionMsg = {
  id: string;
  role: "user" | "assistant";
  mode: string;
  content: string;
  citedRef: string | null;
};

type GrowthData = {
  categories: Array<{ id: string; label: string }>;
  books: Book[];
  todayPagesRead: number;
  takeaways: Takeaway[];
};

export default function GrowthPage() {
  const [data, setData] = useState<GrowthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"tracker" | "library" | "takeaways" | "companion">("tracker");
  const [selectedBookId, setSelectedBookId] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [busy, setBusy] = useState(false);

  // Reading log form
  const [pagesToLog, setPagesToLog] = useState(15);
  const [minutesToLog, setMinutesToLog] = useState(25);

  // Add book form
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newCategory, setNewCategory] = useState("discipline");
  const [newTotalPages, setNewTotalPages] = useState(280);
  const [newGoals, setNewGoals] = useState("");
  const [newRawNotes, setNewRawNotes] = useState("");

  // Takeaway form
  const [tkTitle, setTkTitle] = useState("");
  const [tkContent, setTkContent] = useState("");
  const [tkPageRef, setTkPageRef] = useState("");
  const [tkSectionRef, setTkSectionRef] = useState("");
  const [tkTag, setTkTag] = useState("Core Principle");

  // AI Study Companion
  const [messages, setMessages] = useState<CompanionMsg[]>([]);
  const [aiMode, setAiMode] = useState<"clarify" | "recall" | "summary">("clarify");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/growth/books");
      if (res.ok) {
        const d: GrowthData = await res.json();
        setData(d);
        setSelectedBookId((prev) => {
          if (prev || !d.books.length) return prev;
          const reading = d.books.find((b) => b.status === "reading") || d.books[0];
          return reading.id;
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCompanion = useCallback(async (bookId: string) => {
    if (!bookId) return;
    const res = await fetch(`/api/growth/companion?bookId=${encodeURIComponent(bookId)}`);
    if (res.ok) {
      const d = await res.json();
      setMessages(d.messages || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/growth/books")
      .then((res) => (res.ok ? res.json() : null))
      .then((d: GrowthData | null) => {
        if (!active || !d) return;
        setData(d);
        if (d.books.length) {
          const reading = d.books.find((b) => b.status === "reading") || d.books[0];
          setSelectedBookId((prev) => prev || reading.id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedBookId) return;
    let active = true;
    fetch(`/api/growth/companion?bookId=${encodeURIComponent(selectedBookId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (active && d) setMessages(d.messages || []);
      });
    return () => {
      active = false;
    };
  }, [selectedBookId]);

  const activeBook =
    data?.books.find((b) => b.id === selectedBookId) ||
    data?.books.find((b) => b.status === "reading") ||
    data?.books[0] ||
    null;

  const logReading = async (pages = pagesToLog, mins = minutesToLog) => {
    if (!activeBook) return;
    setBusy(true);
    await fetch("/api/growth/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "LOG_READING",
        bookId: activeBook.id,
        pagesRead: pages,
        minutesSpent: mins,
      }),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const setBookStatus = async (bookId: string, status: string) => {
    setBusy(true);
    await fetch("/api/growth/books", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId, status }),
    });
    setSelectedBookId(bookId);
    await load();
    setBusy(false);
  };

  const addBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setBusy(true);
    await fetch("/api/growth/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ADD_BOOK",
        title: newTitle,
        author: newAuthor,
        category: newCategory,
        totalPages: newTotalPages,
        goals: newGoals,
        rawNotes: newRawNotes,
        status: "queued",
      }),
    });
    setNewTitle("");
    setNewAuthor("");
    setNewGoals("");
    setNewRawNotes("");
    await load();
    setBusy(false);
  };

  const addTakeaway = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook || !tkTitle.trim() || !tkContent.trim()) return;
    setBusy(true);
    await fetch("/api/growth/takeaways", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookId: activeBook.id,
        title: tkTitle,
        content: tkContent,
        pageRef: tkPageRef,
        sectionRef: tkSectionRef,
        tag: tkTag,
      }),
    });
    setTkTitle("");
    setTkContent("");
    setTkPageRef("");
    setTkSectionRef("");
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const deleteTakeaway = async (id: string) => {
    await fetch(`/api/growth/takeaways?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await load();
  };

  const askCompanion = async (e: React.FormEvent, overridePrompt?: string) => {
    e.preventDefault();
    const promptText = (overridePrompt ?? aiPrompt).trim();
    if (!activeBook || !promptText) return;
    setAiLoading(true);
    if (!overridePrompt) setAiPrompt("");
    const res = await fetch("/api/growth/companion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookId: activeBook.id,
        mode: aiMode,
        prompt: promptText,
      }),
    });
    if (res.ok) {
      await loadCompanion(activeBook.id);
      window.dispatchEvent(new Event("forge:stats_updated"));
    }
    setAiLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[45vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-cyan-400" />
        <span>Loading Personal Growth...</span>
      </div>
    );
  }

  const filteredBooks = (data?.books || []).filter(
    (b) => categoryFilter === "all" || b.category === categoryFilter
  );

  return (
    <div className="space-y-5">
      <LearnHubSwitcher />

      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
            Priority 5 · Personal Growth &amp; Reading
          </p>
          <h1 className="text-2xl font-extrabold mt-0.5">Books, Takeaways &amp; AI Study</h1>
        </div>
        <div className="text-right">
          <div className="text-sm font-extrabold text-amber-300">{data?.todayPagesRead || 0}p</div>
          <div className="text-[10px] text-[var(--text-muted)]">Read today</div>
        </div>
      </header>

      {/* Book Selector Strip */}
      {data?.books.length ? (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {data.books.map((book) => {
            const active = book.id === activeBook?.id;
            return (
              <button
                key={book.id}
                onClick={() => setSelectedBookId(book.id)}
                className={clsx(
                  "shrink-0 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer",
                  active
                    ? "bg-indigo-500/15 border-indigo-400/50 text-white"
                    : "bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-secondary)]"
                )}
              >
                <div className="text-xs font-extrabold max-w-[160px] truncate">{book.title}</div>
                <div className="text-[10px] text-[var(--text-muted)] capitalize">
                  {book.category} · {book.currentPage}/{book.totalPages}p
                </div>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* 4 Sub-tabs */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { id: "tracker", label: "Tracker", icon: BookOpen },
          { id: "library", label: "Library", icon: Library },
          { id: "takeaways", label: "Takeaways", icon: NotebookPen },
          { id: "companion", label: "AI Study", icon: Bot },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={clsx(
                "py-2.5 px-2 rounded-xl border text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer",
                active
                  ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-200"
                  : "bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-secondary)]"
              )}
            >
              <Icon size={15} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: READING TRACKER */}
      {tab === "tracker" && activeBook ? (
        <section className="forge-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                {activeBook.category}
              </span>
              <h2 className="text-xl font-extrabold mt-2">{activeBook.title}</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {activeBook.author || "Author"} · Page {activeBook.currentPage} of {activeBook.totalPages}
              </p>
            </div>
            <BookMarked size={22} className="text-indigo-400 shrink-0" />
          </div>

          <div className="h-3 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-cyan-400 to-amber-400 transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((activeBook.currentPage / Math.max(1, activeBook.totalPages)) * 100))}%`,
              }}
            />
          </div>

          {activeBook.goals ? (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">
              <span className="font-bold text-cyan-300">Goal: </span>
              {activeBook.goals}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={busy}
              onClick={() => void logReading(10, 15)}
              className="btn-cyan text-xs"
            >
              +10 Pages (15m)
            </button>
            <button
              disabled={busy}
              onClick={() => void logReading(20, 30)}
              className="btn-gold text-xs"
            >
              +20 Pages (30m)
            </button>
          </div>

          <div className="grid grid-cols-[1fr_1fr_auto] gap-2 pt-2 border-t border-[var(--border)]">
            <div>
              <label className="text-[11px] text-[var(--text-muted)]">Pages read</label>
              <input
                type="number"
                min={1}
                className="forge-input mt-1"
                value={pagesToLog}
                onChange={(e) => setPagesToLog(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-muted)]">Minutes</label>
              <input
                type="number"
                min={5}
                className="forge-input mt-1"
                value={minutesToLog}
                onChange={(e) => setMinutesToLog(Number(e.target.value))}
              />
            </div>
            <div className="flex items-end">
              <button
                disabled={busy}
                onClick={() => void logReading()}
                className="btn-ghost-navy text-xs"
              >
                Log
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* TAB 2: LIBRARY & CATEGORIZATION */}
      {tab === "library" ? (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setCategoryFilter("all")}
              className={clsx(
                "shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer",
                categoryFilter === "all"
                  ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-200"
                  : "bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-muted)]"
              )}
            >
              All Categories
            </button>
            {data?.categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(cat.id)}
                className={clsx(
                  "shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer",
                  categoryFilter === cat.id
                    ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-200"
                    : "bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-muted)]"
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filteredBooks.map((book) => (
              <div key={book.id} className="forge-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-300">
                      {book.category}
                    </span>
                    <div className="text-base font-extrabold mt-0.5">{book.title}</div>
                    <div className="text-xs text-[var(--text-muted)]">{book.author || "Unknown"}</div>
                  </div>
                  <span
                    className={clsx(
                      "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase",
                      book.status === "reading"
                        ? "bg-cyan-500/15 text-cyan-300"
                        : book.status === "finished"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    )}
                  >
                    {book.status}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Progress: {book.currentPage} / {book.totalPages} pages
                </div>
                <div className="flex gap-2">
                  {book.status !== "reading" ? (
                    <button
                      onClick={() => void setBookStatus(book.id, "reading")}
                      className="btn-cyan text-xs flex-1"
                    >
                      Set Active
                    </button>
                  ) : null}
                  {book.status !== "finished" ? (
                    <button
                      onClick={() => void setBookStatus(book.id, "finished")}
                      className="btn-ghost-navy text-xs"
                    >
                      <Check size={14} /> Mark Finished
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {/* Add Book Form */}
          <section className="forge-card p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Add Book to Categorized Library</h3>
            <form onSubmit={addBook} className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  required
                  className="forge-input"
                  placeholder="Book title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <input
                  className="forge-input"
                  placeholder="Author"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  className="forge-input"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                >
                  {data?.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={20}
                  className="forge-input"
                  placeholder="Total pages"
                  value={newTotalPages}
                  onChange={(e) => setNewTotalPages(Number(e.target.value))}
                />
              </div>
              <input
                className="forge-input"
                placeholder="Learning goal (e.g. Master mental models)"
                value={newGoals}
                onChange={(e) => setNewGoals(e.target.value)}
              />
              <textarea
                rows={3}
                className="forge-input py-2.5 min-h-[80px]"
                placeholder="Optional: Paste chapter notes/excerpts (separated by blank lines) so AI Study Companion cites exact sections."
                value={newRawNotes}
                onChange={(e) => setNewRawNotes(e.target.value)}
              />
              <button type="submit" disabled={busy} className="btn-cyan text-xs">
                <Plus size={15} />
                <span>Add Book</span>
              </button>
            </form>
          </section>
        </div>
      ) : null}

      {/* TAB 3: KEY TAKEAWAYS JOURNAL */}
      {tab === "takeaways" ? (
        <div className="space-y-4">
          <section className="forge-card p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-extrabold">
              Capture Key Takeaway {activeBook ? `· ${activeBook.title}` : ""}
            </h3>
            <form onSubmit={addTakeaway} className="space-y-2.5">
              <input
                required
                className="forge-input"
                placeholder="Takeaway headline (e.g. Inversion solves hard problems)"
                value={tkTitle}
                onChange={(e) => setTkTitle(e.target.value)}
              />
              <textarea
                required
                rows={3}
                className="forge-input py-2.5 min-h-[80px]"
                placeholder="Key insight & how you will apply it..."
                value={tkContent}
                onChange={(e) => setTkContent(e.target.value)}
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  className="forge-input"
                  placeholder="Page ref (e.g. pp. 42-44)"
                  value={tkPageRef}
                  onChange={(e) => setTkPageRef(e.target.value)}
                />
                <input
                  className="forge-input"
                  placeholder="Section (e.g. Ch. 3)"
                  value={tkSectionRef}
                  onChange={(e) => setTkSectionRef(e.target.value)}
                />
                <select
                  className="forge-input"
                  value={tkTag}
                  onChange={(e) => setTkTag(e.target.value)}
                >
                  <option>Core Principle</option>
                  <option>Mental Model</option>
                  <option>Actionable</option>
                  <option>Quote</option>
                </select>
              </div>
              <button type="submit" disabled={busy} className="btn-gold text-xs">
                <Plus size={15} />
                <span>Save Takeaway (+15 XP)</span>
              </button>
            </form>
          </section>

          <div className="space-y-3">
            {data?.takeaways.map((tk) => (
              <article key={tk.id} className="forge-card p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300">
                        {tk.book.title}
                      </span>
                      {tk.pageRef ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300">
                          {tk.pageRef}
                        </span>
                      ) : null}
                      {tk.sectionRef ? (
                        <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300">
                          {tk.sectionRef}
                        </span>
                      ) : null}
                      {tk.tag ? (
                        <span className="text-[var(--text-muted)]">· {tk.tag}</span>
                      ) : null}
                    </div>
                    <h4 className="text-sm font-extrabold mt-1.5">{tk.title}</h4>
                  </div>
                  <button
                    onClick={() => void deleteTakeaway(tk.id)}
                    aria-label="Delete takeaway"
                    className="p-1.5 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{tk.content}</p>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 4: AI STUDY COMPANION */}
      {tab === "companion" && activeBook ? (
        <section className="forge-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                <Sparkles size={15} className="text-cyan-400" />
                AI Study Companion · {activeBook.title}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Page {activeBook.currentPage}/{activeBook.totalPages} · Concept clarity, active recall &amp; section references
              </p>
            </div>
            <div className="flex gap-1.5">
              {(["clarify", "recall", "summary"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setAiMode(m)}
                  className={clsx(
                    "px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border cursor-pointer",
                    aiMode === m
                      ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-200"
                      : "bg-[var(--bg-elevated)] border-[var(--border)] text-[var(--text-muted)]"
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              disabled={aiLoading}
              onClick={(e) =>
                void askCompanion(
                  e,
                  `Quiz me with 2 active-recall questions around page ${activeBook.currentPage}.`
                )
              }
              className="btn-ghost-navy text-xs"
            >
              Quiz Me (Active Recall)
            </button>
            <button
              disabled={aiLoading}
              onClick={(e) =>
                void askCompanion(
                  e,
                  `Summarize the key ideas up to page ${activeBook.currentPage} with page references.`
                )
              }
              className="btn-ghost-navy text-xs"
            >
              Distill Current Section
            </button>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {messages.length ? (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={clsx(
                    "p-3.5 rounded-2xl text-xs leading-relaxed",
                    msg.role === "user"
                      ? "bg-blue-500/15 border border-blue-400/30 ml-6"
                      : "bg-[var(--bg-elevated)] border border-[var(--border)] mr-4"
                  )}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-extrabold uppercase tracking-wider text-[10px] text-cyan-300">
                      {msg.role === "user" ? "You" : "AI Study Companion"}
                    </span>
                    {msg.citedRef ? (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                        Ref: {msg.citedRef}
                      </span>
                    ) : null}
                  </div>
                  <div className="space-y-1.5 text-xs leading-relaxed [&_strong]:text-white [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-[var(--bg-base)] [&_code]:text-cyan-300">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                Ask a question about {activeBook.title} or tap &ldquo;Quiz Me&rdquo; for active recall.
              </p>
            )}
          </div>

          <form onSubmit={(e) => void askCompanion(e)} className="flex gap-2">
            <input
              className="forge-input"
              placeholder="Ask for concept clarity, examples, or active recall..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />
            <button type="submit" disabled={aiLoading} className="btn-cyan shrink-0">
              {aiLoading ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
