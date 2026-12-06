import type { BoardDoc } from "../types";
const backgrounds = new Set([
  "blank",
  "lined",
  "grid",
  "dotted",
  "mindmap",
  "flowchart",
  "vocab",
  "essay",
  "ielts",
  "presentation",
  "custom",
]);
const objectTypes = new Set([
  "stroke",
  "line",
  "arrow",
  "rect",
  "circle",
  "triangle",
  "text",
  "image",
]);
const finite = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) && Math.abs(n) < 1e8;
const point = (p: any) => p && finite(p.x) && finite(p.y);
/** Reject damaged/untrusted documents before they reach the renderer. No executable or remote image content. */
export function validateBackup(data: any): BoardDoc {
  const b = data?.board;
  if (
    data?.format !== "from-batch-107" ||
    data.version !== 1 ||
    !b ||
    typeof b.name !== "string" ||
    !b.name.trim() ||
    !Array.isArray(b.slides) ||
    !b.slides.length ||
    b.slides.length > 250
  )
    throw Error("This is not a valid Batch 107 board backup.");
  const ids = new Set<string>();
  for (const s of b.slides) {
    if (
      !s ||
      typeof s.id !== "string" ||
      ids.has(s.id) ||
      typeof s.name !== "string" ||
      !backgrounds.has(s.background) ||
      !Array.isArray(s.layers) ||
      !s.layers.length ||
      !Array.isArray(s.objects) ||
      s.objects.length > 100000
    )
      throw Error("The backup contains an invalid slide.");
    ids.add(s.id);
    const layerIds = new Set<string>();
    for (const l of s.layers) {
      if (
        !l ||
        typeof l.id !== "string" ||
        layerIds.has(l.id) ||
        typeof l.name !== "string" ||
        typeof l.visible !== "boolean" ||
        typeof l.locked !== "boolean"
      )
        throw Error("The backup contains an invalid layer.");
      layerIds.add(l.id);
    }
    const objIds = new Set<string>();
    for (const o of s.objects) {
      if (
        !o ||
        typeof o.id !== "string" ||
        objIds.has(o.id) ||
        !objectTypes.has(o.type) ||
        !layerIds.has(o.layerId) ||
        typeof o.color !== "string" ||
        !finite(o.size) ||
        o.size < 0 ||
        !finite(o.opacity) ||
        o.opacity < 0 ||
        o.opacity > 1
      )
        throw Error("The backup contains an invalid drawing.");
      objIds.add(o.id);
      if (
        o.points !== undefined &&
        (!Array.isArray(o.points) || !o.points.every(point))
      )
        throw Error("The backup contains invalid drawing points.");
      if (["stroke", "line", "arrow"].includes(o.type) && !o.points?.length)
        throw Error("The backup contains an empty drawing.");
      for (const key of ["x", "y", "w", "h", "fontScale"])
        if (o[key] !== undefined && !finite(o[key]))
          throw Error("The backup contains an invalid position.");
      if (o.type === "text" && typeof o.text !== "string")
        throw Error("The backup contains invalid text.");
      if (
        o.type === "image" &&
        (typeof o.src !== "string" ||
          !/^data:image\/(png|jpeg|webp|gif);base64,/.test(o.src))
      )
        throw Error(
          "Only embedded PNG, JPEG, WEBP and GIF images are allowed in backups.",
        );
    }
    if (
      s.backgroundCustom !== undefined &&
      (typeof s.backgroundCustom !== "string" ||
        !/^#[a-f\d]{6}$/i.test(s.backgroundCustom))
    )
      throw Error("The backup contains an invalid background color.");
  }
  if (b.view && (!finite(b.view.zoom) || !point(b.view.pan)))
    b.view = undefined;
  return b;
}
