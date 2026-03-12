import type { EditNote } from './types';

const SHEET_URL = import.meta.env.VITE_NOTES_SHEET_URL as string | undefined;

/** Push a single note to the Google Sheet */
export async function pushNote(note: EditNote): Promise<boolean> {
  if (!SHEET_URL) return false;
  try {
    const res = await fetch(SHEET_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'add', note }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Delete a note from the Google Sheet by id */
export async function deleteNoteRemote(id: string): Promise<boolean> {
  if (!SHEET_URL) return false;
  try {
    const res = await fetch(SHEET_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', id }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Clear notes from the Google Sheet by route (or all) */
export async function clearNotesRemote(route?: 'cowork' | 'code'): Promise<boolean> {
  if (!SHEET_URL) return false;
  try {
    const res = await fetch(SHEET_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'clear', route: route ?? 'all' }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Pull all notes from the Google Sheet */
export async function pullNotes(): Promise<EditNote[] | null> {
  if (!SHEET_URL) return null;
  try {
    const res = await fetch(SHEET_URL);
    if (!res.ok) return null;
    const data = await res.json();
    return data as EditNote[];
  } catch {
    return null;
  }
}

export function isSyncEnabled(): boolean {
  return !!SHEET_URL;
}
