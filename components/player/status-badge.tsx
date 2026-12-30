import { STATUS_LABELS } from "@/lib/player/format";
import type { PlayerStatus } from "@/lib/player/types";

export function PlayerStatusBadge({ status }: { status: PlayerStatus }) {
  return (
    <span className={`status-pill status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}
