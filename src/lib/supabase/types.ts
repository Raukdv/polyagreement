import type { Database } from "./database.types";

/**
 * The generated database types, with what the generator cannot know: some
 * columns are filled on insert by a trigger (the space of the agreement, the
 * external person or the linked agreement), so the app never sends them.
 * database.types.ts is regenerated as is; adjustments live here.
 */

type PublicTables = Database["public"]["Tables"];

/** Columns a BEFORE INSERT trigger fills. Keep in sync with the migrations. */
type TriggerFilled = {
  agreement_participants: "space_id";
  agreement_notes: "space_id";
  agreement_value_tags: "space_id";
  principle_stances: "space_id";
  agreement_external_people: "space_id";
  external_bonds: "space_id";
  agreement_links: "space_id";
};

type WithOptional<T, K extends PropertyKey> = Omit<T, K> & Partial<Pick<T, Extract<K, keyof T>>>;

type Tables = {
  [T in keyof PublicTables]: T extends keyof TriggerFilled
    ? Omit<PublicTables[T], "Insert"> & { Insert: WithOptional<PublicTables[T]["Insert"], TriggerFilled[T]> }
    : PublicTables[T];
};

export type AppDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & { Tables: Tables };
};
