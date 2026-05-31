import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ClientToaster } from "@/components/client-toaster";
import { QueryProvider } from "@/components/query-provider";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "DSA Tracker",
  description: "Track your DSA practice progress",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <AppShell>{children}</AppShell>
            <ClientToaster />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}