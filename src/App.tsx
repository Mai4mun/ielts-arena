import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  PanelRightOpen,
  PanelRightClose,
  Columns2,
  Maximize2,
  Minimize2,
  Timer,
  NotebookPen,
  Star,
  Presentation as PresentationIcon,
  ArrowRight,
  X,
  Check,
  ChevronDown,
  GripVertical,
  LayoutPanelLeft,
  BookOpen,
  ArrowLeft,
  Sun,
  Moon,
} from "lucide-react";
import { Navbar, Drawer } from "./components/Navigation";
import { HomePage, ContentPage, BoardLibrary } from "./components/Pages";
import Board from "./components/Board";
import {
  ClassroomTimer,
  TeacherNotes,
  Bookmarks,
} from "./components/Utilities";
import { IconButton } from "./components/UI";
import { useBoards } from "./lib/useBoards";
import { ls, clamp } from "./lib/utils";
import { pages } from "./lib/pages";
import type { Bookmark, SearchEntry } from "./types";
export default function App() {
  const location = useLocation(),
    navigate = useNavigate(),
    path = location.pathname;
  const [dark, setDark] = useState(
      () => ls.get<string>("107-theme", "light") === "dark",
    ),
    [scale, setScale] = useState(() => ls.get("107-scale", 1)),
    [menu, setMenu] = useState(false),
    [split, setSplit] = useState(false),
    [ratio, setRatio] = useState(() => ls.get("107-ratio", 50)),
    [editing, setEditing] = useState(false),
    [focus, setFocus] = useState(false),
    [boardFocus, setBoardFocus] = useState(false),
    [presentation, setPresentation] = useState(false),
    [utility, setUtility] = useState<"notes" | "bookmarks" | null>(null),
    [timer, setTimer] = useState(false),
    [layoutMenu, setLayoutMenu] = useState(false),
    [toast, setToast] = useState(""),
    [dragging, setDragging] = useState(false),
    [bookmarks, setBookmarks] = useState<Bookmark[]>(() =>
      ls.get("107-bookmarks", []),
    );
  const toastTimeout = useRef<ReturnType<typeof setTimeout>>(),
    workspace = useRef<HTMLDivElement>(null),
    pageScroll = useRef<HTMLElement>(null),
    didInitLink = useRef("");
  const dividerTap = useRef({ time: 0, x: 0, y: 0 }),
    dividerStart = useRef({ x: 0, y: 0 }),
    lastTouchCycle = useRef(0);
  const notify = useCallback((s: string) => {
    setToast(s);
    clearTimeout(toastTimeout.current);
    toastTimeout.current = setTimeout(() => setToast(""), 5000);
  }, []);
  const api = useBoards(notify);
  const apiRef = useRef(api);
  apiRef.current = api;
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    ls.set("107-theme", dark ? "dark" : "light");
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", dark ? "#151d21" : "#f7f8f2");
  }, [dark]);
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--font-scale",
      String(clamp(scale, 0.9, 1.5)),
    );
    ls.set("107-scale", scale);
  }, [scale]);
  useEffect(() => ls.set("107-ratio", ratio), [ratio]);
  useEffect(() => ls.set("107-bookmarks", bookmarks), [bookmarks]);
  useEffect(() => () => clearTimeout(toastTimeout.current), []);
  useEffect(() => {
    pageScroll.current?.scrollTo(0, 0);
    setLayoutMenu(false);
  }, [path]);
  useEffect(() => {
    if (!api.ready) return;
    let id = new URLSearchParams(location.search).get("file");
    if (path === "/board" && id && didInitLink.current !== location.key) {
      didInitLink.current = location.key;
      void api.open(id).then(() => setEditing(true));
    }
  }, [api.ready, location.key]);
  const requestFull = async () => {
    try {
      if (
        !document.fullscreenElement &&
        document.documentElement.requestFullscreen
      )
        await document.documentElement.requestFullscreen();
    } catch {
      notify(
        "Browser fullscreen is unavailable. Distraction-free mode is still on.",
      );
    }
  };
  const exitFocus = async () => {
    setFocus(false);
    setBoardFocus(false);
    setPresentation(false);
    if (document.fullscreenElement)
      try {
        await document.exitFullscreen();
      } catch {}
  };
  const toggleFocus = () => {
    if (focus) {
      void exitFocus();
    } else {
      setFocus(true);
      void requestFull();
    }
  };
  const toggleBoardFocus = () => {
    if (boardFocus) {
      void exitFocus();
    } else {
      setBoardFocus(true);
      void requestFull();
    }
  };
  useEffect(() => {
    const full = () => {
      if (!document.fullscreenElement) {
        setFocus(false);
        setBoardFocus(false);
        setPresentation(false);
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFocus(false);
        setBoardFocus(false);
        setPresentation(false);
        setLayoutMenu(false);
      }
    };
    document.addEventListener("fullscreenchange", full);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", full);
      window.removeEventListener("keydown", key);
    };
  }, []);
  const launch = async () => {
    if (!api.doc) await api.create("blank");
    setSplit(true);
  };
  const dedicated = path === "/board" && editing;
  const splitActive = split && path !== "/board" && !boardFocus;
  const boardVisible = dedicated || splitActive || boardFocus;
  const maxBoard = () => {
    if (boardFocus) {
      void exitFocus();
      return;
    }
    setEditing(true);
    navigate("/board");
  };
  const bookmark = (b: Bookmark) => {
    setBookmarks((bs) =>
      bs.some((x) => x.id === b.id)
        ? bs.filter((x) => x.id !== b.id)
        : [{ ...b, addedAt: Date.now() }, ...bs],
    );
    notify(
      bookmarks.some((x) => x.id === b.id)
        ? "Removed from your collection."
        : "Added to your collection.",
    );
  };
  const page = pages.find((p) => p.path === path),
    bookmarkPage = () => {
      if (page)
        bookmark({
          id: path,
          title: page.title,
          path,
          category: page.category,
          addedAt: 0,
        });
    };
  const bookmarkBoard = () => {
    if (api.doc)
      bookmark({
        id: "board:" + api.doc.id,
        title: api.doc.name,
        path: "/board?file=" + api.doc.id,
        category: "Smart Board",
        addedAt: 0,
      });
  };
  const boardEntries: SearchEntry[] = api.boards.map((b) => ({
    id: "board:" + b.id,
    title: b.name,
    category: "Saved board",
    description: `${b.slideCount} slides · locally saved`,
    path: "/board?file=" + b.id,
  }));
  const startResize = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dividerStart.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
  };
  const resize = (e: React.PointerEvent) => {
    if (!dragging) return;
    const r = workspace.current!.getBoundingClientRect();
    setRatio(clamp(Math.round(((e.clientX - r.left) / r.width) * 100), 25, 75));
  };
  const cycle = () => setRatio((r) => (r === 50 ? 65 : r === 65 ? 35 : 50));
  const finishResize = (e: React.PointerEvent) => {
    setDragging(false);
    if (e.pointerType === "mouse") return;
    const a = dividerStart.current;
    if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 12) return;
    const now = Date.now(),
      last = dividerTap.current;
    if (
      now - last.time < 360 &&
      Math.hypot(e.clientX - last.x, e.clientY - last.y) < 25
    ) {
      cycle();
      lastTouchCycle.current = now;
      dividerTap.current = { time: 0, x: 0, y: 0 };
    } else dividerTap.current = { time: now, x: e.clientX, y: e.clientY };
  };
  return (
    <div
      className={`app-shell ${focus ? "app-focus" : ""} ${boardFocus ? "app-board-focus" : ""} ${presentation ? "is-presenting" : ""} ${dragging ? "is-resizing" : ""}`}
    >
      <Navbar
        scale={scale}
        onScale={setScale}
        onFocus={toggleFocus}
        focused={focus}
        onMenu={() => setMenu(true)}
        boardEntries={boardEntries}
      />
      <div
        className={`workspace ${boardVisible ? "has-board" : ""} ${splitActive ? "is-split" : ""}`}
        ref={workspace}
      >
        <main
          ref={pageScroll}
          className={`page-pane ${dedicated || boardFocus ? "pane-hidden" : ""}`}
          style={splitActive ? { width: `${ratio}%` } : undefined}
        >
          {path === "/" ? (
            <HomePage onBoard={() => navigate("/board")} />
          ) : path === "/board" ? (
            <BoardLibrary
              api={api}
              onOpen={() => setEditing(true)}
              notify={notify}
            />
          ) : (
            <ContentPage
              key={path}
              path={path}
              bookmarked={bookmarks.some((b) => b.id === path)}
              onBookmark={bookmarkPage}
            />
          )}
          <footer className="site-footer">
            <div className="footer-mark">
              from batch <b>107</b>
              <span>✳</span>
            </div>
            <span>Made by Maimun Islam Shehad.</span>
            <span>© {new Date().getFullYear()} · All rights reserved.</span>
          </footer>
        </main>
        <div
          className={`split-divider ${!splitActive ? "divider-hidden" : ""}`}
          role="separator"
          aria-label="Resize website and board"
          aria-orientation="vertical"
          tabIndex={0}
          aria-valuenow={ratio}
          aria-valuemin={25}
          aria-valuemax={75}
          onPointerDown={startResize}
          onPointerMove={resize}
          onPointerUp={finishResize}
          onPointerCancel={() => setDragging(false)}
          onDoubleClick={() => {
            if (Date.now() - lastTouchCycle.current > 500) cycle();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              setRatio((r) => clamp(r - 5, 25, 75));
            }
            if (e.key === "ArrowRight") {
              e.preventDefault();
              setRatio((r) => clamp(r + 5, 25, 75));
            }
            if (e.key === "Enter") cycle();
          }}
        >
          <span>
            <GripVertical size={17} />
          </span>
        </div>
        <section
          className={`board-dock ${!boardVisible ? "dock-hidden" : ""}`}
          style={splitActive ? { width: `${100 - ratio}%` } : undefined}
          aria-label="Smart Board workspace"
        >
          <Board
            api={api}
            dark={dark}
            onLibrary={() => {
              setEditing(false);
              navigate("/board");
            }}
            onFocus={toggleBoardFocus}
            focused={boardFocus}
            onMaximize={maxBoard}
            notify={notify}
            onBookmark={bookmarkBoard}
          />
        </section>
      </div>
      {(focus || boardFocus || presentation) && (
        <button className="exit-focus" onClick={() => void exitFocus()}>
          <Minimize2 size={18} /> Exit {presentation ? "presentation" : "focus"}
        </button>
      )}
      {!boardFocus && (
        <div className="classroom-dock no-print">
          <div className="utility-tools">
            <IconButton
              label="Classroom timer"
              active={timer}
              onClick={() => setTimer(!timer)}
            >
              <Timer size={19} />
            </IconButton>
            <IconButton
              label="Private teacher notes"
              active={utility === "notes"}
              onClick={() => setUtility(utility === "notes" ? null : "notes")}
            >
              <NotebookPen size={19} />
            </IconButton>
            <IconButton
              label="Bookmarks"
              active={utility === "bookmarks"}
              onClick={() =>
                setUtility(utility === "bookmarks" ? null : "bookmarks")
              }
            >
              <Star size={19} />
            </IconButton>
            <span className="command-divider" />
            <IconButton
              label={presentation ? "Exit presentation" : "Presentation mode"}
              active={presentation}
              onClick={() => {
                setPresentation(!presentation);
                if (!presentation) void requestFull();
                else void exitFocus();
              }}
            >
              <PresentationIcon size={19} />
            </IconButton>
          </div>
          {path !== "/board" && (
            <div className="split-launcher-wrap">
              {layoutMenu && (
                <div className="layout-menu">
                  <div className="eyebrow">MAKE SPACE FOR TEACHING</div>
                  {[
                    [50, "Side by side", "50 / 50"],
                    [65, "More room for the lesson", "65 / 35"],
                    [35, "More room for ideas", "35 / 65"],
                  ].map(([r, t, s]) => (
                    <button
                      key={r}
                      onClick={() => {
                        void launch();
                        setRatio(+r);
                        setLayoutMenu(false);
                      }}
                    >
                      <Columns2 size={19} />
                      <span>
                        {t}
                        <small>{s}</small>
                      </span>
                      {split && ratio === r && <Check size={17} />}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      setSplit(false);
                      setLayoutMenu(false);
                    }}
                  >
                    <PanelRightClose size={19} />
                    <span>Full-width website</span>
                  </button>
                  <button
                    onClick={() => {
                      if (!api.doc) void api.create("blank");
                      maxBoard();
                      setLayoutMenu(false);
                    }}
                  >
                    <Maximize2 size={19} />
                    <span>Maximize board</span>
                  </button>
                </div>
              )}
              <button
                className={`split-launcher ${split ? "launched" : ""}`}
                onClick={() => {
                  if (split) setLayoutMenu(!layoutMenu);
                  else void launch();
                }}
              >
                <PanelRightOpen size={20} />
                <span>
                  {split ? "Teaching side by side" : "Teach with Smart Board"}
                </span>
                {split ? <ChevronDown size={16} /> : <ArrowRight size={17} />}
              </button>
              {!split && (
                <button
                  className="split-options"
                  aria-label="Split layout options"
                  onClick={() => setLayoutMenu(!layoutMenu)}
                >
                  <ChevronDown size={16} />
                </button>
              )}
            </div>
          )}
          {dedicated && (
            <button className="back-library" onClick={() => setEditing(false)}>
              <ArrowLeft size={16} /> Board library
            </button>
          )}
        </div>
      )}
      {
        <div
          className="timer-position"
          style={{
            display: timer ? "block" : "none",
            ...(boardFocus ? { bottom: 80 } : {}),
          }}
        >
          <ClassroomTimer onClose={() => setTimer(false)} />
        </div>
      }
      {menu && (
        <Drawer
          scale={scale}
          onScale={setScale}
          onClose={() => setMenu(false)}
          dark={dark}
          onTheme={() => setDark(!dark)}
          path={path}
          onBoard={() => setEditing(false)}
        />
      )}
      {utility === "notes" && (
        <TeacherNotes
          path={path}
          onClose={() => setUtility(null)}
          notify={notify}
        />
      )}
      {utility === "bookmarks" && (
        <Bookmarks
          onSaveCurrent={dedicated ? bookmarkBoard : bookmarkPage}
          currentSaved={bookmarks.some(
            (b) => b.id === (dedicated ? "board:" + api.doc?.id : path),
          )}
          items={bookmarks}
          onOpen={(b) => navigate(b.path)}
          onRemove={(id) => setBookmarks((bs) => bs.filter((b) => b.id !== id))}
          onClose={() => setUtility(null)}
        />
      )}
      {toast && (
        <div className="app-toast" role="status">
          <span>✦</span>
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
