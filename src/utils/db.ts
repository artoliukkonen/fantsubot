import { JSONFilePreset } from "lowdb/node";
import { mkdir } from "node:fs/promises";
import { Data } from "../types.ts";
const defaultData: Data = { ilmot: [], users: [] };

// lowdb writes via an atomic rename of a temp file, which needs write access to
// the containing directory. A file-level docker bind mount can't do that (EBUSY).
const DB_DIR = "data";
const DB_FILE = `${DB_DIR}/db.json`;

/**
 * Loads db.json, creating the data directory when missing so the atomic
 * temp-file rename has somewhere to write. Falls back to an empty dataset
 * when the file cannot be created.
 */
const loadDb = async () => {
  try {
    await mkdir(DB_DIR, { recursive: true });
  } catch (error) {
    console.error(`Failed to create ${DB_DIR}`, error);
  }

  return JSONFilePreset<Data>(DB_FILE, defaultData);
};

export const db = await loadDb();

/**
 * Persists the in-memory data to db.json.
 * Writes are serialized and never propagate errors: an unhandled rejection from
 * a failed rename (e.g. EBUSY on a bind-mounted db.json) would kill the process.
 */
const writeDb = () => {
  db.write().catch((error) => {
    console.error("Failed to write db.json", error);
  });
};

export const getUser = (id: string) => {
  return db.data.users?.find((user: { id: string; name: string }) => user.id === id);
};

export const pushOrReplaceUser = (id: string, name: string) => {
  const user = getUser(id);

  if (user) {
    user.name = name;
  } else {
    if (!db.data.users) {
      db.data.users = [];
    }

    db.data.users.push({ id, name });
  }
  writeDb();
};

export const getReg = (id: string, date: string) => {
  return db.data.ilmot?.find(
    (ilmo: { userId: string; date: string }) => ilmo.userId === id && ilmo.date === date
  );
};

export const getRegByDate = (date: string) => {
  return db.data.ilmot?.filter((ilmo: { userId: string; date: string }) => ilmo.date === date);
};

export const deleteReg = (id: string, date: string) => {
  db.data.ilmot = db.data.ilmot?.filter(
    (ilmo: { userId: string; date: string }) => ilmo.userId !== id || ilmo.date !== date
  );
  writeDb();
};

export const addReg = (id: string, date: string) => {
  if (!db.data.ilmot) {
    db.data.ilmot = [];
  }
  db.data.ilmot.push({ userId: id, date });
  writeDb();
};
