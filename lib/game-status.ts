export type GameStatusValue = "PLAYING" | "COMPLETED" | "ON_HOLD" | "DROPPED" | "PLAN_TO_PLAY";

export const GAME_STATUS_OPTIONS: Array<{
  value: GameStatusValue;
  label: string;
}> = [
  { value: "PLAYING", label: "Playing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "ON_HOLD", label: "On hold" },
  { value: "DROPPED", label: "Dropped" },
  { value: "PLAN_TO_PLAY", label: "Plan to play" },
];

export function gameStatusLabel(status: string) {
  return GAME_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

export function gameStatusClass(status: string) {
  switch (status) {
    case "PLAYING":
      return "border-primary/25 bg-primary/10 text-primary";
    case "COMPLETED":
      return "border-emerald-400/25 bg-emerald-400/10 text-emerald-300";
    case "ON_HOLD":
      return "border-amber-400/25 bg-amber-400/10 text-amber-300";
    case "DROPPED":
      return "border-rose-400/25 bg-rose-400/10 text-rose-300";
    default:
      return "border-border/70 bg-muted/60 text-muted-foreground";
  }
}
