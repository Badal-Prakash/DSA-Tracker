"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Menu,
  BarChart3,
  FileText,
  Code2,
  LayoutDashboard,
  Bookmark,
  CheckSquare,
  LogOut,
  NotebookPen,
  Target,
  Search,
  Bell,
  Flame,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BottomNavigation } from "@/components/bottom-navigation";
import { AUTH_USER_QUERY_KEY, useAuthUser } from "@/hooks/use-auth-user";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "A2Z Sheet", href: "/sheet/a2z", icon: FileText, badge: "Striver" },
  { name: "SDE Sheet", href: "/sheet/sde", icon: Code2 },
  { name: "Core Sheet", href: "/sheet/core", icon: BarChart3 },
  { name: "Babbar Sheet", href: "/sheet/babbar", icon: Code2 },
  { name: "Revision", href: "/revision", icon: Target },
  { name: "Notes", href: "/notes", icon: NotebookPen },
  { name: "Solved Problems", href: "/solved", icon: CheckSquare },
  { name: "Bookmarks", href: "/bookmarks", icon: Bookmark },
  { name: "Settings", href: "/settings", icon: Settings },
];

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  if (isAuthPage) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-navy-950 text-foreground selection:bg-primary/30 dark">
      {/* Mobile sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            className="fixed top-3 left-3 z-50 lg:hidden h-8 w-8 bg-navy-800 border border-white/10 hover:bg-navy-700"
            size="icon"
          >
            <Menu className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0 bg-navy-900 border-r border-white/[0.07]">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Main navigation menu</SheetDescription>
          <SidebarContent
            pathname={pathname}
            onNavigate={() => setSidebarOpen(false)}
            isCollapsed={false}
            setIsCollapsed={setIsCollapsed}
          />
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar */}
      <div
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:flex-col transition-all duration-200 ease-in-out sidebar-glow bg-navy-900",
          isCollapsed ? "w-[60px]" : "w-[220px]"
        )}
      >
        <SidebarContent pathname={pathname} isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
      </div>

      {/* Main content */}
      <div className={cn(
        "transition-all duration-200 ease-in-out min-h-screen bg-navy-950",
        isCollapsed ? "lg:pl-[60px]" : "lg:pl-[220px]"
      )}>
        {/* Top navbar */}
        <TopNavbar />

        <main className="py-5 px-4 sm:px-5 lg:px-6 pb-20 lg:pb-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNavigation />
    </div>
  );
}

function TopNavbar() {
  const { data: user } = useAuthUser();
  const { data: stats } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  const streak = stats?.streak ?? 0;
  const solvedToday = stats?.goal?.solvedToday ?? 0;
  const dailyTarget = stats?.goal?.dailySolvedTarget ?? 3;
  const dailyPct = Math.min(100, dailyTarget > 0 ? (solvedToday / dailyTarget) * 100 : 0);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.06] bg-navy-900/80 backdrop-blur-xl h-12 flex items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <div className="lg:hidden">
          <span className="font-bold text-sm tracking-tight">DSA Supreme</span>
        </div>
        <div className="hidden lg:flex items-center gap-2 h-7 px-3 bg-navy-800 rounded-md border border-white/[0.07] focus-within:border-primary/40 transition-colors">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search problems, topics, sheets..."
            className="bg-transparent border-none focus:ring-0 text-xs w-56 placeholder:text-muted-foreground/60 outline-none"
          />
          <kbd className="text-[10px] text-muted-foreground/50 border border-white/10 rounded px-1 font-mono">⌘K</kbd>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {streak > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 h-7 bg-orange-500/10 text-orange-400 rounded-md border border-orange-500/20 text-xs font-medium">
            <Flame className="h-3 w-3" />
            <span>{streak} Day Streak</span>
          </div>
        )}
        {/* Daily goal — real data */}
        <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
          <span className="text-[11px] font-medium text-foreground/70">Daily Goal</span>
          <div className="w-24 h-1.5 rounded-full bg-navy-700">
            <div
              className="h-1.5 rounded-full bg-primary transition-all duration-500"
              style={{ width: `${dailyPct}%` }}
            />
          </div>
          <span className="font-mono text-[11px] text-foreground">
            {solvedToday}/{dailyTarget}
          </span>
        </div>
        <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md relative text-muted-foreground hover:text-foreground">
          <Bell className="h-4 w-4" />
        </Button>
        <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-[11px] font-bold text-white cursor-pointer border border-white/20">
          {user?.name?.charAt(0)?.toUpperCase() ?? "?"}
        </div>
      </div>
    </header>
  );
}

interface SidebarContentProps {
  pathname: string;
  onNavigate?: () => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

function SidebarContent({ pathname, onNavigate, isCollapsed, setIsCollapsed }: SidebarContentProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, isLoading, isError, error } = useAuthUser();

  const { data: stats } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  const streak = stats?.streak ?? 0;

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Failed to logout");
    },
    onSuccess: () => {
      queryClient.setQueryData(AUTH_USER_QUERY_KEY, null);
      queryClient.removeQueries({ queryKey: ["progress"] });
      queryClient.removeQueries({ queryKey: ["stats"] });
      router.push("/login");
      router.refresh();
    },
  });

  useEffect(() => {
    if (!isLoading && user === null) {
      queryClient.removeQueries({ queryKey: ["progress"] });
      queryClient.removeQueries({ queryKey: ["stats"] });
      router.replace("/login");
      router.refresh();
    }
  }, [isLoading, queryClient, router, user]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Logo */}
      <div className="flex items-center justify-between h-12 px-3 border-b border-white/[0.06] shrink-0">
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-[10px] font-bold text-white">
              D
            </div>
            <span className="text-sm font-bold tracking-tight bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
              DSA Supreme
            </span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex h-6 w-6 rounded text-muted-foreground hover:text-foreground hover:bg-navy-800"
        >
          {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </Button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 space-y-0.5 px-2">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all",
                isActive
                  ? "bg-primary/15 text-primary border border-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-navy-800"
              )}
            >
              <item.icon className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-primary" : "")} />
              {!isCollapsed && (
                <span className="flex-1 truncate">{item.name}</span>
              )}
              {!isCollapsed && item.badge && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-sm bg-primary/20 text-primary font-semibold">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="shrink-0 border-t border-white/[0.06] p-3">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-24 bg-white/10" />
            <Skeleton className="h-3 w-32 bg-white/10" />
          </div>
        ) : isError ? (
          <QueryError message={error instanceof Error ? error.message : "Failed to load account."} />
        ) : user ? (
          <div className="space-y-2">
            {!isCollapsed && (
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                  {user.name.charAt(0)}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold truncate leading-tight">{user.name}</p>
                  <p className="text-[10px] text-muted-foreground truncate leading-tight">{user.email}</p>
                </div>
              </div>
            )}
            {!isCollapsed && streak > 0 && (
              <div className="flex items-center gap-1.5 text-[10px] text-orange-400">
                <Flame className="h-3 w-3" />
                <span className="font-semibold">{streak} Day Streak</span>
              </div>
            )}
            <Button
              variant="ghost"
              className="w-full justify-start h-7 text-xs text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors px-2"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              <LogOut className="h-3 w-3 mr-2" />
              {!isCollapsed && (logoutMutation.isPending ? "..." : "Logout")}
            </Button>
          </div>
        ) : (
          <Button asChild className="w-full h-7 text-xs">
            <Link href="/login" onClick={onNavigate}>Login</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
