import { useState, useEffect, useRef } from "react";
import {
  MousePointer2,
  PenLine,
  Pencil,
  Highlighter,
  Eraser,
  Minus,
  MoveUpRight,
  Square,
  Circle,
  Triangle,
  Type,
  ImagePlus,
  Hand,
  ScanLine,
  Undo2,
  Redo2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Copy,
  Trash2,
  Layers,
  Eye,
  EyeOff,
  LockKeyhole,
  UnlockKeyhole,
  ArrowUp,
  ArrowDown,
  Settings2,
  Maximize2,
  Minimize2,
  Download,
  Save,
  FolderOpen,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  ZoomIn,
  ZoomOut,
  Scan,
  Keyboard,
  Check,
  ChevronDown,
  X,
  Presentation,
  FileJson,
  FileImage,
  FileText,
  Upload,
  Star,
} from "lucide-react";
import type {
  Slide,
  ToolId,
  BoardObject,
  Point,
  BackgroundKind,
} from "../types";
import type { BoardsAPI } from "../lib/useBoards";
import { makeSlide, TEMPLATES } from "../lib/boardTemplates";
import { uid, clamp, downloadUrl } from "../lib/utils";
import { renderSlide, exportCanvas, W, H } from "../lib/renderBoard";
import BoardCanvas from "./BoardCanvas";
import { IconButton, Modal } from "./UI";
const tools: [ToolId, string, typeof PenLine][] = [
  ["select", "Select & move", MousePointer2],
  ["pen", "Pen", PenLine],
  ["pencil", "Pencil", Pencil],
  ["highlighter", "Highlighter", Highlighter],
  ["eraser", "Eraser", Eraser],
  ["line", "Straight line", Minus],
  ["arrow", "Arrow", MoveUpRight],
  ["rect", "Rectangle", Square],
  ["circle", "Circle", Circle],
  ["triangle", "Triangle", Triangle],
  ["text", "Text", Type],
  ["image", "Insert image", ImagePlus],
  ["hand", "Pan · Space + drag", Hand],
  ["laser", "Laser pointer", ScanLine],
];
const colors = [
  "#283344",
  "#5279db",
  "#f27855",
  "#3b9e82",
  "#a37ce2",
  "#e7b445",
  "#e55378",
  "#ffffff",
];
export function SlideThumb({
  slide,
  dark = false,
}: {
  slide: Slide;
  dark?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(0.1, 0, 0, 0.1, 0, 0);
    renderSlide(ctx, slide, dark, () => {
      ctx.setTransform(0.1, 0, 0, 0.1, 0, 0);
      renderSlide(ctx, slide, dark);
    });
  }, [slide, dark]);
  return <canvas ref={ref} width={160} height={90} className="slide-thumb" />;
}
export default function Board({
  api,
  dark,
  onLibrary,
  onFocus,
  focused,
  onMaximize,
  notify,
  onBookmark,
}: {
  api: BoardsAPI;
  dark: boolean;
  onLibrary: () => void;
  onFocus: () => void;
  focused: boolean;
  onMaximize: () => void;
  notify: (s: string) => void;
  onBookmark: () => void;
}) {
  const { doc } = api;
  const [slideIndex, setSlideIndex] = useState(0),
    [layerId, setLayerId] = useState(""),
    [tool, setTool] = useState<ToolId>("pen"),
    [color, setColor] = useState(dark ? "#e4ebe2" : colors[0]),
    [size, setSize] = useState(4),
    [opacity, setOpacity] = useState(1),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState<Point>({ x: 0, y: 0 }),
    [selected, setSelected] = useState<string | null>(null),
    [panel, setPanel] = useState<
      "brush" | "layers" | "background" | "export" | "shortcuts" | null
    >(null),
    [collapsed, setCollapsed] = useState(false),
    [textEdit, setTextEdit] = useState<{
      p: Point;
      obj?: BoardObject;
      text: string;
    } | null>(null),
    [slidesVisible, setSlidesVisible] = useState(true),
    [textSize, setTextSize] = useState(36);
  const imageInput = useRef<HTMLInputElement>(null),
    importInput = useRef<HTMLInputElement>(null),
    apiRef = useRef(api);
  apiRef.current = api;
  const index = Math.min(slideIndex, (doc?.slides.length || 1) - 1),
    slide = doc?.slides[index];
  useEffect(() => {
    setColor((c) =>
      dark && c === "#283344"
        ? "#e4ebe2"
        : !dark && c === "#e4ebe2"
          ? "#283344"
          : c,
    );
  }, [dark]);
  useEffect(() => {
    if (!doc) return;
    const i = doc.slides.findIndex((s) => s.id === doc.view?.slideId);
    setSlideIndex(i < 0 ? 0 : i);
    setZoom(doc.view?.zoom || 1);
    setPan(doc.view?.pan || { x: 0, y: 0 });
    setLayerId(
      doc.view?.layerId ||
        doc.slides[i < 0 ? 0 : i].layers[1]?.id ||
        doc.slides[0].layers[0].id,
    );
    setSelected(null);
  }, [doc?.id]);
  useEffect(() => {
    if (slide && !slide.layers.some((l) => l.id === layerId))
      setLayerId(
        slide.layers.find((l) => !l.locked && l.visible)?.id ||
          slide.layers[0].id,
      );
  }, [slide?.id, slide?.layers, layerId]);
  useEffect(() => {
    if (!doc || !slide) return;
    const t = setTimeout(() => {
      api.update(
        (d) => ({ ...d, view: { slideId: slide.id, zoom, pan, layerId } }),
        false,
      );
    }, 900);
    return () => clearTimeout(t);
  }, [zoom, pan, slide?.id, layerId]);
  const changeSlide = (fn: (s: Slide) => Slide) =>
    api.update((d) => ({
      ...d,
      slides: d.slides.map((s, i) => (i === index ? fn(s) : s)),
    }));
  const setObjects = (objects: BoardObject[]) =>
    changeSlide((s) => ({ ...s, objects }));
  const removeSelected = () => {
    if (!slide || !selected) return;
    const o = slide.objects.find((o) => o.id === selected),
      l = slide.layers.find((l) => l.id === o?.layerId);
    if (l?.locked) {
      notify("This layer is locked. Unlock it first.");
      return;
    }
    setObjects(slide.objects.filter((o) => o.id !== selected));
    setSelected(null);
  };
  const duplicateSelected = () => {
    if (!slide || !selected) return;
    const o = slide.objects.find((o) => o.id === selected);
    if (!o || slide.layers.find((l) => l.id === o.layerId)?.locked) return;
    const c = {
      ...structuredClone(o),
      id: uid("obj"),
      x: (o.x || 0) + 30,
      y: (o.y || 0) + 30,
      points: o.points?.map((p) => ({ x: p.x + 30, y: p.y + 30 })),
    };
    setObjects([...slide.objects, c]);
    setSelected(c.id);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return;
      const boardVisible = !!document.querySelector(
        ".board-dock:not(.dock-hidden)",
      );
      if (!boardVisible) return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (
        ctrl &&
        ["z", "s", "d", "+", "-", "="].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        if (e.key.toLowerCase() === "z") e.shiftKey ? api.redo() : api.undo();
        if (e.key.toLowerCase() === "s") void api.save();
        if (e.key.toLowerCase() === "d") duplicateSelected();
        if (e.key === "+" || e.key === "=")
          setZoom((z) => clamp(z + 0.1, 0.25, 5));
        if (e.key === "-") setZoom((z) => clamp(z - 0.1, 0.25, 5));
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeSelected();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [api, slide, selected]);
  if (!doc || !slide)
    return (
      <div className="board-empty">
        <Presentation size={48} />
        <h2>Your next big idea starts here.</h2>
        <p>Create or open a board to begin.</p>
        <button className="primary" onClick={() => api.create("blank")}>
          Create a board <Plus size={18} />
        </button>
      </div>
    );
  const goSlide = (i: number) => {
    setSlideIndex(clamp(i, 0, doc.slides.length - 1));
    setSelected(null);
  };
  const addSlide = () => {
    const s = makeSlide(slide.background);
    s.name = `Slide ${doc.slides.length + 1}`;
    api.update((d) => ({ ...d, slides: [...d.slides, s] }));
    setSlideIndex(doc.slides.length);
    setSelected(null);
  };
  const duplicateSlide = () => {
    const c = structuredClone(slide);
    c.id = uid("slide");
    c.name += " (copy)";
    api.update((d) => ({
      ...d,
      slides: [
        ...d.slides.slice(0, index + 1),
        c,
        ...d.slides.slice(index + 1),
      ],
    }));
    setSlideIndex(index + 1);
  };
  const deleteSlide = () => {
    if (doc.slides.length === 1) {
      notify("Keep at least one slide in your board.");
      return;
    }
    if (confirm(`Delete “${slide.name}” and its contents?`)) {
      api.update((d) => ({
        ...d,
        slides: d.slides.filter((s) => s.id !== slide.id),
      }));
      setSlideIndex(Math.max(0, index - 1));
    }
  };
  const reorderSlide = (by: number) => {
    const dest = index + by;
    if (dest < 0 || dest >= doc.slides.length) return;
    api.update((d) => {
      const a = [...d.slides];
      [a[index], a[dest]] = [a[dest], a[index]];
      return { ...d, slides: a };
    });
    setSlideIndex(dest);
  };
  const exportFile = async (type: "png" | "pdf") => {
    try {
      notify(`Preparing ${type.toUpperCase()} export…`);
      if (type === "png") {
        let c = await exportCanvas(slide);
        downloadUrl(
          c.toDataURL("image/png"),
          `${doc.name} - ${slide.name}.png`,
        );
      } else {
        const { jsPDF } = await import("jspdf");
        const pdf = new jsPDF({
          orientation: "landscape",
          unit: "px",
          format: [W, H],
        });
        for (let i = 0; i < doc.slides.length; i++) {
          if (i) pdf.addPage([W, H], "landscape");
          let c = await exportCanvas(doc.slides[i]);
          pdf.addImage(c.toDataURL("image/png"), "PNG", 0, 0, W, H);
        }
        pdf.save(`${doc.name}.pdf`);
      }
      notify("Export ready.");
    } catch {
      notify("Export failed. Try a JSON backup instead.");
    }
  };
  const palette = dark ? ["#e4ebe2", ...colors.slice(1)] : colors;
  const activeLayer = slide.layers.find((l) => l.id === layerId);
  return (
    <div className={`board-editor ${focused ? "board-focused" : ""}`}>
      <header className="board-top">
        <div className="board-title">
          <IconButton label="Board library" onClick={onLibrary}>
            <FolderOpen size={19} />
          </IconButton>
          <div>
            <button
              className="title-button"
              onClick={() => {
                let n = prompt("Board name", doc.name);
                if (n) void api.rename(doc.id, n);
              }}
            >
              {doc.name}
              <ChevronDown size={13} />
            </button>
            <span
              className={`save-status ${api.status === "Save failed" ? "error" : ""}`}
            >
              <span /> {api.status}
            </span>
          </div>
        </div>
        <div className="board-top-actions">
          <IconButton label="Bookmark board" onClick={onBookmark}>
            <Star size={18} />
          </IconButton>
          <IconButton
            label="Export & backup"
            active={panel === "export"}
            onClick={() => setPanel(panel === "export" ? null : "export")}
          >
            <Download size={18} />
          </IconButton>
          <IconButton label="Maximize board" onClick={onMaximize}>
            <Maximize2 size={18} />
          </IconButton>
          <IconButton
            label={focused ? "Exit board focus" : "Board focus"}
            onClick={onFocus}
          >
            {focused ? <Minimize2 size={18} /> : <Scan size={18} />}
          </IconButton>
        </div>
      </header>
      <div className="board-command">
        <div>
          <IconButton
            label="Undo · Ctrl Z"
            onClick={api.undo}
            disabled={!api.canUndo}
          >
            <Undo2 size={18} />
          </IconButton>
          <IconButton
            label="Redo · Ctrl Shift Z"
            onClick={api.redo}
            disabled={!api.canRedo}
          >
            <Redo2 size={18} />
          </IconButton>
          <span className="command-divider" />
          <IconButton
            label="Brush settings"
            active={panel === "brush"}
            onClick={() => setPanel(panel === "brush" ? null : "brush")}
          >
            <Settings2 size={18} />
          </IconButton>
          <button
            className="color-indicator"
            title="Brush color"
            aria-label="Brush color"
            onClick={() => setPanel("brush")}
            style={{ background: color }}
          />
          <span className="tool-label">
            {tools.find((t) => t[0] === tool)?.[1]}
          </span>
        </div>
        <div>
          <IconButton
            label="Layers"
            active={panel === "layers"}
            onClick={() => setPanel(panel === "layers" ? null : "layers")}
          >
            <Layers size={18} />
          </IconButton>
          <IconButton
            label="Background & templates"
            active={panel === "background"}
            onClick={() =>
              setPanel(panel === "background" ? null : "background")
            }
          >
            <Square size={18} />
          </IconButton>
          <IconButton
            label="Keyboard shortcuts"
            onClick={() => setPanel(panel === "shortcuts" ? null : "shortcuts")}
          >
            <Keyboard size={18} />
          </IconButton>
        </div>
      </div>
      <div className="board-stage">
        <BoardCanvas
          slide={slide}
          tool={tool}
          color={color}
          size={size}
          opacity={opacity}
          layer={layerId}
          zoom={zoom}
          pan={pan}
          dark={dark}
          selected={selected}
          setSelected={setSelected}
          onChange={setObjects}
          onView={(z, p) => {
            setZoom(z);
            setPan(p);
          }}
          onText={(p, obj) => {
            if (obj) setTextSize(obj.fontScale || 36);
            setTextEdit({ p, obj, text: obj?.text || "" });
          }}
          onFit={() => {}}
          onLocked={() =>
            notify("Choose a visible, unlocked layer before editing.")
          }
        />
        <div className={`drawing-tools ${collapsed ? "tools-collapsed" : ""}`}>
          <IconButton
            label={collapsed ? "Expand tools" : "Collapse tools"}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen size={19} />
            ) : (
              <PanelLeftClose size={19} />
            )}
          </IconButton>
          {!collapsed && (
            <>
              <span className="tools-rule" />
              {tools.map(([id, label, Icon]) => (
                <IconButton
                  key={id}
                  label={label}
                  active={tool === id}
                  onClick={() => {
                    if (id === "image") {
                      if (
                        !activeLayer ||
                        activeLayer.locked ||
                        !activeLayer.visible
                      ) {
                        notify("Choose an unlocked, visible layer first.");
                        return;
                      }
                      imageInput.current?.click();
                    } else {
                      setTool(id);
                      if (id === "highlighter") setOpacity(0.3);
                      else if (tool === "highlighter") setOpacity(1);
                    }
                  }}
                >
                  <Icon size={20} />
                </IconButton>
              ))}
            </>
          )}
        </div>
        {panel && (
          <aside className="board-panel">
            <header>
              <h3>
                {
                  {
                    brush: "Make your mark",
                    layers: "Layers",
                    background: "Canvas background",
                    export: "Keep your ideas",
                    shortcuts: "A little quicker",
                  }[panel]
                }
              </h3>
              <IconButton label="Close panel" onClick={() => setPanel(null)}>
                <X size={17} />
              </IconButton>
            </header>
            {panel === "brush" && (
              <>
                <label className="field-label">Color</label>
                <div className="color-grid">
                  {palette.map((c) => (
                    <button
                      key={c}
                      aria-label={`Color ${c}`}
                      title={c}
                      className={color === c ? "chosen" : ""}
                      style={{ background: c }}
                      onClick={() => setColor(c)}
                    >
                      {color === c && (
                        <Check
                          size={15}
                          color={c === "#ffffff" ? "#283344" : "white"}
                        />
                      )}
                    </button>
                  ))}
                  <label className="custom-color" title="Custom color">
                    <Plus size={18} />
                    <input
                      aria-label="Custom brush color"
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                    />
                  </label>
                </div>
                <label className="field-label">
                  Brush width <b>{size}px</b>
                </label>
                <input
                  aria-label="Brush size"
                  type="range"
                  min="1"
                  max="30"
                  value={size}
                  onChange={(e) => setSize(+e.target.value)}
                />
                <label className="field-label">
                  {tool === "highlighter" ? "Highlighter opacity" : "Opacity"}{" "}
                  <b>{Math.round(opacity * 100)}%</b>
                </label>
                <input
                  aria-label="Brush opacity"
                  type="range"
                  min=".05"
                  max="1"
                  step=".05"
                  value={opacity}
                  onChange={(e) => setOpacity(+e.target.value)}
                />
                <div className="brush-preview">
                  <span style={{ height: size, opacity, background: color }} />
                </div>
              </>
            )}
            {panel === "layers" && (
              <>
                <p className="panel-help">
                  Top layers appear in front. Locked layers stay protected.
                </p>
                <div className="layer-list">
                  {[...slide.layers].reverse().map((l) => {
                    let i = slide.layers.findIndex((a) => a.id === l.id);
                    const mod = (v: Partial<typeof l>) =>
                      changeSlide((s) => ({
                        ...s,
                        layers: s.layers.map((a) =>
                          a.id === l.id ? { ...a, ...v } : a,
                        ),
                      }));
                    return (
                      <div
                        key={l.id}
                        className={`layer-item ${layerId === l.id ? "chosen" : ""}`}
                      >
                        <button
                          className="layer-name"
                          onClick={() => setLayerId(l.id)}
                        >
                          <Layers size={15} />
                          <span>{l.name}</span>
                          {layerId === l.id && <span className="active-dot" />}
                        </button>
                        <div>
                          <IconButton
                            label={l.visible ? "Hide layer" : "Show layer"}
                            onClick={() => mod({ visible: !l.visible })}
                          >
                            {l.visible ? (
                              <Eye size={15} />
                            ) : (
                              <EyeOff size={15} />
                            )}
                          </IconButton>
                          <IconButton
                            label={l.locked ? "Unlock layer" : "Lock layer"}
                            onClick={() => mod({ locked: !l.locked })}
                          >
                            {l.locked ? (
                              <LockKeyhole size={15} />
                            ) : (
                              <UnlockKeyhole size={15} />
                            )}
                          </IconButton>
                          <IconButton
                            label="Rename layer"
                            disabled={l.locked}
                            onClick={() => {
                              let n = prompt("Layer name", l.name);
                              if (n) mod({ name: n });
                            }}
                          >
                            <Pencil size={14} />
                          </IconButton>
                          <IconButton
                            label="Move layer up"
                            disabled={i === slide.layers.length - 1 || l.locked}
                            onClick={() =>
                              changeSlide((s) => {
                                let a = [...s.layers];
                                [a[i], a[i + 1]] = [a[i + 1], a[i]];
                                return { ...s, layers: a };
                              })
                            }
                          >
                            <ArrowUp size={14} />
                          </IconButton>
                          <IconButton
                            label="Move layer down"
                            disabled={i === 0 || l.locked}
                            onClick={() =>
                              changeSlide((s) => {
                                let a = [...s.layers];
                                [a[i], a[i - 1]] = [a[i - 1], a[i]];
                                return { ...s, layers: a };
                              })
                            }
                          >
                            <ArrowDown size={14} />
                          </IconButton>
                          <IconButton
                            label="Delete layer"
                            disabled={slide.layers.length < 2 || l.locked}
                            onClick={() => {
                              if (
                                confirm(
                                  `Delete “${l.name}” and all its objects?`,
                                )
                              )
                                changeSlide((s) => ({
                                  ...s,
                                  layers: s.layers.filter((a) => a.id !== l.id),
                                  objects: s.objects.filter(
                                    (o) => o.layerId !== l.id,
                                  ),
                                }));
                            }}
                          >
                            <Trash2 size={14} />
                          </IconButton>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button
                  className="secondary full"
                  onClick={() => {
                    const id = uid("layer");
                    changeSlide((s) => ({
                      ...s,
                      layers: [
                        ...s.layers,
                        {
                          id,
                          name: `Layer ${s.layers.length + 1}`,
                          visible: true,
                          locked: false,
                        },
                      ],
                    }));
                    setLayerId(id);
                  }}
                >
                  <Plus size={17} /> Add layer
                </button>
              </>
            )}
            {panel === "background" && (
              <>
                <div className="background-options">
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      className={slide.background === t.id ? "chosen" : ""}
                      onClick={() =>
                        changeSlide((s) => ({
                          ...s,
                          background: t.id,
                          backgroundCustom: undefined,
                        }))
                      }
                    >
                      <span>{t.emoji}</span>
                      {t.name}
                    </button>
                  ))}
                </div>
                <label className="field-label">
                  Custom paper color{" "}
                  <input
                    aria-label="Paper color"
                    type="color"
                    value={slide.backgroundCustom || "#fffefb"}
                    onChange={(e) =>
                      changeSlide((s) => ({
                        ...s,
                        backgroundCustom: e.target.value,
                      }))
                    }
                  />
                </label>
              </>
            )}
            {panel === "export" && (
              <>
                <p className="panel-help">
                  Saved on this browser, not in the cloud. Keep a backup of
                  important work.
                </p>
                <button className="export-option" onClick={api.backup}>
                  <FileJson />
                  <span>
                    <b>Board backup</b>
                    <small>Editable JSON · all slides & layers</small>
                  </span>
                  <Download size={16} />
                </button>
                <button
                  className="export-option"
                  onClick={() => void exportFile("png")}
                >
                  <FileImage />
                  <span>
                    <b>Export image</b>
                    <small>PNG · current slide</small>
                  </span>
                  <Download size={16} />
                </button>
                <button
                  className="export-option"
                  onClick={() => void exportFile("pdf")}
                >
                  <FileText />
                  <span>
                    <b>Export PDF</b>
                    <small>Print-ready · all slides</small>
                  </span>
                  <Download size={16} />
                </button>
                <button
                  className="export-option"
                  onClick={() => importInput.current?.click()}
                >
                  <Upload />
                  <span>
                    <b>Import a backup</b>
                    <small>Open a Batch 107 JSON file</small>
                  </span>
                </button>
                <button
                  className="secondary full"
                  onClick={() =>
                    api
                      .save()
                      .then(() =>
                        notify("Save completed. Check the saving indicator."),
                      )
                  }
                >
                  <Save size={17} /> Save now
                </button>
              </>
            )}
            {panel === "shortcuts" && (
              <div className="shortcuts">
                {[
                  ["Undo", "Ctrl Z"],
                  ["Redo", "Ctrl Shift Z"],
                  ["Save", "Ctrl S"],
                  ["Duplicate object", "Ctrl D"],
                  ["Delete selection", "Delete"],
                  ["Zoom", "Ctrl + / −"],
                  ["Pan", "Space + drag"],
                  ["Edit text", "Double-click text"],
                  ["Pinch & pan", "Two fingers"],
                  ["Exit focus", "Escape"],
                ].map(([a, b]) => (
                  <div key={a}>
                    <span>{a}</span>
                    <kbd>{b}</kbd>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}
        {selected && (
          <div className="selection-actions">
            <button
              onClick={() => {
                let o = slide.objects.find((o) => o.id === selected);
                if (
                  o?.type === "text" &&
                  !slide.layers.find((l) => l.id === o?.layerId)?.locked
                )
                  setTextEdit({
                    p: { x: o.x || 0, y: o.y || 0 },
                    obj: o,
                    text: o.text || "",
                  });
                else if (o?.type !== "text")
                  notify("Drag the selected object to move it.");
              }}
            >
              <MousePointer2 size={16} /> Selected
            </button>
            <IconButton
              label="Duplicate selected object"
              onClick={duplicateSelected}
            >
              <Copy size={17} />
            </IconButton>
            <IconButton label="Delete selected object" onClick={removeSelected}>
              <Trash2 size={17} />
            </IconButton>
          </div>
        )}
        <button
          className="slide-edge prev"
          aria-label="Previous slide"
          disabled={index === 0}
          onClick={() => goSlide(index - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="slide-edge next"
          aria-label="Next slide"
          disabled={index === doc.slides.length - 1}
          onClick={() => goSlide(index + 1)}
        >
          <ChevronRight />
        </button>
        <div className="canvas-bottom">
          <span className="canvas-layer">
            <span className="active-dot" />
            {activeLayer?.name}{" "}
            {activeLayer?.locked && <LockKeyhole size={12} />}
          </span>
          <div className="zoom-controls">
            <IconButton
              label="Zoom out"
              onClick={() => setZoom((z) => clamp(z - 0.1, 0.25, 5))}
            >
              <ZoomOut size={16} />
            </IconButton>
            <button
              title="Reset zoom"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            >
              {Math.round(zoom * 100)}%
            </button>
            <IconButton
              label="Zoom in"
              onClick={() => setZoom((z) => clamp(z + 0.1, 0.25, 5))}
            >
              <ZoomIn size={16} />
            </IconButton>
            <IconButton
              label="Fit to screen"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            >
              <Scan size={16} />
            </IconButton>
          </div>
        </div>
      </div>
      <div className="slide-control-row">
        <button
          className="subtle"
          onClick={() => setSlidesVisible(!slidesVisible)}
        >
          <Presentation size={16} />
          {index + 1} / {doc.slides.length} slides
          <ChevronDown size={14} />
        </button>
        <div>
          <IconButton
            label="Rename slide"
            onClick={() => {
              let n = prompt("Slide name", slide.name);
              if (n) changeSlide((s) => ({ ...s, name: n }));
            }}
          >
            <Pencil size={15} />
          </IconButton>
          <IconButton
            label="Move slide left"
            onClick={() => reorderSlide(-1)}
            disabled={!index}
          >
            <ChevronLeft size={16} />
          </IconButton>
          <IconButton
            label="Move slide right"
            onClick={() => reorderSlide(1)}
            disabled={index === doc.slides.length - 1}
          >
            <ChevronRight size={16} />
          </IconButton>
          <IconButton label="Duplicate slide" onClick={duplicateSlide}>
            <Copy size={16} />
          </IconButton>
          <IconButton label="Delete slide" onClick={deleteSlide}>
            <Trash2 size={16} />
          </IconButton>
          <button className="add-slide" onClick={addSlide}>
            <Plus size={16} /> Add slide
          </button>
        </div>
      </div>
      {slidesVisible && (
        <div className="slide-strip">
          {doc.slides.map((s, i) => (
            <button
              key={s.id}
              className={`slide-card ${i === index ? "chosen" : ""}`}
              onClick={() => goSlide(i)}
            >
              <SlideThumb slide={s} dark={dark} />
              <span>
                <b>{String(i + 1).padStart(2, "0")}</b>
                {s.name}
              </span>
            </button>
          ))}
          <button
            className="new-slide"
            onClick={addSlide}
            aria-label="Add new slide"
          >
            <Plus size={22} />
          </button>
        </div>
      )}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        ref={imageInput}
        onChange={async (e) => {
          let file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.size > 12 * 1024 * 1024) {
            notify("Choose an image smaller than 12 MB.");
            return;
          }
          try {
            const src = await new Promise<string>((resolve, reject) => {
              let r = new FileReader();
              r.onload = () => resolve(r.result as string);
              r.onerror = reject;
              r.readAsDataURL(file!);
            });
            let im = new Image();
            im.src = src;
            await im.decode();
            let w = Math.min(650, im.naturalWidth),
              h = (w * im.naturalHeight) / im.naturalWidth;
            if (h > 650) {
              w *= 650 / h;
              h = 650;
            }
            const o: BoardObject = {
              id: uid("image"),
              type: "image",
              layerId,
              color,
              size,
              opacity: 1,
              x: (W - w) / 2,
              y: (H - h) / 2,
              w,
              h,
              src,
            };
            setObjects([...slide.objects, o]);
            setTool("select");
            setSelected(o.id);
          } catch {
            notify("Could not load image.");
          }
        }}
      />
      <input
        ref={importInput}
        type="file"
        accept=".json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void api.importBoard(f);
        }}
      />
      {textEdit && (
        <Modal
          title={textEdit.obj ? "Edit text" : "A thought worth writing"}
          onClose={() => setTextEdit(null)}
        >
          <textarea
            className="text-editor"
            autoFocus
            value={textEdit.text}
            placeholder="Write on your board…"
            onChange={(e) => setTextEdit({ ...textEdit, text: e.target.value })}
          />
          <label className="field-label">
            Text size{" "}
            <select
              aria-label="Text size"
              value={textSize}
              onChange={(e) => setTextSize(+e.target.value)}
            >
              {[24, 32, 36, 48, 64, 80].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <button
            className="primary full"
            onClick={() => {
              if (!textEdit.text.trim()) return;
              const o: BoardObject = {
                ...(textEdit.obj || {}),
                id: textEdit.obj?.id || uid("text"),
                type: "text",
                layerId: textEdit.obj?.layerId || layerId,
                color: textEdit.obj?.color || color,
                size: 1,
                opacity: 1,
                x: textEdit.obj?.x ?? textEdit.p.x,
                y: textEdit.obj?.y ?? textEdit.p.y,
                text: textEdit.text,
                fontScale: textSize,
              };
              setObjects(
                textEdit.obj
                  ? slide.objects.map((a) => (a.id === o.id ? o : a))
                  : [...slide.objects, o],
              );
              setTextEdit(null);
              setTool("select");
              setSelected(o.id);
            }}
          >
            <Check size={18} />
            {textEdit.obj ? "Save changes" : "Add to board"}
          </button>
        </Modal>
      )}
    </div>
  );
}
