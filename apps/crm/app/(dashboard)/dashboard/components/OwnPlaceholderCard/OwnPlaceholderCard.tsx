import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { cn } from "@/lib/utils";

const ownPlaceholderCardDashboardPage = {
  message: cn("text-[13.5px] leading-relaxed text-[var(--tinta-apagada)]"),
};

interface OwnPlaceholderCardProps {
  title: string;
  message: string;
  testId: string;
}

/** A card about the person's own money, empty until the treasury API exists (phase 2). */
export function OwnPlaceholderCard({ title, message, testId }: OwnPlaceholderCardProps) {
  return (
    <BoardCard data-testid={testId} surface="mint">
      <BoardCardHeader title={title} />
      <p className={ownPlaceholderCardDashboardPage.message}>{message}</p>
    </BoardCard>
  );
}
