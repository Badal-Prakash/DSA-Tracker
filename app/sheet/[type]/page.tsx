import { notFound } from "next/navigation";
import { ProblemList } from "@/components/problem-list";
import { Filters } from "@/components/filters";
import { requireAuthenticatedUser } from "@/lib/auth";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";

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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold capitalize">{type} Sheet</h1>
        <p className="text-muted-foreground">
          Practice problems from the {type} sheet
        </p>
      </div>

      <Filters sheet={type as SheetType} />
      <ProblemList sheet={type as SheetType} />
    </div>
  );
}
