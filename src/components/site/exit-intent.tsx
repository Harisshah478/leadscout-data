"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Modal } from "@/components/overlays/modal";

const PAGES = ["/", "/pricing"];

/** Exit-intent offer — desktop only, once per session, home and pricing only. */
export function ExitIntent() {
  const pathname = usePathname();
  const router = useRouter();
  const enabled = PAGES.includes(pathname);
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState("");
  const shown = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    try {
      shown.current = sessionStorage.getItem("ls2-exit") === "1";
    } catch {
      /* private mode */
    }

    function onOut(e: MouseEvent) {
      if (shown.current || e.relatedTarget || e.clientY > 8 || innerWidth < 900) return;
      shown.current = true;
      try {
        sessionStorage.setItem("ls2-exit", "1");
      } catch {
        /* private mode */
      }
      setOpen(true);
    }

    document.addEventListener("mouseout", onOut);
    return () => document.removeEventListener("mouseout", onOut);
  }, [enabled]);

  if (!enabled) return null;

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Before you go: a free sample in your niche"
      desc="Tell us who you sell to and we'll hand-build 25 verified contacts for you, on top of your 100 free credits."
      ok="Get my free sample"
      cancel="No thanks"
      onOk={() => {
        const v = who.trim();
        router.push(`/signup?sample=1${v ? `&q=${encodeURIComponent(v.slice(0, 120))}` : ""}`);
        setOpen(false);
      }}
    >
      <div className="field">
        <label htmlFor="ex-who">Who do you want to reach?</label>
        <input
          className="input"
          id="ex-who"
          placeholder="e.g. Hospital administrators in Karachi"
          value={who}
          onChange={(e) => setWho(e.target.value)}
        />
      </div>
    </Modal>
  );
}
