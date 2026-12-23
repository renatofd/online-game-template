import type { Client } from "@colyseus/core";
import { Encoder, type SchemaType, schema, t } from "@colyseus/schema";
import { describe, expect, it } from "vitest";
import { InterestManager } from "./InterestManager";

const Thing = schema({ x: t.number(), y: t.number() }, "Thing");
type Thing = SchemaType<typeof Thing>;

const thing = (x: number) => {
  const made = new Thing({ x, y: 0 });
  // A schema instance needs a root before a view can hold it.
  new Encoder(made);
  return made;
};

describe("InterestManager", () => {
  it("shows what is near, always the own entity, and never what canSee refuses", () => {
    const interest = new InterestManager<Thing>({ radius: 100 });
    for (const sessionId of ["ana", "bia"]) interest.addViewer({ sessionId } as Client);
    const entities = new Map([
      ["ana", thing(0)],
      ["bia", thing(20)],
      ["chest-of-ana", thing(10)],
      ["far", thing(500)],
    ]);
    const update = (canSee?: (viewer: string, id: string) => boolean) =>
      interest.update(entities, (id) => entities.get(id), undefined, canSee);

    update((viewer, id) => !id.startsWith("chest-of-") || id === `chest-of-${viewer}`);
    expect([...interest.visibleTo("ana")].sort()).toEqual(["ana", "bia", "chest-of-ana"]);
    expect([...interest.visibleTo("bia")].sort()).toEqual(["ana", "bia"]);

    // Open to everyone later: it shows up; refused again: it goes.
    update();
    expect(interest.visibleTo("bia").has("chest-of-ana")).toBe(true);
    update((_viewer, id) => id !== "chest-of-ana");
    expect(interest.visibleTo("bia").has("chest-of-ana")).toBe(false);
    // Always itself, whatever canSee says.
    update(() => false);
    expect([...interest.visibleTo("ana")]).toEqual(["ana"]);
  });
});
