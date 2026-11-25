/**
 * Durable store for the CV campaign simulation (Node only; not imported by the Worker).
 * - Items live in one JSON file, written atomically (temp file + rename), so a crash never leaves half a file.
 * - lock(): an exclusive lock file created with O_EXCL ("wx"). Two runs at the same time: the second one gets
 *   false and does nothing. A lock left by a run that died is NOT broken automatically (stale ≠ safe to steal):
 *   the run reports "skipped_locked" and a person removes it after checking.
 * - Items are re-read from disk when the lock is taken, so a run always works on the latest saved state.
 * This proves restart and two-process behaviour of THIS local store only; the live equivalent is the Make
 * Data store design in marketing/cv-campaign/README.md and must be verified when the connection is authorised.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Asset, QueueItem, Store } from "./cv-campaign.ts";

/** Windows refuses a rename (EPERM/EBUSY) while another process, an antivirus or the indexer has the file open. */
function renameWithRetry(from: string, to: string): void {
  for (let i = 0; ; i++) {
    try {
      fs.renameSync(from, to);
      return;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if ((code !== "EPERM" && code !== "EBUSY" && code !== "EACCES") || i >= 40) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25); // 25 ms, up to ~1 s in total
    }
  }
}

export function fileStore(file: string): Store & { lockFile: string } {
  const lockFile = `${file}.lock`;
  let items: Map<string, QueueItem> | null = null;
  // Read only inside the lock (or on demand when nothing runs): a refused run must not touch the file at all.
  // The read itself also retries, for the same Windows sharing reasons.
  const load = () => {
    items = new Map();
    if (!fs.existsSync(file)) return;
    for (let i = 0; ; i++) {
      try {
        const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { items: QueueItem[] };
        for (const it of raw.items) items.set(it.id, it);
        return;
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code;
        if ((code !== "EPERM" && code !== "EBUSY" && code !== "EACCES") || i >= 40) throw e;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
      }
    }
  };
  const map = () => { if (!items) load(); return items!; };
  const save = () => {
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ items: [...map().values()] }, null, 1));
    renameWithRetry(tmp, file);
  };
  return {
    lockFile,
    get: (id) => map().get(id),
    put: (item) => { map().set(item.id, JSON.parse(JSON.stringify(item))); save(); },
    all: () => [...map().values()],
    lock(owner) {
      try {
        const fd = fs.openSync(lockFile, "wx");
        fs.writeSync(fd, JSON.stringify({ owner, pid: process.pid, at: new Date().toISOString() }));
        fs.closeSync(fd);
      } catch {
        return false;
      }
      load();
      return true;
    },
    unlock(owner) {
      try {
        const held = JSON.parse(fs.readFileSync(lockFile, "utf8")) as { owner: string };
        if (held.owner === owner) fs.unlinkSync(lockFile);
      } catch {
        /* already gone */
      }
    },
  };
}

/** A destination log shared by several processes (what the real page would hold): one JSON line per post. */
export function fileDeliveredLog(file: string) {
  const ids = () => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => (JSON.parse(l) as { id: string }).id) : []);
  return {
    has: (id: string) => ids().includes(id),
    add: (id: string, payload: unknown) => { fs.appendFileSync(file, JSON.stringify({ id, payload }) + "\n"); },
    count: () => ids().length,
    all: ids,
  };
}

/** Asset from a local file: checksum of the exact approved file and its PLANNED public address (not uploaded). */
export function assetFromFile(file: string, kind: Asset["kind"], width: number, height: number, publicBase: string, durationSec?: number): Asset {
  const exists = fs.existsSync(file);
  const sha256 = exists ? crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex") : null;
  return {
    kind,
    file: file.replace(/\\/g, "/"),
    sha256,
    publicUrl: exists ? `${publicBase.replace(/\/$/, "")}/${path.basename(file)}?v=${sha256!.slice(0, 12)}` : null,
    width,
    height,
    ...(durationSec ? { durationSec } : {}),
  };
}
