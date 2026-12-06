import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  X,
  Menu,
  Maximize,
  Minimize,
  Moon,
  Sun,
  ChevronDown,
  ArrowUpRight,
  ArrowRight,
  Command,
  ChevronRight,
  Home,
  Presentation,
  Sparkles,
  NotebookPen,
  Languages,
  LibraryBig,
  ClipboardCheck,
  Code2,
} from "lucide-react";
import { pages } from "../lib/pages";
import type { SearchEntry } from "../types";
import { IconButton, Modal } from "./UI";
export function Logo() {
  return (
    <Link className="brand-logo" to="/" aria-label="From Batch 107 home">
      <span>From</span>
      <span>Batch</span>
      <span className="brand-number">
        107
        <svg viewBox="0 0 42 8">
          <path
            d="M2 5Q19 0 40 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <i />
    </Link>
  );
}
export function Navbar({
  scale,
  onScale,
  onFocus,
  focused,
  onMenu,
  boardEntries,
}: {
  scale: number;
  onScale: (n: number) => void;
  onFocus: () => void;
  focused: boolean;
  onMenu: () => void;
  boardEntries: SearchEntry[];
}) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(0),
    [suggest, setSuggest] = useState(true);
  const input = useRef<HTMLInputElement>(null),
    search = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const entries = [
    ...pages.map((p) => ({ ...p, id: p.path })),
    ...boardEntries,
  ];
  const words = query.toLowerCase().trim().split(/\s+/);
  const results = (
    query.trim()
      ? entries.filter((p) =>
          words.every((w) =>
            (p.title + " " + p.category + " " + p.description)
              .toLowerCase()
              .includes(w),
          ),
        )
      : entries.slice(0, 6)
  ).slice(0, 8);
  useEffect(() => {
    if (open) {
      input.current?.focus();
      setSuggest(true);
    }
  }, [open]);
  useEffect(() => setSelected(0), [query]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
        input.current?.focus();
      }
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };
    const out = (e: PointerEvent) => {
      if (search.current && !search.current.contains(e.target as Node))
        setSuggest(false);
    };
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", out);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", out);
    };
  }, []);
  const go = (path: string) => {
    navigate(path);
    setOpen(false);
    setQuery("");
  };
  return (
    <header className={`navbar no-print ${open ? "search-open" : ""}`}>
      <Logo />
      <span className="nav-tagline">
        <span /> YOUR CLASSROOM, REIMAGINED
      </span>
      <div className="nav-controls">
        <div className="font-controls">
          <button
            aria-label="Decrease classroom font size"
            disabled={scale <= 0.9}
            onClick={() => onScale(Math.round((scale - 0.1) * 10) / 10)}
          >
            A<span>−</span>
          </button>
          <span />
          <button
            aria-label="Increase classroom font size"
            disabled={scale >= 1.5}
            onClick={() => onScale(Math.round((scale + 0.1) * 10) / 10)}
          >
            A<span>+</span>
          </button>
        </div>
        <div ref={search} className={`nav-search ${open ? "expanded" : ""}`}>
          {open ? (
            <>
              <Search size={19} />
              <input
                ref={input}
                placeholder="Find your next stop…"
                aria-label="Search website"
                role="combobox"
                aria-expanded={suggest}
                aria-controls="search-results"
                aria-activedescendant={
                  results[selected] ? "search-" + selected : undefined
                }
                value={query}
                onFocus={() => setSuggest(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSuggest(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSelected((i) => (i + 1) % Math.max(1, results.length));
                    setSuggest(true);
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelected(
                      (i) =>
                        (i - 1 + results.length) % Math.max(1, results.length),
                    );
                  }
                  if (e.key === "Enter" && results[selected])
                    go(results[selected].path);
                }}
              />
              <IconButton
                label="Close search"
                onClick={() => {
                  setOpen(false);
                  setQuery("");
                }}
              >
                <X size={17} />
              </IconButton>
              {suggest && (
                <div
                  className="search-results"
                  id="search-results"
                  role="listbox"
                >
                  <div className="search-caption">
                    {query
                      ? "A LITTLE CLOSER TO WHAT YOU NEED"
                      : "WHERE WOULD YOU LIKE TO GO?"}
                  </div>
                  {results.length ? (
                    results.map((r, i) => (
                      <button
                        role="option"
                        aria-selected={i === selected}
                        id={"search-" + i}
                        className={selected === i ? "chosen" : ""}
                        key={r.id}
                        onClick={() => go(r.path)}
                        onPointerMove={() => setSelected(i)}
                      >
                        <span className="search-result-icon">
                          {r.icon ? (
                            <r.icon size={20} />
                          ) : (
                            <Presentation size={20} />
                          )}
                        </span>
                        <span>
                          <b>{r.title}</b>
                          <small>
                            {r.category} · {r.description}
                          </small>
                        </span>
                        <ArrowUpRight size={16} />
                      </button>
                    ))
                  ) : (
                    <p className="search-none">
                      No matches yet. Try a page name or saved board.
                    </p>
                  )}
                  <footer>
                    <span>↑ ↓ to explore</span>
                    <span>↵ to open</span>
                    <span>esc to close</span>
                  </footer>
                </div>
              )}
            </>
          ) : (
            <IconButton label="Search · Ctrl K" onClick={() => setOpen(true)}>
              <Search size={21} />
            </IconButton>
          )}
        </div>
        <IconButton
          label={focused ? "Exit focus mode" : "Enter focus mode"}
          onClick={onFocus}
        >
          {focused ? <Minimize size={21} /> : <Maximize size={21} />}
        </IconButton>
        <IconButton
          className="menu-trigger"
          label="Open navigation menu"
          onClick={onMenu}
        >
          <Menu size={23} />
        </IconButton>
      </div>
    </header>
  );
}
export function Drawer({
  onClose,
  dark,
  onTheme,
  path,
  onBoard,
  scale,
  onScale,
}: {
  onClose: () => void;
  dark: boolean;
  onTheme: () => void;
  path: string;
  onBoard: () => void;
  scale: number;
  onScale: (n: number) => void;
}) {
  const [notes, setNotes] = useState(false);
  const nav = [
    ["/", "Home", Home],
    ["/board", "Smart Board", Presentation],
    ["/introduction", "Introduction", Sparkles],
    ["/notes", "Notes", NotebookPen],
    ["/grammar", "Grammar", Languages],
    ["/cambridge", "Cambridge", LibraryBig],
    ["/mock-test", "Mock Test", ClipboardCheck],
    ["/developer", "Developer", Code2],
  ] as const;
  return (
    <div className="drawer-container">
      <Modal title="Batch 107" onClose={onClose}>
        <div className="drawer-subheading">
          <span>By Maimun Islam</span>
          <button
            className={`theme-switch ${dark ? "is-dark" : ""}`}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            onClick={onTheme}
          >
            <Sun size={16} />
            <Moon size={16} />
            <i>{dark ? <Moon size={15} /> : <Sun size={15} />}</i>
          </button>
        </div>
        <div className="eyebrow drawer-nav-label">MAKE YOURSELF AT HOME</div>
        <nav className="drawer-nav">
          {nav.map(([url, title, Icon], i) => (
            <div
              key={url}
              style={{ animationDelay: `${i * 30}ms` }}
              className="drawer-nav-item"
            >
              <div>
                <Link
                  to={url}
                  onClick={() => {
                    if (url === "/board") onBoard();
                    onClose();
                  }}
                  className={path === url ? "current" : ""}
                >
                  <Icon size={21} />
                  <span>{title}</span>
                  {url !== "/notes" && <ArrowUpRight size={17} />}
                </Link>
                {url === "/notes" && (
                  <IconButton
                    label={notes ? "Collapse Notes" : "Expand Notes"}
                    active={notes}
                    onClick={() => setNotes(!notes)}
                  >
                    <ChevronDown className={notes ? "rotated" : ""} size={18} />
                  </IconButton>
                )}
              </div>
              {url === "/notes" && notes && (
                <div className="drawer-subnav">
                  {["Listening", "Reading", "Writing", "Speaking"].map((t) => (
                    <Link
                      key={t}
                      to={"/notes/" + t.toLowerCase()}
                      onClick={onClose}
                    >
                      {t}
                      <ArrowRight size={14} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="drawer-font">
          <span>Classroom text size</span>
          <div>
            <button
              aria-label="Decrease drawer font size"
              disabled={scale <= 0.9}
              onClick={() => onScale(Math.round((scale - 0.1) * 10) / 10)}
            >
              A−
            </button>
            <small>{Math.round(scale * 100)}%</small>
            <button
              aria-label="Increase drawer font size"
              disabled={scale >= 1.5}
              onClick={() => onScale(Math.round((scale + 0.1) * 10) / 10)}
            >
              A+
            </button>
          </div>
        </div>
        <div className="drawer-bottom">
          <span className="drawer-flower">✳</span>
          <h3>A good place to grow.</h3>
          <p>One lesson. One idea. One step at a time.</p>
          <small>FROM BATCH 107 · WITH A LITTLE HEART</small>
        </div>
      </Modal>
    </div>
  );
}
