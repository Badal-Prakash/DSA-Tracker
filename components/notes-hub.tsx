"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, FileText, Search } from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShowMoreButton } from "@/components/show-more-button";
import { fetchJson } from "@/lib/client-fetch";
import { deriveProgressStatus } from "@/lib/progress-insights";
import { getProgressQueryKey } from "@/lib/query-keys";
import { cn, difficultyClasses, statusClasses, statusLabel } from "@/lib/utils";
import { Problem, Progress } from "@/types";

const INITIAL_VISIBLE_ITEMS = 6;

function downloadFile(filename: string, contents: string, mimeType: string) {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function escapeCsv(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatNoteHtml(value: string) {
  return value
    .trim()
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map(
      (paragraph) =>
        `<p>${escapeHtml(paragraph).replaceAll("\n", "<br />")}</p>`,
    )
    .join("");
}

export function NotesHub() {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);
  const {
    data: user,
    isLoading: authLoading,
    isError: authError,
    error: authErrorMessage,
  } = useAuthUser();
  const {
    data: progressData = [],
    isLoading: progressLoading,
    isError: progressError,
    error: progressErrorMessage,
  } = useQuery<Progress[]>({
    queryKey: getProgressQueryKey(user?.id),
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
    enabled: Boolean(user?.id),
  });
  const {
    data: allProblems = [],
    isLoading: problemsLoading,
    isError: problemsError,
    error: problemsErrorMessage,
  } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: () => fetchJson<Problem[]>("/api/problems", "Failed to fetch problems"),
  });

  const noteEntries = useMemo(
    () =>
      progressData
        .filter((progress) => progress.notes.trim().length > 0)
        .map((progress) => ({
          progress,
          problem: allProblems.find(
            (problem) => problem._id?.toString() === progress.problemId?.toString(),
          ),
        }))
        .filter((item) => item.problem),
    [allProblems, progressData],
  );

  const filteredEntries = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return noteEntries;
    }

    return noteEntries.filter(({ progress, problem }) =>
      [problem!.title, problem!.topic, progress.notes, problem!.companies.join(" ")]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [noteEntries, search]);
  const visibleEntries = expanded
    ? filteredEntries
    : filteredEntries.slice(0, INITIAL_VISIBLE_ITEMS);
  const hiddenCount = Math.max(0, filteredEntries.length - visibleEntries.length);
  const canExport = noteEntries.length > 0;

  const handleExportCsv = () => {
    if (!canExport) {
      return;
    }

    const rows = [
      ["Title", "Topic", "Difficulty", "Status", "Bookmarked", "Updated At", "Link", "Notes"],
      ...noteEntries.map(({ progress, problem }) => [
        problem!.title,
        problem!.topic,
        problem!.difficulty,
        statusLabel[deriveProgressStatus(progress)],
        progress.bookmarked ? "Yes" : "No",
        progress.updatedAt,
        problem!.link,
        progress.notes,
      ]),
    ]
      .map((row) => row.map((value) => escapeCsv(value)).join(","))
      .join("\n");

    downloadFile("dsa-notes.csv", rows, "text/csv;charset=utf-8");
  };

  const handleExportPdf = () => {
    if (!canExport) {
      return;
    }

    const printWindow = window.open("", "_blank", "width=1200,height=900");

    if (!printWindow) {
      return;
    }

    const generatedAt = new Date().toLocaleString();
    const reportCards = noteEntries
      .map(({ progress, problem }) => {
        const status = deriveProgressStatus(progress);
        const companies = Array.from(
          new Set(problem!.companies.map((company) => company.trim()).filter(Boolean)),
        );
        const difficultyTone =
          problem!.difficulty === "Easy"
            ? "badge-easy"
            : problem!.difficulty === "Medium"
              ? "badge-medium"
              : "badge-hard";
        const statusTone =
          status === "solved"
            ? "badge-solved"
            : status === "attempted"
              ? "badge-attempted"
              : "badge-not-started";

        return `
          <article class="note-card">
            <div class="card-top">
              <div class="card-copy">
                <h2>${escapeHtml(problem!.title)}</h2>
                <div class="badge-row">
                  <span class="badge ${difficultyTone}">${escapeHtml(problem!.difficulty)}</span>
                  <span class="badge ${statusTone}">${escapeHtml(statusLabel[status])}</span>
                  <span class="badge badge-topic">${escapeHtml(problem!.topic)}</span>
                  ${
                    progress.bookmarked
                      ? '<span class="badge badge-bookmark">Bookmarked</span>'
                      : ""
                  }
                </div>
              </div>
              <a href="${escapeHtml(problem!.link)}" target="_blank" rel="noreferrer">Open problem</a>
            </div>
            <div class="meta-row">
              <span><strong>Updated:</strong> ${escapeHtml(
                new Date(progress.updatedAt).toLocaleString(),
              )}</span>
              ${
                companies.length > 0
                  ? `<span><strong>Companies:</strong> ${escapeHtml(companies.join(", "))}</span>`
                  : ""
              }
            </div>
            <div class="note-body">
              ${formatNoteHtml(progress.notes)}
            </div>
          </article>
        `;
      })
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>dsa-notes</title>
          <style>
            :root {
              color-scheme: light;
              --bg: #f3f6fb;
              --surface: #ffffff;
              --surface-soft: #f8fafc;
              --text: #0f172a;
              --muted: #475569;
              --line: #dbe4f0;
              --brand: #0f172a;
              --brand-soft: #e2e8f0;
              --green-bg: #dcfce7;
              --green-text: #166534;
              --amber-bg: #fef3c7;
              --amber-text: #92400e;
              --red-bg: #fee2e2;
              --red-text: #991b1b;
              --blue-bg: #dbeafe;
              --blue-text: #1d4ed8;
              --slate-bg: #e2e8f0;
              --slate-text: #334155;
              --yellow-bg: #fef3c7;
              --yellow-text: #854d0e;
            }

            * {
              box-sizing: border-box;
            }

            html, body {
              margin: 0;
              padding: 0;
              background: var(--bg);
              color: var(--text);
              font-family: "Segoe UI", Inter, Arial, sans-serif;
            }

            body {
              padding: 28px;
            }

            .report-shell {
              max-width: 980px;
              margin: 0 auto;
            }

            .report-header {
              display: flex;
              justify-content: space-between;
              gap: 24px;
              padding: 28px;
              border: 1px solid var(--line);
              border-radius: 24px;
              background:
                radial-gradient(circle at top left, rgba(59, 130, 246, 0.12), transparent 32%),
                linear-gradient(135deg, #ffffff, #f8fbff);
              box-shadow: 0 16px 40px rgba(15, 23, 42, 0.08);
            }

            .eyebrow {
              margin: 0 0 10px;
              font-size: 12px;
              font-weight: 700;
              letter-spacing: 0.14em;
              text-transform: uppercase;
              color: #2563eb;
            }

            h1 {
              margin: 0;
              font-size: 32px;
              line-height: 1.1;
            }

            .report-subtitle {
              margin: 10px 0 0;
              max-width: 620px;
              color: var(--muted);
              font-size: 15px;
              line-height: 1.6;
            }

            .report-summary {
              min-width: 240px;
              display: grid;
              gap: 12px;
              align-content: start;
            }

            .summary-item {
              padding: 14px 16px;
              border: 1px solid var(--line);
              border-radius: 18px;
              background: rgba(255, 255, 255, 0.8);
            }

            .summary-item span {
              display: block;
              margin-bottom: 6px;
              font-size: 12px;
              font-weight: 600;
              letter-spacing: 0.06em;
              text-transform: uppercase;
              color: var(--muted);
            }

            .summary-item strong {
              font-size: 16px;
            }

            .note-grid {
              margin-top: 22px;
              display: grid;
              gap: 18px;
            }

            .note-card {
              border: 1px solid var(--line);
              border-radius: 22px;
              background: var(--surface);
              padding: 22px 24px;
              box-shadow: 0 12px 30px rgba(15, 23, 42, 0.05);
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .card-top {
              display: flex;
              justify-content: space-between;
              gap: 18px;
              align-items: flex-start;
            }

            .card-copy {
              min-width: 0;
            }

            .card-copy h2 {
              margin: 0;
              font-size: 22px;
              line-height: 1.25;
            }

            .card-top a {
              flex-shrink: 0;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              padding: 10px 14px;
              border-radius: 999px;
              border: 1px solid var(--line);
              background: var(--surface-soft);
              color: var(--text);
              font-size: 13px;
              font-weight: 600;
              text-decoration: none;
            }

            .badge-row {
              display: flex;
              flex-wrap: wrap;
              gap: 8px;
              margin-top: 12px;
            }

            .badge {
              display: inline-flex;
              align-items: center;
              padding: 6px 10px;
              border-radius: 999px;
              font-size: 12px;
              font-weight: 700;
            }

            .badge-easy {
              background: var(--green-bg);
              color: var(--green-text);
            }

            .badge-medium {
              background: var(--amber-bg);
              color: var(--amber-text);
            }

            .badge-hard {
              background: var(--red-bg);
              color: var(--red-text);
            }

            .badge-solved {
              background: var(--green-bg);
              color: var(--green-text);
            }

            .badge-attempted {
              background: var(--blue-bg);
              color: var(--blue-text);
            }

            .badge-not-started {
              background: var(--slate-bg);
              color: var(--slate-text);
            }

            .badge-topic {
              background: #eef2ff;
              color: #4338ca;
            }

            .badge-bookmark {
              background: var(--yellow-bg);
              color: var(--yellow-text);
            }

            .meta-row {
              display: flex;
              flex-wrap: wrap;
              gap: 10px 18px;
              margin-top: 16px;
              color: var(--muted);
              font-size: 13px;
              line-height: 1.6;
            }

            .note-body {
              margin-top: 18px;
              padding-top: 18px;
              border-top: 1px solid var(--line);
              color: var(--text);
              font-size: 14px;
              line-height: 1.75;
            }

            .note-body p {
              margin: 0 0 12px;
            }

            .note-body p:last-child {
              margin-bottom: 0;
            }

            @page {
              size: A4;
              margin: 14mm;
            }

            @media print {
              body {
                padding: 0;
                background: #ffffff;
              }

              .report-header,
              .note-card {
                box-shadow: none;
              }
            }

            @media (max-width: 720px) {
              body {
                padding: 16px;
              }

              .report-header,
              .card-top {
                display: block;
              }

              .report-summary {
                margin-top: 18px;
              }

              .card-top a {
                margin-top: 14px;
              }
            }
          </style>
        </head>
        <body>
          <main class="report-shell">
            <section class="report-header">
              <div>
                <p class="eyebrow">DSA Tracker</p>
                <h1>Notes Export</h1>
                <p class="report-subtitle">
                  A clean, print-ready archive of your problem notes with status, difficulty,
                  topic, company context, and last-updated timestamps.
                </p>
              </div>
              <div class="report-summary">
                <div class="summary-item">
                  <span>Total Notes</span>
                  <strong>${noteEntries.length}</strong>
                </div>
                <div class="summary-item">
                  <span>Generated</span>
                  <strong>${escapeHtml(generatedAt)}</strong>
                </div>
              </div>
            </section>
            <section class="note-grid">
              ${reportCards}
            </section>
          </main>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.onafterprint = () => {
      printWindow.close();
    };
    window.setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  if (authLoading || progressLoading || problemsLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (authError) {
    return (
      <QueryError
        message={
          authErrorMessage instanceof Error
            ? authErrorMessage.message
            : "Failed to verify your session."
        }
      />
    );
  }

  if (!user) {
    return null;
  }

  if (progressError || problemsError) {
    return (
      <QueryError
        message={
          progressErrorMessage instanceof Error
            ? progressErrorMessage.message
            : problemsErrorMessage instanceof Error
              ? problemsErrorMessage.message
              : "Failed to load notes."
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card className="rounded-2xl">
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Notes Library</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Search your notes and export them whenever you want.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleExportPdf} disabled={!canExport}>
              <FileText className="mr-2 h-4 w-4" />
              Export PDF
            </Button>
            <Button variant="outline" onClick={handleExportCsv} disabled={!canExport}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, topic, company, or note text..."
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {filteredEntries.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {noteEntries.length === 0
              ? "You haven’t saved any notes yet."
              : "No notes match your current search."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {visibleEntries.map(({ progress, problem }) => {
            const status = deriveProgressStatus(progress);

            return (
              <Card key={progress._id} className="rounded-2xl">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold">{problem!.title}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                            difficultyClasses[problem!.difficulty],
                          )}
                        >
                          {problem!.difficulty}
                        </span>
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                            statusClasses[status],
                          )}
                        >
                          {statusLabel[status]}
                        </span>
                        <span className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium">
                          {problem!.topic}
                        </span>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(problem!.link, "_blank")}
                    >
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Open
                    </Button>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-sm text-muted-foreground">
                    {progress.notes}
                  </p>

                  <p className="mt-4 text-xs text-muted-foreground">
                    Updated {new Date(progress.updatedAt).toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            );
          })}
          <ShowMoreButton
            expanded={expanded}
            hiddenCount={hiddenCount}
            onToggle={() => setExpanded((current) => !current)}
          />
        </div>
      )}
    </div>
  );
}
