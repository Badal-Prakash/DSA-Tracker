import { notFound } from "next/navigation";
import { ProblemSheetClient } from "@/components/ProblemSheetClient";
import { Filters } from "@/components/filters";
import { requireAuthenticatedUser } from "@/lib/auth";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { SheetAnalytics } from "@/components/sheet-analytics";
import { SheetHeader } from "@/components/sheet-header";

const validSheets = Object.keys(SHEET_SLUG_MAP);

interface SheetPageProps {
  params: Promise<{ type: string }>;
}

export default async function SheetPage({ params }: SheetPageProps) {
  await requireAuthenticatedUser();

  const { type } = await params;

  if (!validSheets.includes(type)) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <SheetHeader type={type} />

      <SheetAnalytics sheet={type} />

      <div className="space-y-6">
        <Filters sheet={type as SheetType} />
        <ProblemSheetClient sheet={type as SheetType} />
      </div>
    </div>
  );
}
