import { useState, useEffect, useRef, useCallback } from "react";
import type { BoardDoc, BoardMeta, BackgroundKind } from "../types";
import * as db from "./db";
import { createBoardFromTemplate } from "./boardTemplates";
import { uid, downloadText, ls } from "./utils";
import { validateBackup } from "./validateBoard";
export function useBoards(notify: (s: string) => void) {
  const [doc, setDoc] = useState<BoardDoc | null>(null),
    [boards, setBoards] = useState<BoardMeta[]>([]),
    [status, setStatus] = useState("Saved"),
    [ready, setReady] = useState(false);
  const current = useRef<BoardDoc | null>(null),
    history = useRef<BoardDoc[]>([]),
    future = useRef<BoardDoc[]>([]),
    [revision, setRevision] = useState(0);
  const recent = useRef<string[]>(ls.get("107-recent", []));
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const refresh = useCallback(async () => {
    try {
      setBoards(await db.listBoards());
    } catch {
      notify(
        "Board storage is unavailable. Enable browser storage to save boards.",
      );
    }
  }, []);
  const persist = useCallback(async (d: BoardDoc) => {
    setStatus("Saving…");
    try {
      await db.saveBoard(d);
      if (current.current === d) setStatus("Saved");
      void refresh();
    } catch {
      setStatus("Save failed");
      notify("Save failed. Please export a JSON backup to protect your work.");
    }
  }, []);
  const save = useCallback(async () => {
    let d = current.current;
    if (d) {
      saving.current = saving.current.catch(() => {}).then(() => persist(d));
      await saving.current;
    }
  }, []);
  const replace = useCallback((d: BoardDoc | null) => {
    current.current = d;
    setDoc(d);
    setRevision((v) => v + 1);
  }, []);
  useEffect(() => {
    (async () => {
      await refresh();
      try {
        let id = await db.getMeta<string>("last-board");
        if (id) {
          let d = await db.getBoard(id);
          if (d) replace(d);
        }
      } catch {}
      setReady(true);
    })();
    return () => {
      if (current.current) void db.saveBoard(current.current);
    };
  }, []);
  useEffect(() => {
    if (!doc || !ready) return;
    setStatus("Saving…");
    const t = setTimeout(() => {
      void save();
    }, 750);
    return () => clearTimeout(t);
  }, [doc, ready]);
  useEffect(() => {
    const before = () => {
      if (current.current) void db.saveBoard(current.current);
    };
    const visibility = () => {
      if (document.visibilityState === "hidden") before();
    };
    window.addEventListener("pagehide", before);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pagehide", before);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const update = useCallback((fn: (d: BoardDoc) => BoardDoc, record = true) => {
    const d = current.current;
    if (!d) return;
    if (record) {
      history.current = [...history.current.slice(-39), d];
      future.current = [];
    }
    replace({ ...fn(d), updatedAt: Date.now() });
  }, []);
  const undo = useCallback(() => {
    if (!history.current.length || !current.current) return;
    future.current.push(current.current);
    replace(history.current.pop()!);
  }, []);
  const redo = useCallback(() => {
    if (!future.current.length || !current.current) return;
    history.current.push(current.current);
    replace(future.current.pop()!);
  }, []);
  const open = useCallback(async (id: string) => {
    await save();
    try {
      const d = await db.getBoard(id);
      if (!d) throw Error();
      history.current = [];
      future.current = [];
      replace(d);
      await db.setMeta("last-board", id);
      recent.current = [id, ...recent.current.filter((i) => i !== id)].slice(
        0,
        12,
      );
      ls.set("107-recent", recent.current);
    } catch {
      notify("Could not open this board.");
    }
  }, []);
  const create = useCallback(async (bg: BackgroundKind = "blank") => {
    await save();
    const d = createBoardFromTemplate(bg);
    history.current = [];
    future.current = [];
    replace(d);
    await persist(d);
    try {
      await db.setMeta("last-board", d.id);
    } catch {
      /* Keep the unsaved document open so JSON export remains available. */
    }
    recent.current = [d.id, ...recent.current].slice(0, 12);
    ls.set("107-recent", recent.current);
    return d;
  }, []);
  const remove = async (id: string) => {
    try {
      await db.deleteBoard(id);
      if (current.current?.id === id) {
        replace(null);
        await db.setMeta("last-board", "");
      }
      await refresh();
    } catch {
      notify("Could not delete this board.");
    }
  };
  const rename = async (id: string, name: string) => {
    if (!name.trim()) return;
    try {
      if (current.current?.id === id) {
        update((d) => ({ ...d, name: name.trim() }));
        await save();
      } else {
        let d = await db.getBoard(id);
        if (d) await db.saveBoard({ ...d, name: name.trim() });
      }
      await refresh();
    } catch {
      notify("Could not rename board.");
    }
  };
  const duplicate = async (id: string) => {
    await save();
    try {
      let d = await db.getBoard(id);
      if (d) {
        const now = Date.now();
        await db.saveBoard({
          ...d,
          id: uid("board"),
          name: d.name + " (copy)",
          createdAt: now,
          updatedAt: now,
        });
        await refresh();
        notify("Board duplicated.");
      }
    } catch {
      notify("Could not duplicate board.");
    }
  };
  const backup = () => {
    if (current.current)
      downloadText(
        JSON.stringify({
          format: "from-batch-107",
          version: 1,
          board: current.current,
        }),
        `${current.current.name}.json`,
      );
  };
  const importBoard = async (file: File) => {
    try {
      if (file.size > 60 * 1024 * 1024)
        throw Error("File is too large (60 MB maximum).");
      const data = JSON.parse(await file.text());
      const b = validateBackup(data);
      await save();
      const d = {
        ...b,
        id: uid("board"),
        name: b.name + " (imported)",
        updatedAt: Date.now(),
      };
      await db.saveBoard(d);
      await open(d.id);
      notify("Board imported successfully.");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not import board.");
    }
  };
  return {
    doc,
    boards,
    status,
    ready,
    revision,
    update,
    undo,
    redo,
    canUndo: history.current.length > 0,
    canRedo: future.current.length > 0,
    save,
    open,
    create,
    remove,
    rename,
    duplicate,
    backup,
    importBoard,
    refresh,
    recent: recent.current,
  };
}
export type BoardsAPI = ReturnType<typeof useBoards>;
