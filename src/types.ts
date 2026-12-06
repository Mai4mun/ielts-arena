import type { LucideIcon } from "lucide-react";

/* ============================================================
   GLOBAL NAVIGATION / SEARCH
   ============================================================ */

export type RouteId =
  | "home"
  | "smart-board"
  | "introduction"
  | "notes"
  | "notes-listening"
  | "notes-reading"
  | "notes-writing"
  | "notes-speaking"
  | "grammar"
  | "cambridge"
  | "other-books"
  | "mock-test"
  | "writing-task1"
  | "writing-task2"
  | "speaking-intro"
  | "speaking-cuecard"
  | "speaking-followup"
  | "listening"
  | "reading"
  | "writing"
  | "speaking"
  | "developer";

export interface SearchEntry {
  id: string;
  title: string;
  category: string;
  description?: string;
  path: string;
  keywords?: string[];
  icon?: LucideIcon;
}

/* ============================================================
   SMART BOARD MODEL
   ============================================================ */

export type BackgroundKind =
  | "blank"
  | "lined"
  | "grid"
  | "dotted"
  | "mindmap"
  | "flowchart"
  | "vocab"
  | "essay"
  | "ielts"
  | "presentation"
  | "custom";

export type ToolId =
  | "select"
  | "pen"
  | "pencil"
  | "highlighter"
  | "eraser"
  | "line"
  | "arrow"
  | "rect"
  | "circle"
  | "triangle"
  | "text"
  | "image"
  | "hand"
  | "laser";

export type ObjectType =
  | "stroke"
  | "line"
  | "arrow"
  | "rect"
  | "circle"
  | "triangle"
  | "text"
  | "image";

export interface Point {
  x: number;
  y: number;
}

export interface BoardObject {
  id: string;
  type: ObjectType;
  layerId: string;
  color: string;
  size: number;
  opacity: number;
  /* For freehand + line + arrow */
  points?: Point[];
  /* For shapes / text / image: top-left + size in board coordinates */
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  /* text */
  text?: string;
  fontScale?: number;
  /* image */
  src?: string;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
}

export interface Slide {
  id: string;
  name: string;
  background: BackgroundKind;
  backgroundCustom?: string;
  objects: BoardObject[];
  layers: Layer[];
}

export interface BoardDoc {
  view?: { slideId?: string; zoom?: number; pan?: Point; layerId?: string };

  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  slides: Slide[];
  template?: BackgroundKind;
}

export interface BoardMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  slideCount: number;
  preview?: string; // dataURL thumbnail
}

/* ============================================================
   BOOKMARKS / TEACHER NOTES
   ============================================================ */

export interface Bookmark {
  id: string;
  title: string;
  path: string;
  category: string;
  addedAt: number;
}

export interface TeacherNote {
  id: string;
  title: string;
  body: string;
  page?: string;
  updatedAt: number;
}
