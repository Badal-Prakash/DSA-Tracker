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
} from "lucide-react";
import { BottomNavigation } from "@/components/bottom-navigation";
import { AUTH_USER_QUERY_KEY, useAuthUser } from "@/hooks/use-auth-user";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "A2Z Sheet", href: "/sheet/a2z", icon: FileText },
  { name: "SDE Sheet", href: "/sheet/sde", icon: Code },
  { name: "Core Sheet", href: "/sheet/core", icon: BarChart3 },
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
  const pathname = usePathname();
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  if (isAuthPage) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            className="fixed top-4 left-4 z-40 lg:hidden"
            size="icon"
          >
            <Menu className="h-6 w-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SheetDescription className="sr-only">
            Browse the dashboard, sheets, solved questions, and bookmarks.
          </SheetDescription>
          <SidebarContent pathname={pathname} onNavigate={() => setSidebarOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col">
        <SidebarContent pathname={pathname} />
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        <main className="py-8 px-4 sm:px-6 lg:px-8 pb-20 lg:pb-8">
          {children}
        </main>
      </div>

      <BottomNavigation />
    </div>
  );
}

interface SidebarContentProps {
  pathname: string;
  onNavigate?: () => void;
}

function SidebarContent({ pathname, onNavigate }: SidebarContentProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, isLoading, isError, error } = useAuthUser();

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to logout");
      }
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
    <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-card px-6 py-8 border-r">
      <div className="flex h-16 shrink-0 items-center">
        <h1 className="text-xl font-bold">DSA Tracker</h1>
      </div>
      <nav className="flex flex-1 flex-col">
        <ul role="list" className="flex flex-1 flex-col gap-y-7">
          <li>
            <ul role="list" className="-mx-2 space-y-1">
              {navigation.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group flex gap-x-3 rounded-2xl p-3 text-sm font-semibold leading-6 transition-colors",
                      pathname === item.href
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <item.icon className="h-6 w-6 shrink-0" />
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        </ul>
      </nav>

      <div className="mt-auto rounded-2xl border border-border bg-muted/30 p-4">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mt-3 h-9 w-full" />
          </div>
        ) : isError ? (
          <QueryError message={error instanceof Error ? error.message : "Failed to load account details."} />
        ) : user ? (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <Button
              variant="outline"
              className="w-full justify-center"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              <LogOut className="mr-2 h-4 w-4" />
              {logoutMutation.isPending ? "Logging out..." : "Logout"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold">Not signed in</p>
              <p className="text-xs text-muted-foreground">
                Sign in to keep your progress private.
              </p>
            </div>
            <Button asChild className="w-full">
              <Link href="/login" onClick={onNavigate}>
                Login
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
