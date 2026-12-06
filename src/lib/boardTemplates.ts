import type { BackgroundKind, BoardDoc, Layer, Slide } from "../types";
import { uid } from "./utils";

export interface TemplateDef {
  id: BackgroundKind;
  name: string;
  description: string;
  /** Lucide icon name fallback (rendered by caller) */
  emoji: string;
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: "blank",
    name: "Blank Whiteboard",
    description: "A clean empty canvas to start from scratch.",
    emoji: "🧊",
  },
  {
    id: "lined",
    name: "Lined Paper",
    description: "Classic ruled lines for writing practice.",
    emoji: "📝",
  },
  {
    id: "grid",
    name: "Grid Paper",
    description: "Square grid for diagrams and math.",
    emoji: "🔲",
  },
  {
    id: "dotted",
    name: "Dotted Paper",
    description: "Light dotted guides for neat handwriting.",
    emoji: "🔵",
  },
  {
    id: "mindmap",
    name: "Mind Map",
    description: "Central node layout for brainstorming.",
    emoji: "🧠",
  },
  {
    id: "flowchart",
    name: "Flowchart",
    description: "Process steps with connectors.",
    emoji: "🔀",
  },
  {
    id: "vocab",
    name: "Vocabulary Table",
    description: "Word / meaning / sentence columns.",
    emoji: "📚",
  },
  {
    id: "essay",
    name: "Essay Planning Sheet",
    description: "Intro / body / conclusion planner.",
    emoji: "📄",
  },
  {
    id: "ielts",
    name: "IELTS Writing Practice",
    description: "Task prompt + structured answer area.",
    emoji: "✍️",
  },
  {
    id: "presentation",
    name: "Presentation Canvas",
    description: " Title + content area for teaching.",
    emoji: "🎤",
  },
];

export function defaultLayers(): Layer[] {
  return [
    { id: uid("layer"), name: "Preparation", visible: true, locked: false },
    { id: uid("layer"), name: "Annotations", visible: true, locked: false },
    { id: uid("layer"), name: "Answers", visible: true, locked: false },
  ];
}

export function makeSlide(bg: BackgroundKind = "blank"): Slide {
  return {
    id: uid("slide"),
    name: "Slide 1",
    background: bg,
    objects: [],
    layers: defaultLayers(),
  };
}

export function createBoardFromTemplate(
  template: BackgroundKind,
  name?: string,
): BoardDoc {
  const now = Date.now();
  return {
    id: uid("board"),
    name:
      name ||
      `${TEMPLATES.find((t) => t.id === template)?.name ?? "New Board"}`,
    createdAt: now,
    updatedAt: now,
    template,
    slides: [makeSlide(template)],
  };
}

export function createBlankBoard(name = "Untitled Board"): BoardDoc {
  const now = Date.now();
  return {
    id: uid("board"),
    name,
    createdAt: now,
    updatedAt: now,
    slides: [makeSlide("blank")],
  };
}
