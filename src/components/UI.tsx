import React, { useEffect, useRef } from "react";
import { X, ChevronRight, Eye, EyeOff } from "lucide-react";
export function IconButton({
  children,
  label,
  onClick,
  active = false,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  active?: boolean;
}) {
  return (
    <button
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`icon-btn ${active ? "active" : ""} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const old = document.activeElement as HTMLElement;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) {
        const els = Array.from(
          ref.current.querySelectorAll<HTMLElement>(
            'button,input,textarea,select,[tabindex="0"]',
          ),
        ).filter((el) => !el.hasAttribute("disabled"));
        let first = els[0],
          last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      old?.focus();
    };
  }, []);
  return (
    <div
      className="modal-shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${wide ? "wide" : ""}`}
      >
        <header>
          <div>
            <span className="eyebrow">YOUR TEACHING SPACE</span>
            <h2>{title}</h2>
          </div>
          <IconButton label="Close dialog" onClick={onClose}>
            <X size={22} />
          </IconButton>
        </header>
        {children}
      </div>
    </div>
  );
}
export function AnswerReveal({
  title = "Reveal explanation",
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <section className="answer-reveal">
      <button
        className="secondary"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        {open ? <EyeOff size={18} /> : <Eye size={18} />}{" "}
        {open ? "Hide" : title}
        <ChevronRight size={16} />
      </button>
      {open && <div>{children}</div>}
    </section>
  );
}
