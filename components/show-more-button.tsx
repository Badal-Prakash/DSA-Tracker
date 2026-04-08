"use client";

import { Button } from "@/components/ui/button";

interface ShowMoreButtonProps {
  expanded: boolean;
  hiddenCount: number;
  onToggle: () => void;
}

export function ShowMoreButton({
  expanded,
  hiddenCount,
  onToggle,
}: ShowMoreButtonProps) {
  if (!expanded && hiddenCount <= 0) {
    return null;
  }

  return (
    <div className="flex justify-center pt-2">
      <Button type="button" variant="outline" onClick={onToggle}>
        {expanded ? "Show less" : `Show more (${hiddenCount})`}
      </Button>
    </div>
  );
}
