"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export function Modal({ title, subtitle, onClose, children, variant = "dialog" }: {
  title: string; subtitle?: string; onClose: () => void; children: ReactNode; variant?: "dialog" | "drawer" | "auth";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className={`modal${variant === "dialog" ? "" : ` ${variant}-modal`}`} aria-labelledby={titleId} onCancel={onClose}
    onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="modal-inner">
      <div className="modal-heading">
        <div><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close dialog">✕</button>
      </div>
      {children}
    </div>
  </dialog>;
}
