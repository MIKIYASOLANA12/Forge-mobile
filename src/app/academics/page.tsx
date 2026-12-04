"use client";

import { useEffect, useState } from "react";
import { Check, Clock, GraduationCap, LoaderCircle, Plus, Star } from "lucide-react";
import { clsx } from "clsx";
import { LearnHubSwitcher } from "@/components/layout/LearnHubSwitcher";

type Topic = {
  id: string;
  unitTitle: string;
  title: string;
  status: string;
  confidence: number;
  minutesLogged: number;
};

type Subject = {
  id: string;
  key: string;
  name: string;
  targetMinutesPerDay: number;
  topics: Topic[];
};

type StudyBlock = {
  id: string;
  title: string;
  plannedMinutes: number;
  startTime: string | null;
  completed: boolean;
  subject: { id: string; name: string; key: string };
};

export default function AcademicsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [blocks, setBlocks] = useState<StudyBlock[]>([]);
  const [selectedKey, setSelectedKey] = useState("MATHEMATICS");
  const [loading, setLoading] = useState(true);
  const [newBlockTitle, setNewBlockTitle] = useState("");
  const [newBlockMinutes, setNewBlockMinutes] = useState(45);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await fetch("/api/academics");
      if (res.ok) {
        const d = await res.json();
        setSubjects(d.subjects || []);
        setBlocks(d.todayBlocks || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const activeSubject = subjects.find((s) => s.key === selectedKey) || subjects[0];

  const toggleBlock = async (blockId: string) => {
    await fetch("/api/academics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_BLOCK", blockId }),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
  };

  const addBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !newBlockTitle.trim()) return;
    setSaving(true);
    await fetch("/api/academics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_BLOCK",
        subjectId: activeSubject.id,
        title: newBlockTitle,
        plannedMinutes: newBlockMinutes,
      }),
    });
    setNewBlockTitle("");
    await load();
    setSaving(false);
  };

  const addTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !newTopicTitle.trim()) return;
    setSaving(true);
    await fetch("/api/academics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_TOPIC",
        subjectId: activeSubject.id,
        unitTitle: "Custom Focus",
        title: newTopicTitle,
      }),
    });
    setNewTopicTitle("");
    await load();
    setSaving(false);
  };

  const cycleTopicStatus = async (topic: Topic) => {
    const nextStatus =
      topic.status === "NOT_STARTED"
        ? "IN_PROGRESS"
        : topic.status === "IN_PROGRESS"
          ? "MASTERED"
          : "NOT_STARTED";
    await fetch("/api/academics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_TOPIC", topicId: topic.id, status: nextStatus }),
    });
    await load();
  };

  const setTopicConfidence = async (topicId: string, confidence: number) => {
    await fetch("/api/academics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_TOPIC", topicId, confidence }),
    });
    await load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[45vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-cyan-400" />
        <span>Loading Grade 12 Academics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <LearnHubSwitcher />

      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
            Priority 2 · Grade 12 Exam Prep
          </p>
          <h1 className="text-2xl font-extrabold mt-0.5">Academics &amp; Study Blocks</h1>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center text-blue-300">
          <GraduationCap size={20} />
        </div>
      </header>

      {/* Today's Study Blocks */}
      <section className="forge-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Today&apos;s Study Blocks
          </h2>
          <span className="text-xs font-bold text-cyan-400">
            {blocks.filter((b) => b.completed).length}/{blocks.length} Done
          </span>
        </div>

        <div className="space-y-2">
          {blocks.length ? (
            blocks.map((block) => (
              <button
                key={block.id}
                onClick={() => void toggleBlock(block.id)}
                className={clsx(
                  "w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer",
                  block.completed
                    ? "bg-cyan-500/10 border-cyan-400/35 text-cyan-100"
                    : "bg-[var(--bg-elevated)] border-[var(--border)]"
                )}
              >
                <div className="min-w-0 pr-3">
                  <div className="text-sm font-bold truncate">{block.title}</div>
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 mt-0.5">
                    <span>{block.subject.name}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> {block.plannedMinutes} min
                    </span>
                  </div>
                </div>
                <span
                  className={clsx(
                    "w-7 h-7 rounded-full flex items-center justify-center shrink-0",
                    block.completed ? "bg-cyan-400 text-slate-950" : "border border-slate-600"
                  )}
                >
                  {block.completed ? <Check size={14} /> : null}
                </span>
              </button>
            ))
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No study blocks added for today yet.</p>
          )}
        </div>

        <form onSubmit={addBlock} className="grid grid-cols-1 sm:grid-cols-[1fr_100px_auto] gap-2 pt-2">
          <input
            className="forge-input"
            placeholder={`Add ${activeSubject?.name || "subject"} study block...`}
            value={newBlockTitle}
            onChange={(e) => setNewBlockTitle(e.target.value)}
          />
          <input
            type="number"
            min={10}
            max={180}
            className="forge-input"
            value={newBlockMinutes}
            onChange={(e) => setNewBlockMinutes(Number(e.target.value))}
          />
          <button type="submit" disabled={saving} className="btn-cyan text-xs">
            <Plus size={15} />
            <span>Schedule</span>
          </button>
        </form>
      </section>

      {/* 6 Core Subject Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {subjects.map((subj) => {
          const mastered = subj.topics.filter((t) => t.status === "MASTERED").length;
          const active = subj.key === activeSubject?.key;
          return (
            <button
              key={subj.id}
              onClick={() => setSelectedKey(subj.key)}
              className={clsx(
                "shrink-0 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer",
                active
                  ? "bg-blue-500/15 border-blue-400/50 text-white"
                  : "bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-secondary)]"
              )}
            >
              <div className="text-xs font-extrabold">{subj.name}</div>
              <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                {mastered}/{subj.topics.length} mastered
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Subject Topics */}
      {activeSubject ? (
        <section className="forge-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold">{activeSubject.name} Topics</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Tap status pill to cycle progress · Rate confidence 1–5
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {activeSubject.topics.map((topic) => (
              <div
                key={topic.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-cyan-400">{topic.unitTitle}</div>
                  <div className="text-sm font-bold">{topic.title}</div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => void setTopicConfidence(topic.id, star)}
                        aria-label={`Confidence ${star}`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          size={14}
                          className={
                            star <= topic.confidence
                              ? "text-amber-400 fill-amber-400"
                              : "text-slate-600"
                          }
                        />
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => void cycleTopicStatus(topic)}
                    className={clsx(
                      "px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer",
                      topic.status === "MASTERED"
                        ? "bg-amber-500/15 border-amber-400/40 text-amber-300"
                        : topic.status === "IN_PROGRESS"
                          ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-300"
                          : "bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-muted)]"
                    )}
                  >
                    {topic.status.replace("_", " ")}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={addTopic} className="flex gap-2 pt-2">
            <input
              className="forge-input"
              placeholder={`Add a ${activeSubject.name} topic...`}
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
            />
            <button type="submit" disabled={saving} className="btn-ghost-navy text-xs shrink-0">
              <Plus size={15} />
              <span>Add Topic</span>
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
