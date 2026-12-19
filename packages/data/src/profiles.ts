import type { Profile } from "@wealth/domain";
import type { WealthDb } from "./db";
import { Repo, recordState, systemClock, type Clock } from "./repo";

/** Call inside the transaction that creates a reference, not just during form review. */
export async function requireActiveProfile(db: WealthDb, id: string) {
  const profile = await db.profiles.get(id);
  if (!profile || profile.deletedAt) throw new Error("Owner is no longer active. Choose an active profile and review again.");
  return profile;
}

export async function editProfile(db: WealthDb, reviewed: Profile, name: string, relation: Profile["relation"], clock: Clock = systemClock) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Name required.");
  if (!["self", "spouse", "child", "parent", "other"].includes(relation)) throw new Error("Choose a valid relationship.");
  if ((reviewed.relation === "self") !== (relation === "self")) throw new Error("The self profile cannot be changed to or from another relationship.");
  return db.transaction("rw", db.profiles, async () => {
    await requireActiveProfile(db, reviewed.id);
    return new Repo(db.profiles, clock).update(reviewed.id, {name:trimmed, relation}, reviewed);
  });
}

/** Preserve every historical reference. No cascade, reassignment or physical delete. */
export async function archiveProfile(db: WealthDb, reviewed: Profile, clock: Clock = systemClock) {
  return db.transaction("rw", [db.profiles, db.ownerships, db.investmentAccounts], async () => {
    const current = await requireActiveProfile(db, reviewed.id);
    if (recordState(current) !== recordState(reviewed)) throw new Error("Profile changed since review. Reopen the editor; nothing was saved.");
    if (current.relation === "self") throw new Error("The self profile cannot be archived.");
    const ownerships = (await db.ownerships.where("profileId").equals(current.id).toArray()).filter(o => !o.deletedAt);
    const accounts = await db.investmentAccounts.where("profileId").equals(current.id).toArray();
    if (ownerships.length || accounts.length) {
      const details = [
        ownerships.length ? ownerships.length + " active ownership assignment(s), including assignments on archived records. Review Assign ownership." : "",
        accounts.length ? accounts.length + " investment account(s), including archived accounts. Review Investments." : "",
      ].filter(Boolean).join(" ");
      throw new Error("This profile is still referenced: " + details + " No records changed.");
    }
    await new Repo(db.profiles, clock).remove(current.id, reviewed);
  });
}

export async function restoreProfile(db: WealthDb, reviewed: Profile, clock: Clock = systemClock) {
  return db.transaction("rw", db.profiles, async () => {
    const current = await db.profiles.get(reviewed.id);
    if (!current?.deletedAt || recordState(current) !== recordState(reviewed)) throw new Error("Profile changed since review. Review the archived list again.");
    await new Repo(db.profiles, clock).restore(current.id, reviewed);
  });
}
