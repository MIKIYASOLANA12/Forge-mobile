"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Clock, Code2, FolderGit2, LoaderCircle, Pause, Play, Plus } from "lucide-react";
import { clsx } from "clsx";
import { LearnHubSwitcher } from "@/components/layout/LearnHubSwitcher";

type Milestone = {
  id: string;
  title: string;
  order: number;
  completed: boolean;
};

type Project = {
  id: string;
  name: string;
  stack: string;
  description: string | null;
  status: string;
  milestones: Milestone[];
};

type CodingSession = {
  id: string;
  title: string;
  minutes: number;
  focusBlockTime: string | null;
  completed: boolean;
  project: { id: string; name: string } | null;
};

type CodingData = {
  dateKey: string;
  projects: Project[];
  todaySessions: CodingSession[];
  recentSessions: CodingSession[];
};

export default function CodingPage() {
  const [data, setData] = useState<CodingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Focus timer (45m default)
  const [timerSec, setTimerSec] = useState(45 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // New focus block form
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionMinutes, setSessionMinutes] = useState(45);
  const [sessionProjectId, setSessionProjectId] = useState("");
  const [focusTime, setFocusTime] = useState("19:30");

  // New project form
  const [showNewProject, setShowNewProject] = useState(false);
  const [projName, setProjName] = useState("");
  const [projStack, setProjStack] = useState("TypeScript · Next.js");
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/coding");
      if (res.ok) {
        const d: CodingData = await res.json();
        setData(d);
        if (d.projects[0]) {
          setSessionProjectId((prev) => prev || d.projects[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/coding")
      .then((res) => (res.ok ? res.json() : null))
      .then((d: CodingData | null) => {
        if (!active || !d) return;
        setData(d);
        if (d.projects[0]) {
          setSessionProjectId((prev) => prev || d.projects[0].id);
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
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const toggleSession = async (sessionId: string) => {
    setBusy(true);
    await fetch("/api/coding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_SESSION", sessionId }),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const toggleMilestone = async (milestoneId: string) => {
    setBusy(true);
    await fetch("/api/coding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_MILESTONE", milestoneId }),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const createSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionTitle.trim()) return;
    setBusy(true);
    await fetch("/api/coding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_SESSION",
        title: sessionTitle,
        minutes: sessionMinutes,
        projectId: sessionProjectId || null,
        focusBlockTime: focusTime,
      }),
    });
    setSessionTitle("");
    await load();
    setBusy(false);
  };

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    setBusy(true);
    await fetch("/api/coding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_PROJECT",
        name: projName,
        stack: projStack,
      }),
    });
    setProjName("");
    setShowNewProject(false);
    await load();
    setBusy(false);
  };

  const addMilestone = async (projectId: string) => {
    const title = (milestoneInputs[projectId] || "").trim();
    if (!title) return;
    setBusy(true);
    await fetch("/api/coding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_MILESTONE", projectId, title }),
    });
    setMilestoneInputs((prev) => ({ ...prev, [projectId]: "" }));
    await load();
    setBusy(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[45vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-cyan-400" />
        <span>Loading Coding &amp; Tech...</span>
      </div>
    );
  }

  const mins = Math.floor(timerSec / 60);
  const secs = timerSec % 60;

  return (
    <div className="space-y-5">
      <LearnHubSwitcher />

      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-violet-400">
            Priority 6 · Coding &amp; Technical Skills
          </p>
          <h1 className="text-2xl font-extrabold mt-0.5">Projects, Milestones &amp; Focus</h1>
        </div>
        <button
          onClick={() => setShowNewProject((v) => !v)}
          className="btn-ghost-navy text-xs"
        >
          <Plus size={15} />
          <span>New Project</span>
        </button>
      </header>

      {/* Deep Focus Timer Card */}
      <section className="forge-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-gradient-to-r from-[#0d1424] to-[#141d38]">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Code2 size={14} /> Deep Coding Focus Block
          </div>
          <div className="text-4xl font-black tracking-tight tabular-nums mt-1">
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Uninterrupted coding &amp; deliberate problem solving
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTimerRunning((r) => !r)}
            className="btn-cyan text-xs"
          >
            {timerRunning ? <Pause size={15} /> : <Play size={15} />}
            <span>{timerRunning ? "Pause" : "Start Focus"}</span>
          </button>
          <button
            onClick={() => {
              setTimerRunning(false);
              setTimerSec(45 * 60);
            }}
            className="btn-ghost-navy text-xs"
          >
            Reset 45m
          </button>
        </div>
      </section>

      {/* New Project Form */}
      {showNewProject ? (
        <section className="forge-card p-4 border-cyan-400/30">
          <form onSubmit={createProject} className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
            <input
              required
              className="forge-input"
              placeholder="Project name (e.g. Portfolio API)"
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
            />
            <input
              className="forge-input"
              placeholder="Tech stack"
              value={projStack}
              onChange={(e) => setProjStack(e.target.value)}
            />
            <button type="submit" disabled={busy} className="btn-cyan text-xs">
              Create
            </button>
          </form>
        </section>
      ) : null}

      {/* Today's Coding Focus Blocks */}
      <section className="forge-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Today&apos;s Coding Blocks
          </h2>
          <span className="text-xs font-bold text-cyan-400">
            {data?.todaySessions.filter((s) => s.completed).length || 0}/
            {data?.todaySessions.length || 0} Done
          </span>
        </div>

        <div className="space-y-2">
          {data?.todaySessions.length ? (
            data.todaySessions.map((sess) => (
              <button
                key={sess.id}
                disabled={busy}
                onClick={() => void toggleSession(sess.id)}
                className={clsx(
                  "w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer",
                  sess.completed
                    ? "bg-cyan-500/10 border-cyan-400/35"
                    : "bg-[var(--bg-elevated)] border-[var(--border)]"
                )}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{sess.title}</div>
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 mt-0.5">
                    {sess.project ? <span className="text-violet-300">{sess.project.name}</span> : null}
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> {sess.minutes}m
                    </span>
                    {sess.focusBlockTime ? <span>@ {sess.focusBlockTime}</span> : null}
                  </div>
                </div>
                <span
                  className={clsx(
                    "w-7 h-7 rounded-full flex items-center justify-center shrink-0",
                    sess.completed ? "bg-cyan-400 text-slate-950" : "border border-slate-600"
                  )}
                >
                  {sess.completed ? <Check size={14} /> : null}
                </span>
              </button>
            ))
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No coding block scheduled today yet.</p>
          )}
        </div>

        <form onSubmit={createSession} className="grid gap-2 sm:grid-cols-[1fr_140px_90px_90px_auto] pt-2">
          <input
            required
            className="forge-input"
            placeholder="Practice or build task..."
            value={sessionTitle}
            onChange={(e) => setSessionTitle(e.target.value)}
          />
          <select
            className="forge-input"
            value={sessionProjectId}
            onChange={(e) => setSessionProjectId(e.target.value)}
          >
            <option value="">General Practice</option>
            {data?.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={15}
            className="forge-input"
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
          />
          <input
            className="forge-input"
            value={focusTime}
            onChange={(e) => setFocusTime(e.target.value)}
            placeholder="19:30"
          />
          <button type="submit" disabled={busy} className="btn-cyan text-xs">
            <Plus size={15} />
            <span>Add</span>
          </button>
        </form>
      </section>

      {/* Active Projects & Technical Milestones */}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.projects.map((project) => {
          const doneCount = project.milestones.filter((m) => m.completed).length;
          const total = project.milestones.length;
          const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

          return (
            <section key={project.id} className="forge-card p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-violet-300">
                    <FolderGit2 size={14} />
                    <span>{project.stack}</span>
                  </div>
                  <h3 className="text-lg font-extrabold mt-0.5">{project.name}</h3>
                </div>
                <span className="text-xs font-extrabold text-amber-300">{pct}%</span>
              </div>

              <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-400 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="space-y-1.5">
                {project.milestones.map((ms) => (
                  <button
                    key={ms.id}
                    disabled={busy}
                    onClick={() => void toggleMilestone(ms.id)}
                    className={clsx(
                      "w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left text-xs font-semibold cursor-pointer",
                      ms.completed
                        ? "bg-amber-500/10 border-amber-400/30 text-amber-100 line-through opacity-80"
                        : "bg-[var(--bg-elevated)] border-[var(--border)]"
                    )}
                  >
                    <span className="truncate pr-2">{ms.title}</span>
                    <span
                      className={clsx(
                        "w-5 h-5 rounded-full flex items-center justify-center shrink-0",
                        ms.completed ? "bg-amber-400 text-slate-950" : "border border-slate-600"
                      )}
                    >
                      {ms.completed ? <Check size={12} /> : null}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  className="forge-input text-xs"
                  placeholder="Add technical milestone..."
                  value={milestoneInputs[project.id] || ""}
                  onChange={(e) =>
                    setMilestoneInputs((prev) => ({ ...prev, [project.id]: e.target.value }))
                  }
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void addMilestone(project.id)}
                  className="btn-ghost-navy text-xs shrink-0"
                >
                  <Plus size={14} />
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
