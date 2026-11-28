import { useCallback, useState } from "react";

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Clipboard API can be blocked (permissions, embedded webviews); fall back below.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

export function useCopyFeedback(resetMs = 1800) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const copy = useCallback(
    async (text: string) => {
      const copiedOk = await copyText(text);
      setStatus(copiedOk ? "copied" : "failed");
      window.setTimeout(() => setStatus("idle"), resetMs);
    },
    [resetMs],
  );
  return { status, copy };
}

export function copyLabel(status: "idle" | "copied" | "failed", idleLabel: string) {
  return status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : idleLabel;
}
