import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  Sparkles,
  Plus,
  Upload,
  Presentation,
  FolderOpen,
  Clock3,
  MoreHorizontal,
  Pencil,
  Copy,
  Trash2,
  LayoutGrid,
  Star,
  BookOpen,
  Check,
  Layers,
  ChevronRight,
} from "lucide-react";
import { pages, homePages, subPages } from "../lib/pages";
import { TEMPLATES } from "../lib/boardTemplates";
import { relativeTime } from "../lib/utils";
import type { BoardsAPI } from "../lib/useBoards";
import type { BackgroundKind, Bookmark } from "../types";
import { IconButton, Modal } from "./UI";
export function ClassroomArt() {
  return (
    <div className="classroom-art" aria-hidden="true">
      <div className="art-orbit orbit-one" />
      <div className="art-orbit orbit-two" />
      <span className="art-spark spark-one">✳</span>
      <span className="art-spark spark-two">✦</span>
      <span className="art-dot" />
      <div className="art-note note-one">
        a little progress,
        <br />
        <b>every day.</b>
        <svg width="62" height="19" viewBox="0 0 62 19">
          <path
            d="M3 9Q30 0 59 8M7 16Q30 7 51 13"
            stroke="#d5e995"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="art-board">
        <div className="art-board-bar">
          <i />
          <i />
          <i />
          <span>YOUR NEXT CHAPTER</span>
        </div>
        <svg viewBox="0 0 340 205">
          <path
            d="M38 67Q84 4 115 73T185 74"
            stroke="#95bfae"
            strokeWidth="2"
            strokeDasharray="5 5"
            fill="none"
          />
          <path
            d="M48 140Q138 108 215 143"
            fill="none"
            stroke="#e5ebde"
            strokeWidth="24"
            strokeLinecap="round"
          />
          <text
            x="28"
            y="113"
            fill="#25372f"
            fontSize="45"
            fontFamily="system-ui"
            fontWeight="750"
            letterSpacing="-3"
          >
            you got this.
          </text>
          <path
            d="m247 47 9-19 9 19 20 3-15 15 4 21-18-10-19 10 4-21-15-15Z"
            fill="#e9bd71"
            stroke="#324339"
            strokeWidth="2"
          />
          <path
            d="M239 159q26-29 50-12m-6-12 11 13-15 9"
            stroke="#566a5c"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="m45 166 4 8 9 2-7 6 2 9-8-5-8 5 2-9-7-6 9-2Z"
            fill="#b2a1cb"
          />
        </svg>
        <div className="art-board-foot">
          <span>
            <i /> A space to grow
          </span>
          <span>107 ↗</span>
        </div>
      </div>
      <div className="art-note note-two">
        <span>✎</span> ideas live here.
      </div>
      <div className="art-pencil" />
    </div>
  );
}
export function HomePage({ onBoard }: { onBoard: () => void }) {
  const [dropdown, setDropdown] = useState("");
  const skills = homePages.slice(1, 5),
    resources = homePages.slice(5);
  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow hero-eyebrow">
            <span className="live-dot" /> A LITTLE AMBITION. A WORLD OF
            POSSIBILITY.
          </div>
          <h1>
            IELTS{" "}
            <span className="heaven-word">
              Heaven
              <svg viewBox="0 0 320 18">
                <path
                  d="M4 12Q156-5 316 8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="title-star">✧</span>
          </h1>
          <p className="hero-byline">
            By Maimun Islam <span>— your next chapter starts here.</span>
          </p>
          <div className="hero-actions">
            <Link className="primary" to="/introduction">
              Let's get started <ArrowUpRight size={19} />
            </Link>
            <button className="text-link" onClick={onBoard}>
              <Presentation size={19} /> Open Smart Board{" "}
              <ArrowRight size={15} />
            </button>
          </div>
          <div className="hero-footnote">
            <span className="mini-avatars">
              <b>M</b>
              <b>1</b>
              <b>0</b>
              <b>7</b>
            </span>
            <span>
              Made for big dreams.
              <br />
              <strong>And the classrooms that shape them.</strong>
            </span>
          </div>
        </div>
        <ClassroomArt />
      </section>
      <section className="skills-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">FOUR SKILLS. ONE BIG JOURNEY.</div>
            <h2>
              Find your starting point<span className="heading-dot">.</span>
            </h2>
          </div>
          <span className="section-side">
            A little better, every session <Sparkles size={17} />
          </span>
        </div>
        <div className="skills-grid">
          {skills.map((p, i) => {
            const Icon = p.icon,
              subs = subPages(p.path);
            return (
              <article
                key={p.path}
                className={`skill-card ${p.color} card-lift`}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <Link to={p.path} className="skill-main">
                  <div className="card-topline">
                    <span className="skill-icon">
                      <Icon strokeWidth={1.6} />
                    </span>
                    <span className="card-number">0{i + 1}</span>
                  </div>
                  <div className="skill-bottom">
                    <span>
                      <h3>{p.title}</h3>
                      <p>{p.description}</p>
                    </span>
                    {!subs.length && <ArrowUpRight size={22} />}
                  </div>
                </Link>
                {subs.length > 0 && (
                  <>
                    <button
                      className={`card-dropdown ${dropdown === p.path ? "opened" : ""}`}
                      aria-label={`Show ${p.title} sections`}
                      aria-expanded={dropdown === p.path}
                      onClick={() =>
                        setDropdown(dropdown === p.path ? "" : p.path)
                      }
                    >
                      <ChevronDown size={19} />
                    </button>
                    {dropdown === p.path && (
                      <div className="card-submenu">
                        {subs.map((s) => (
                          <Link
                            key={s.path}
                            to={s.path}
                            onClick={() => setDropdown("")}
                          >
                            {s.title.replace(p.title + " ", "")}
                            <ArrowUpRight size={15} />
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>
      <section className="resources-section">
        <div className="section-heading compact">
          <h2>
            The rest of your toolkit<span className="heading-dot">.</span>
          </h2>
          <span className="section-side">
            Good things to have by your side.
          </span>
        </div>
        <div className="resources-grid">
          {resources.map((p) => {
            const Icon = p.icon;
            return (
              <Link
                key={p.path}
                to={p.path}
                className={`resource-card ${p.color} card-lift`}
              >
                <span className="resource-icon">
                  <Icon size={23} strokeWidth={1.6} />
                </span>
                <span>
                  <h3>{p.title}</h3>
                  <small>{p.category}</small>
                </span>
                <ArrowUpRight size={17} />
              </Link>
            );
          })}
        </div>
        <Link className="intro-card" to="/introduction">
          <span className="intro-icon">
            <Sparkles size={23} />
          </span>
          <span>
            <b>First time here? Make yourself at home.</b>
            <small>Start with an introduction to your learning space.</small>
          </span>
          <span className="intro-arrow">
            Introduction <ArrowRight size={18} />
          </span>
        </Link>
      </section>
    </div>
  );
}
export function ContentPage({
  path,
  bookmarked,
  onBookmark,
}: {
  path: string;
  bookmarked: boolean;
  onBookmark: () => void;
}) {
  const p = pages.find((p) => p.path === path);
  if (!p)
    return (
      <section className="content-page">
        <h1>Page not found</h1>
        <Link className="primary" to="/">
          Back home
        </Link>
      </section>
    );
  const Icon = p.icon,
    subs = subPages(path);
  return (
    <div className="content-page">
      <nav className="breadcrumb">
        <Link to="/">Your classroom</Link>
        <ChevronRight size={14} />
        <span>{p.title}</span>
      </nav>
      <div className="content-heading">
        <div>
          <div className="eyebrow">{p.category.toUpperCase()}</div>
          <h1>
            {p.title}
            <span className="heading-dot">.</span>
          </h1>
          <p>{p.description}</p>
        </div>
        <IconButton
          label={bookmarked ? "Remove bookmark" : "Bookmark this page"}
          active={bookmarked}
          onClick={onBookmark}
        >
          <Star size={22} fill={bookmarked ? "currentColor" : "none"} />
        </IconButton>
      </div>
      {path === "/developer" ? (
        <div className="developer-card">
          <div className="developer-monogram">
            MI<span>↗</span>
          </div>
          <div className="eyebrow">THE PERSON BEHIND THE PIXELS</div>
          <h2>Maimun Islam Shehad</h2>
          <p>Developer · From Batch 107</p>
          <div className="developer-line" />
          <p>IELTS Heaven</p>
          <b>By Maimun Islam</b>
        </div>
      ) : (
        <>
          {subs.length > 0 && (
            <div className="subpage-grid">
              {subs.map((s) => (
                <Link className="resource-card" key={s.path} to={s.path}>
                  <s.icon size={24} />
                  <b>{s.title.replace(p.title + " ", "")}</b>
                  <ArrowUpRight size={19} />
                </Link>
              ))}
            </div>
          )}
          <div className="empty-content">
            <div className="empty-icon">
              <Icon size={36} strokeWidth={1.3} />
              <span>✦</span>
            </div>
            <div className="eyebrow">ROOM FOR SOMETHING GREAT</div>
            <h2>Your next lesson belongs here.</h2>
            <p>
              This space is ready for your teaching material.
              <br />
              No lessons have been added yet.
            </p>
            <span className="empty-badge">
              <span className="live-dot" /> Ready when you are
            </span>
          </div>
        </>
      )}
    </div>
  );
}
export function BoardLibrary({
  api,
  onOpen,
  notify,
}: {
  api: BoardsAPI;
  onOpen: () => void;
  notify: (s: string) => void;
}) {
  const [gallery, setGallery] = useState(false),
    [menu, setMenu] = useState(""),
    [filter, setFilter] = useState("all");
  const input = useRef<HTMLInputElement>(null);
  const create = async (bg: BackgroundKind) => {
    await api.create(bg);
    setGallery(false);
    onOpen();
  };
  return (
    <div className="library-page">
      <nav className="breadcrumb">
        <Link to="/">Your classroom</Link>
        <ChevronRight size={14} />
        <span>Smart Board</span>
      </nav>
      <div className="content-heading">
        <div>
          <div className="eyebrow">BIG IDEAS NEED A LITTLE SPACE</div>
          <h1>
            Your thinking space<span className="heading-dot">.</span>
          </h1>
          <p>Sketch it. Explain it. Make it click.</p>
        </div>
        <button className="primary" onClick={() => void create("blank")}>
          <Plus size={19} /> Create new board
        </button>
      </div>
      <div className="board-start-grid">
        <button className="new-board-tile" onClick={() => void create("blank")}>
          <span className="new-board-art">
            <Plus size={40} />
            <i>✧</i>
          </span>
          <h3>Blank board</h3>
          <p>A fresh canvas. Endless possibilities.</p>
          <span>
            Start from scratch <ArrowUpRight size={18} />
          </span>
        </button>
        <button className="template-tile" onClick={() => setGallery(true)}>
          <div className="template-miniatures">
            <i />
            <i />
            <i />
          </div>
          <h3>A little head start</h3>
          <p>Ten thoughtfully simple templates.</p>
          <span>
            Explore template gallery <ArrowUpRight size={18} />
          </span>
        </button>
        <button className="import-tile" onClick={() => input.current?.click()}>
          <Upload size={32} strokeWidth={1.5} />
          <h3>Pick up where you left off</h3>
          <p>Import a board backup from your device.</p>
          <span>
            Import JSON <ArrowUpRight size={18} />
          </span>
        </button>
      </div>
      <div className="library-tabs">
        <div>
          <button
            className={filter === "all" ? "chosen" : ""}
            onClick={() => setFilter("all")}
          >
            <FolderOpen size={17} /> Saved boards{" "}
            <span>{api.boards.length}</span>
          </button>
          <button
            className={filter === "recent" ? "chosen" : ""}
            onClick={() => setFilter("recent")}
          >
            <Clock3 size={17} /> Recently opened
          </button>
        </div>
        <button className="subtle" onClick={() => void api.refresh()}>
          <LayoutGrid size={17} /> Refresh
        </button>
      </div>
      {!api.ready ? (
        <div className="empty-library">Opening your workspace…</div>
      ) : !api.boards.length ? (
        <div className="empty-library">
          <FolderOpen size={32} strokeWidth={1.3} />
          <h3>A clean slate feels good.</h3>
          <p>Your saved boards will feel right at home here.</p>
          <button className="text-link" onClick={() => void create("blank")}>
            Create your first board <ArrowRight size={16} />
          </button>
        </div>
      ) : (
        <div className="saved-grid">
          {(filter === "recent"
            ? api.recent
                .map((id) => api.boards.find((b) => b.id === id))
                .filter(Boolean)
            : api.boards
          ).map(
            (b) =>
              b && (
                <article className="saved-board" key={b.id}>
                  <button
                    className="saved-preview"
                    onClick={async () => {
                      await api.open(b.id);
                      onOpen();
                    }}
                  >
                    <Presentation size={42} strokeWidth={1.2} />
                    <span>
                      {b.slideCount} {b.slideCount === 1 ? "slide" : "slides"}
                    </span>
                  </button>
                  <div className="saved-board-info">
                    <button
                      onClick={async () => {
                        await api.open(b.id);
                        onOpen();
                      }}
                    >
                      <h3>{b.name}</h3>
                      <small>Edited {relativeTime(b.updatedAt)}</small>
                    </button>
                    <IconButton
                      label={`Options for ${b.name}`}
                      onClick={() => setMenu(menu === b.id ? "" : b.id)}
                    >
                      <MoreHorizontal size={20} />
                    </IconButton>
                    {menu === b.id && (
                      <div className="file-menu">
                        <button
                          onClick={() => {
                            const n = prompt("Board name", b.name);
                            if (n) void api.rename(b.id, n);
                            setMenu("");
                          }}
                        >
                          <Pencil size={16} /> Rename
                        </button>
                        <button
                          onClick={() => {
                            void api.duplicate(b.id);
                            setMenu("");
                          }}
                        >
                          <Copy size={16} /> Duplicate
                        </button>
                        <button
                          className="danger"
                          onClick={() => {
                            if (
                              confirm(
                                `Permanently delete “${b.name}”? Export a backup first if you need it.`,
                              )
                            )
                              void api.remove(b.id);
                            setMenu("");
                          }}
                        >
                          <Trash2 size={16} /> Delete board
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ),
          )}
        </div>
      )}
      <p className="storage-note">
        <LockKeyholeIcon /> Saved locally in this browser. Not synced across
        devices. Export backups to keep your work safe.
      </p>
      <input
        ref={input}
        hidden
        type="file"
        accept=".json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) {
            await api.importBoard(f);
            onOpen();
          }
        }}
      />
      {gallery && (
        <Modal
          title="A head start for every idea"
          onClose={() => setGallery(false)}
          wide
        >
          <p className="modal-intro">
            Choose a canvas. Make it your own. No pre-filled lessons.
          </p>
          <div className="template-gallery">
            {TEMPLATES.map((t) => (
              <button key={t.id} onClick={() => void create(t.id)}>
                <div className={`template-preview template-${t.id}`}>
                  <span>{t.emoji}</span>
                </div>
                <h3>{t.name}</h3>
                <p>{t.description}</p>
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
function LockKeyholeIcon() {
  return <span aria-hidden="true">◈</span>;
}
