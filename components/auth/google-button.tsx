"use client";

import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function GoogleButton({
  loading,
  disabled,
  onClick,
}: {
  loading: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      className="h-10 w-full gap-2.5"
      disabled={disabled || loading}
      onClick={onClick}
    >
      {loading ? (
        <LoaderCircle className="animate-spin" />
      ) : (
        <span className="grid size-4 place-items-center rounded-full bg-white font-sans text-[0.62rem] font-bold text-[#4285f4]">
          G
        </span>
      )}
      Continue with Google
    </Button>
  );
}
