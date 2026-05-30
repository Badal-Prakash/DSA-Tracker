"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthUser, AUTH_USER_QUERY_KEY } from "@/hooks/use-auth-user";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  User,
  Lock,
  Target,
  CheckCircle2,
  AlertCircle,
  Flame,
  BookOpen,
  BarChart3,
  Bookmark,
  Save,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "profile" | "goals" | "account";

export function SettingsClient() {
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const { data: user, isLoading: authLoading } = useAuthUser();
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  if (authLoading || statsLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-40 bg-navy-800" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl bg-navy-800" />
          ))}
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "profile", label: "Profile", icon: User },
    { id: "goals", label: "Goals", icon: Target },
    { id: "account", label: "Security", icon: Lock },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your account and preferences</p>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Problems Solved", value: stats?.totalSolved ?? 0, icon: CheckCircle2, color: "text-emerald-400" },
          { label: "Day Streak", value: stats?.streak ?? 0, icon: Flame, color: "text-orange-400" },
          { label: "Bookmarks", value: stats?.bookmarked ?? 0, icon: Bookmark, color: "text-blue-400" },
          { label: "Notes Written", value: stats?.notesCount ?? 0, icon: BookOpen, color: "text-violet-400" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-white/[0.06] bg-navy-800 p-3">
            <div className="flex items-center gap-2 mb-1.5">
              <s.icon className={cn("h-3.5 w-3.5", s.color)} />
              <span className="text-[10px] text-muted-foreground">{s.label}</span>
            </div>
            <p className={cn("text-xl font-bold font-mono", s.color)}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-navy-800 rounded-lg border border-white/[0.06]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all",
              activeTab === tab.id
                ? "bg-primary/15 text-primary border border-primary/20"
                : "text-muted-foreground hover:text-foreground hover:bg-navy-700"
            )}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "profile" && <ProfileTab user={user} queryClient={queryClient} />}
      {activeTab === "goals" && <GoalsTab stats={stats} user={user} queryClient={queryClient} />}
      {activeTab === "account" && <SecurityTab />}
    </div>
  );
}

// ─── Profile Tab ──────────────────────────────────────────────────────────────

function ProfileTab({
  user,
  queryClient,
}: {
  user: { id: string; name: string; email: string } | null | undefined;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const [name, setName] = useState(user?.name ?? "");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      fetchJson("/api/user", "Failed to update profile", {
        method: "PATCH",
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_USER_QUERY_KEY });
      setFeedback({ type: "success", msg: "Profile updated successfully!" });
      setTimeout(() => setFeedback(null), 3000);
    },
    onError: (err: Error) => {
      setFeedback({ type: "error", msg: err.message || "Failed to update profile." });
    },
  });

  return (
    <div className="rounded-xl border border-white/[0.06] bg-navy-800 p-5 space-y-5">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-xl font-bold text-white border-2 border-white/10">
          {user?.name?.charAt(0)?.toUpperCase() ?? "?"}
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">{user?.name}</p>
          <p className="text-xs text-muted-foreground">{user?.email}</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground/70">Display Name</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="h-9 text-sm bg-navy-900 border-white/10 focus:border-primary/40"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground/70">Email Address</label>
          <Input
            value={user?.email ?? ""}
            disabled
            className="h-9 text-sm bg-navy-900/50 border-white/[0.06] text-muted-foreground cursor-not-allowed"
          />
          <p className="text-[10px] text-muted-foreground">Email cannot be changed</p>
        </div>
      </div>

      {feedback && (
        <FeedbackBanner type={feedback.type} msg={feedback.msg} />
      )}

      <Button
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending || !name.trim() || name === user?.name}
        size="sm"
        className="h-8 text-xs"
      >
        <Save className="h-3.5 w-3.5 mr-1.5" />
        {mutation.isPending ? "Saving..." : "Save Changes"}
      </Button>
    </div>
  );
}

// ─── Goals Tab ────────────────────────────────────────────────────────────────

function GoalsTab({
  stats,
  user,
  queryClient,
}: {
  stats: Stats | undefined;
  user: { id: string; name: string; email: string } | null | undefined;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const [dailyGoal, setDailyGoal] = useState(stats?.goal?.dailySolvedTarget ?? 3);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const solvedToday = stats?.goal?.solvedToday ?? 0;
  const totalSolved = stats?.totalSolved ?? 0;
  const totalProblems = stats?.totalProblems ?? 0;
  const progressPct = Math.round(stats?.progressPercentage ?? 0);

  const mutation = useMutation({
    mutationFn: () =>
      fetchJson("/api/user", "Failed to update goal", {
        method: "PATCH",
        body: JSON.stringify({ dailyGoal }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getStatsQueryKey(user?.id) });
      setFeedback({ type: "success", msg: "Daily goal updated!" });
      setTimeout(() => setFeedback(null), 3000);
    },
    onError: (err: Error) => {
      setFeedback({ type: "error", msg: err.message || "Failed to update goal." });
    },
  });

  return (
    <div className="space-y-4">
      {/* Overall progress */}
      <div className="rounded-xl border border-white/[0.06] bg-navy-800 p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Overall Progress</h3>
        </div>
        <div className="flex items-center gap-4 mb-3">
          <div className="relative h-16 w-16 shrink-0">
            <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
              <circle
                cx="18" cy="18" r="15.9" fill="none"
                stroke="hsl(var(--primary))" strokeWidth="3"
                strokeDasharray={`${progressPct} 100`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-bold text-foreground">{progressPct}%</span>
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold font-mono text-foreground">{totalSolved}</p>
            <p className="text-xs text-muted-foreground">of {totalProblems} problems solved</p>
          </div>
        </div>
        <div className="h-1.5 rounded-full bg-navy-900">
          <div
            className="h-1.5 rounded-full bg-primary transition-all duration-700"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Daily goal setting */}
      <div className="rounded-xl border border-white/[0.06] bg-navy-800 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Daily Goal</h3>
        </div>

        {/* Today's progress */}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-navy-900/60 border border-white/[0.05]">
          <div className="text-center">
            <p className="text-xl font-bold font-mono text-primary">{solvedToday}</p>
            <p className="text-[10px] text-muted-foreground">today</p>
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] text-muted-foreground">Daily progress</span>
              <span className="text-[11px] font-mono text-foreground">{solvedToday}/{dailyGoal}</span>
            </div>
            <div className="h-2 rounded-full bg-navy-800">
              <div
                className="h-2 rounded-full bg-primary transition-all duration-500"
                style={{ width: `${Math.min(100, dailyGoal > 0 ? (solvedToday / dailyGoal) * 100 : 0)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Goal slider */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-foreground/70">Problems per day target</label>
            <span className="text-sm font-bold font-mono text-primary">{dailyGoal}</span>
          </div>
          <input
            type="range"
            min={1}
            max={20}
            value={dailyGoal}
            onChange={(e) => setDailyGoal(Number(e.target.value))}
            className="w-full h-1.5 accent-primary rounded-full bg-navy-900 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>1</span>
            <span>5</span>
            <span>10</span>
            <span>15</span>
            <span>20</span>
          </div>
        </div>

        {/* Preset buttons */}
        <div className="flex gap-2 flex-wrap">
          {[1, 3, 5, 10].map((n) => (
            <button
              key={n}
              onClick={() => setDailyGoal(n)}
              className={cn(
                "px-3 py-1 rounded-md text-xs font-medium border transition-all",
                dailyGoal === n
                  ? "bg-primary/15 text-primary border-primary/30"
                  : "bg-navy-900 text-muted-foreground border-white/[0.06] hover:border-white/20 hover:text-foreground"
              )}
            >
              {n}/day
            </button>
          ))}
        </div>

        {feedback && <FeedbackBanner type={feedback.type} msg={feedback.msg} />}

        <Button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          size="sm"
          className="h-8 text-xs"
        >
          <Save className="h-3.5 w-3.5 mr-1.5" />
          {mutation.isPending ? "Saving..." : "Save Goal"}
        </Button>
      </div>
    </div>
  );
}

// ─── Security Tab ─────────────────────────────────────────────────────────────

function SecurityTab() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const mutation = useMutation({
    mutationFn: () => {
      if (newPassword !== confirmPassword) {
        throw new Error("New passwords do not match");
      }
      if (newPassword.length < 6) {
        throw new Error("Password must be at least 6 characters");
      }
      return fetchJson("/api/user", "Failed to update password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    },
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFeedback({ type: "success", msg: "Password updated successfully!" });
      setTimeout(() => setFeedback(null), 3000);
    },
    onError: (err: Error) => {
      setFeedback({ type: "error", msg: err.message || "Failed to update password." });
    },
  });

  return (
    <div className="rounded-xl border border-white/[0.06] bg-navy-800 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Lock className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Change Password</h3>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground/70">Current Password</label>
          <Input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            className="h-9 text-sm bg-navy-900 border-white/10 focus:border-primary/40"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground/70">New Password</label>
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min. 6 characters"
            className="h-9 text-sm bg-navy-900 border-white/10 focus:border-primary/40"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground/70">Confirm New Password</label>
          <Input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat new password"
            className={cn(
              "h-9 text-sm bg-navy-900 border-white/10 focus:border-primary/40",
              confirmPassword && newPassword !== confirmPassword && "border-rose-500/40"
            )}
          />
          {confirmPassword && newPassword !== confirmPassword && (
            <p className="text-[10px] text-rose-400">Passwords do not match</p>
          )}
        </div>
      </div>

      {feedback && <FeedbackBanner type={feedback.type} msg={feedback.msg} />}

      <Button
        onClick={() => mutation.mutate()}
        disabled={
          mutation.isPending ||
          !currentPassword ||
          !newPassword ||
          !confirmPassword ||
          newPassword !== confirmPassword
        }
        size="sm"
        className="h-8 text-xs"
      >
        <Lock className="h-3.5 w-3.5 mr-1.5" />
        {mutation.isPending ? "Updating..." : "Update Password"}
      </Button>
    </div>
  );
}

// ─── Shared ───────────────────────────────────────────────────────────────────

function FeedbackBanner({ type, msg }: { type: "success" | "error"; msg: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 px-3 py-2 rounded-lg text-xs border",
        type === "success"
          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
          : "bg-rose-500/10 border-rose-500/20 text-rose-400"
      )}
    >
      {type === "success" ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      )}
      {msg}
    </div>
  );
}
