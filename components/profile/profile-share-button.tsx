"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ProfileShareButton({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = `${window.location.origin}/users/${username}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Profile link copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy the link.");
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={() => void handleShare()}>
      {copied ? <Check /> : <Share2 />}
      {copied ? "Copied" : "Share profile"}
    </Button>
  );
}
