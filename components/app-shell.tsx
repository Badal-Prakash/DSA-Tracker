"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
  Code,
  Home,
  Bookmark,
  CircleCheckBig,
  LogOut,
  NotebookPen,
  Target,
  Search,
  Bell,
  Flame,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BottomNavigation } from "@/components/bottom-navigation";
import { AUTH_USER_QUERY_KEY, useAuthUser } from "@/hooks/use-auth-user";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "A2Z Sheet", href: "/sheet/a2z", icon: FileText },
  { name: "SDE Sheet", href: "/sheet/sde", icon: Code },
  { name: "Core Sheet", href: "/sheet/core", icon: BarChart3 },
  { name: "Babbar Sheet", href: "/sheet/babbar", icon: Code },
  { name: "Revision", href: "/revision", icon: Target },
  { name: "Notes", href: "/notes", icon: NotebookPen },
  { name: "Solved", href: "/solved", icon: CircleCheckBig },
  { name: "Bookmarks", href: "/bookmarks", icon: Bookmark },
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
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/30">
      {/* Mobile sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            className="fixed top-4 left-4 z-50 lg:hidden bg-background/80 backdrop-blur-md border shadow-sm"
            size="icon"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0 bg-navy-800 border-r-white/10">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SheetDescription className="sr-only">
            Browse the dashboard, sheets, solved questions, and bookmarks.
          </SheetDescription>
          <SidebarContent
            pathname={pathname}
            onNavigate={() => setSidebarOpen(false)}
            isCollapsed={isCollapsed}
            setIsCollapsed={setIsCollapsed}
          />
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar */}
      <div
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:flex-col transition-all duration-300 ease-in-out border-r border-white/10 bg-navy-800",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        <SidebarContent pathname={pathname} isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
      </div>

      {/* Main content area */}
      <div className={cn(
        "transition-all duration-300 ease-in-out",
        isCollapsed ? "lg:pl-20" : "lg:pl-64"
      )}>
        {/* Glass Navbar */}
        <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-navy-800/60 backdrop-blur-xl px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="lg:hidden flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight">DSA Supreme</span>
            </div>
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/10">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search problems..."
                className="bg-transparent border-none focus:ring-0 text-sm w-64 placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary rounded-full border border-primary/20 text-xs font-medium">
              <Flame className="h-3 w-3" />
              <span>34 Day Streak</span>
            </div>
            <Button variant="ghost" size="icon" className="rounded-full relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-danger rounded-full border-2 border-navy-800" />
            </Button>
            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-primary to-accent border border-white/20 overflow-hidden cursor-pointer">
              <div className="w-full h-full flex items-center justify-center bg-navy-900 text-xs font-bold">B</div>
            </div>
          </div>
        </header>

        <main className="py-8 px-4 sm:px-6 lg:px-8 pb-20 lg:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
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

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });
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
    <div className="flex grow flex-col h-full gap-y-6 overflow-hidden p-4">
      <div className="flex items-center justify-between h-12 px-2">
        {!isCollapsed && (
          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"
          >
            DSA Supreme
          </motion.h1>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex h-8 w-8 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10"
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <nav className="flex flex-1 flex-col gap-y-4">
        <div className="space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group relative flex items-center gap-x-3 rounded-xl p-2.5 text-sm font-medium transition-all duration-200 ease-in-out",
                  isActive
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute inset-0 rounded-xl bg-primary shadow-[0_0_15px_rgba(59,130,246,0.5)]"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <item.icon className={cn(
                  "h-5 w-5 shrink-0 z-10",
                  isActive ? "text-primary-foreground" : "group-hover:text-foreground"
                )} />
                {!isCollapsed && (
                  <span className="z-10">{item.name}</span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4 overflow-hidden relative group">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-28 bg-white/10" />
            <Skeleton className="h-4 w-40 bg-white/10" />
            <Skeleton className="mt-3 h-9 w-full bg-white/10" />
          </div>
        ) : isError ? (
          <QueryError message={error instanceof Error ? error.message : "Failed to load account details."} />
        ) : user ? (
          <div className="space-y-3 relative z-10">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground">
                {user.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-semibold truncate">{user.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-center h-8 text-xs bg-white/5 hover:bg-danger/20 hover:text-danger transition-colors border border-white/5"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              <LogOut className="mr-2 h-3 w-3" />
              {logoutMutation.isPending ? "..." : "Logout"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3 relative z-10">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs font-semibold">Not signed in</p>
            </div>
            <Button asChild className="w-full h-8 text-xs bg-primary hover:bg-primary/80 transition-all shadow-lg shadow-primary/20">
              <Link href="/login" onClick={onNavigate}>
                Login
              </Link>
            </Button>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10 pointer-events-none" />
      </div>
    </div>
  );
}
