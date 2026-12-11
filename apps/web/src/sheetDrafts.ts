import { parseRupeesString, type Paise } from "@wealth/domain";
import type { CellEdit } from "./sheetModel";

export type DraftState = { edits: CellEdit[]; previous: CellEdit[] | null };
export const emptyDraftState = (): DraftState => ({ edits: [], previous: null });
const keyOf = (c: CellEdit) => c.month + "|" + c.key;

/** A single edit, rectangle paste or copy is one draft operation, never a database write. */
export function stageDraftOperation(state: DraftState, changes: CellEdit[], original: (month:string,key:string)=>Paise|null): DraftState {
  const map = new Map(state.edits.map(c=>[keyOf(c),c]));
  for (const change of changes) {
    const value = parseRupeesString(change.raw);
    if (value === null || value < 0 || !change.raw.trim()) throw new Error("Invalid draft amount.");
    const key = keyOf(change);
    if (value === original(change.month,change.key)) map.delete(key);
    else if (parseRupeesString(map.get(key)?.raw ?? "") !== value) map.set(key,change);
  }
  const edits = [...map.values()];
  if (edits.length === state.edits.length && edits.every((c,i)=>c===state.edits[i])) return state;
  return { edits, previous: state.edits };
}

export function undoDraftOperation(state: DraftState): DraftState {
  return state.previous === null ? state : { edits: state.previous, previous: null };
}
