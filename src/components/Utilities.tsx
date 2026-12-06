import { useState, useEffect, useRef } from "react";
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  X,
  Plus,
  Trash2,
  Star,
  ArrowUpRight,
  NotebookPen,
  LockKeyhole,
  Check,
  Clock3,
} from "lucide-react";
import type { TeacherNote, Bookmark } from "../types";
import { Modal, IconButton } from "./UI";
import { uid, ls, relativeTime } from "../lib/utils";
export function ClassroomTimer({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<"countdown" | "stopwatch">("countdown"),
    [duration, setDuration] = useState(20 * 60),
    [elapsed, setElapsed] = useState(0),
    [running, setRunning] = useState(false),
    [minutes, setMinutes] = useState("20"),
    [seconds, setSeconds] = useState("0");
  const started = useRef(0),
    base = useRef(0),
    [done, setDone] = useState(false);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const n = base.current + (Date.now() - started.current) / 1000;
      if (mode === "countdown" && n >= duration) {
        setElapsed(duration);
        base.current = duration;
        setRunning(false);
        setDone(true);
      } else setElapsed(n);
    };
    tick();
    const t = setInterval(tick, 100);
    return () => clearInterval(t);
  }, [running, mode, duration]);
  const reset = () => {
    setRunning(false);
    setElapsed(0);
    base.current = 0;
    setDone(false);
  };
  const display = Math.max(
      0,
      Math.floor(mode === "countdown" ? duration - elapsed : elapsed),
    ),
    h = Math.floor(display / 3600),
    m = Math.floor((display % 3600) / 60),
    s = display % 60;
  return (
    <div
      className={`timer-widget ${done ? "timer-done" : ""}`}
      role="region"
      aria-label="Classroom timer"
    >
      <header>
        <span>
          <Timer size={17} /> Classroom timer
        </span>
        <IconButton label="Close timer" onClick={onClose}>
          <X size={17} />
        </IconButton>
      </header>
      <div className="timer-modes">
        <button
          className={mode === "countdown" ? "chosen" : ""}
          onClick={() => {
            reset();
            setMode("countdown");
          }}
        >
          Countdown
        </button>
        <button
          className={mode === "stopwatch" ? "chosen" : ""}
          onClick={() => {
            reset();
            setMode("stopwatch");
          }}
        >
          Stopwatch
        </button>
      </div>
      <div className="timer-digits" role="timer">
        {h > 0 && `${String(h).padStart(2, "0")}:`}
        {String(m).padStart(2, "0")}
        <span>:</span>
        {String(s).padStart(2, "0")}
      </div>
      {done && (
        <div className="timer-finished" role="status">
          Time's up. Take a breath. ✨
        </div>
      )}
      {mode === "countdown" && !running && elapsed === 0 && (
        <div className="timer-setup">
          <label>
            <input
              type="number"
              min="0"
              max="999"
              aria-label="Countdown minutes"
              value={minutes}
              onChange={(e) => {
                setMinutes(e.target.value);
                setDuration(
                  Math.max(1, (+e.target.value || 0) * 60 + (+seconds || 0)),
                );
              }}
            />{" "}
            min
          </label>
          <label>
            <input
              type="number"
              min="0"
              max="59"
              aria-label="Countdown seconds"
              value={seconds}
              onChange={(e) => {
                let n = Math.min(59, Math.max(0, +e.target.value));
                setSeconds(String(n));
                setDuration(Math.max(1, (+minutes || 0) * 60 + n));
              }}
            />{" "}
            sec
          </label>
        </div>
      )}
      <div className="timer-actions">
        <IconButton label="Reset timer" onClick={reset}>
          <RotateCcw size={19} />
        </IconButton>
        <button
          className="primary"
          onClick={() => {
            if (running) {
              base.current = elapsed;
              setRunning(false);
            } else {
              if (done) {
                base.current = 0;
                setElapsed(0);
                setDone(false);
              }
              started.current = Date.now();
              setRunning(true);
            }
          }}
        >
          {running ? <Pause size={18} /> : <Play size={18} />}{" "}
          {running ? "Pause" : elapsed > 0 && !done ? "Resume" : "Start"}
        </button>
      </div>
    </div>
  );
}
export function TeacherNotes({
  path,
  onClose,
  notify,
}: {
  path: string;
  onClose: () => void;
  notify: (s: string) => void;
}) {
  const [notes, setNotes] = useState<TeacherNote[]>(() =>
      ls.get("107-teacher-notes", []),
    ),
    [selected, setSelected] = useState("");
  const note = notes.find((n) => n.id === selected);
  useEffect(() => {
    ls.set("107-teacher-notes", notes);
  }, [notes]);
  const mod = (v: Partial<TeacherNote>) =>
    setNotes((ns) =>
      ns.map((n) =>
        n.id === selected ? { ...n, ...v, updatedAt: Date.now() } : n,
      ),
    );
  return (
    <Modal title="Just for the teacher" onClose={onClose} wide>
      <div className="private-note">
        <LockKeyhole size={16} />
        <span>
          Separate from lesson pages. Stored on this device; not
          password-protected.
        </span>
      </div>
      <div className="notes-workspace">
        <aside>
          <button
            className="secondary full"
            onClick={() => {
              const id = uid("note");
              setNotes([
                {
                  id,
                  title: "Untitled note",
                  body: "",
                  page: path,
                  updatedAt: Date.now(),
                },
                ...notes,
              ]);
              setSelected(id);
            }}
          >
            <Plus size={17} /> New note
          </button>
          {notes.map((n) => (
            <button
              className={`note-list-item ${selected === n.id ? "chosen" : ""}`}
              key={n.id}
              onClick={() => setSelected(n.id)}
            >
              <b>{n.title || "Untitled note"}</b>
              <small>{relativeTime(n.updatedAt)}</small>
            </button>
          ))}
        </aside>
        {note ? (
          <div className="note-editor">
            <input
              aria-label="Note title"
              value={note.title}
              placeholder="Give your thought a title"
              onChange={(e) => mod({ title: e.target.value })}
            />
            <textarea
              aria-label="Private teacher note"
              placeholder="A reminder, a plan, a little insight…"
              value={note.body}
              onChange={(e) => mod({ body: e.target.value })}
            />
            <div className="note-editor-footer">
              <small>
                <Check size={14} /> Saved locally
              </small>
              <button
                className="subtle danger"
                onClick={() => {
                  if (confirm("Delete this private note?")) {
                    setNotes(notes.filter((n) => n.id !== selected));
                    setSelected("");
                  }
                }}
              >
                <Trash2 size={16} /> Delete note
              </button>
            </div>
          </div>
        ) : (
          <div className="notes-empty">
            <NotebookPen size={37} strokeWidth={1.3} />
            <h3>A little room for your thoughts.</h3>
            <p>Create or select a private note.</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
export function Bookmarks({
  onSaveCurrent,
  currentSaved,
  items,
  onOpen,
  onRemove,
  onClose,
}: {
  onSaveCurrent: () => void;
  currentSaved: boolean;
  items: Bookmark[];
  onOpen: (b: Bookmark) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal title="Your little collection" onClose={onClose}>
      <p className="modal-intro">Pages and boards you want to come back to.</p>
      <button
        className="secondary full bookmark-current"
        onClick={onSaveCurrent}
      >
        <Star size={17} fill={currentSaved ? "currentColor" : "none"} />
        {currentSaved ? "Unsave current page" : "Save current page"}
      </button>
      {!items.length ? (
        <div className="empty-bookmarks">
          <Star size={38} strokeWidth={1.2} />
          <h3>Keep the good things close.</h3>
          <p>Use the star on a page or board to save it here.</p>
        </div>
      ) : (
        <div className="bookmark-list">
          {items.map((b) => (
            <div key={b.id}>
              <button
                onClick={() => {
                  onOpen(b);
                  onClose();
                }}
              >
                <Star size={18} />
                <span>
                  <b>{b.title}</b>
                  <small>{b.category}</small>
                </span>
                <ArrowUpRight size={17} />
              </button>
              <IconButton
                label={`Remove bookmark ${b.title}`}
                onClick={() => onRemove(b.id)}
              >
                <X size={16} />
              </IconButton>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
