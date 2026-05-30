"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  FileText,
  Code,
  Home,
  Bookmark,
  CircleCheckBig,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "A2Z", href: "/sheet/a2z", icon: FileText },
  { name: "SDE", href: "/sheet/sde", icon: Code },
  { name: "Core", href: "/sheet/core", icon: BarChart3 },
  { name: "Solved", href: "/solved", icon: CircleCheckBig },
  { name: "Saved", href: "/bookmarks", icon: Bookmark },
];

export function BottomNavigation() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t lg:hidden">
      <nav className="flex">
        {navigation.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className={cn(
              "flex-1 flex flex-col items-center justify-center py-3 px-2 text-xs font-medium transition-colors",
              pathname === item.href
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <item.icon className="h-5 w-5 mb-1" />
            <span className="truncate">{item.name}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
