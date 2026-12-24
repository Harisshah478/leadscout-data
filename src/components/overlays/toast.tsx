"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "@/components/ui/icon";

export interface ToastOptions {
  bad?: boolean;
  /** Renders an Undo action and extends the toast to 6s. */
  undo?: () => void;
}

interface ToastItem extends ToastOptions {
  id: number;
  msg: string;
}

type ToastFn = (msg: string, opts?: ToastOptions) => void;

const ToastContext = createContext<ToastFn>(() => {});

export function useToast(): ToastFn {
  return useContext(ToastContext);
}

/** `LS.toast()` — ported behaviour, same markup and timings. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const remove = useCallback((id: number) => {
    setItems((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback<ToastFn>((msg, opts) => {
    const id = ++seq.current;
    setItems((list) => [...list, { id, msg, ...opts }]);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <ToastRow key={t.id} item={t} onDone={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastRow({ item, onDone }: { item: ToastItem; onDone: (id: number) => void }) {
  const { id, msg, bad, undo } = item;
  const done = useRef(false);
  const toast = useToast();

  const kill = useCallback(() => {
    if (done.current) return;
    done.current = true;
    onDone(id);
  }, [id, onDone]);

  useEffect(() => {
    const t = setTimeout(kill, undo ? 6000 : 3200);
    return () => clearTimeout(t);
  }, [kill, undo]);

  return (
    <div className={bad ? "toast toast--bad" : "toast"}>
      <Icon name={bad ? "x" : "check"} />
      <span>{msg}</span>
      {undo && (
        <button
          type="button"
          onClick={() => {
            undo();
            kill();
            toast("Undone");
          }}
        >
          Undo
        </button>
      )}
    </div>
  );
}
