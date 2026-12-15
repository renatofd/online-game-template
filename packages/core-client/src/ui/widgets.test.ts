// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { I18n } from "../i18n/i18n";
import { PlayerList, Scoreboard, type ScoreRow } from "./widgets";

function dot(colour: string): Node {
  const el = document.createElement("i");
  el.className = "dot";
  el.dataset.colour = colour;
  return el;
}

const rows: ScoreRow[] = [
  { id: "a", name: "Ana", score: 3, mark: () => dot("gold"), frame: "gold" },
  { id: "b", name: "Bruno", score: 5 },
  { id: "c", name: "Caio", score: 1, mark: () => null },
];

describe("score rows", () => {
  it("draws the mark before the name and the frame on the row", () => {
    const board = new Scoreboard(new I18n());
    board.update(rows, "a");
    const items = [...board.el.querySelectorAll("li.ui-score-row")];
    expect(items.map((li) => li.querySelector("bdi")?.textContent)).toEqual(["Bruno", "Ana", "Caio"]);

    const [bruno, ana, caio] = items;
    if (!bruno || !ana || !caio) throw new Error("three rows expected");
    expect(ana.getAttribute("data-frame")).toBe("gold");
    const name = ana.querySelector(".ui-score-name");
    expect(name?.firstElementChild?.className).toBe("ui-score-mark");
    expect(name?.querySelector(".ui-score-mark .dot")?.getAttribute("data-colour")).toBe("gold");

    // No mark (missing or null) and no frame: the row is as before.
    for (const li of [bruno, caio]) {
      expect(li.hasAttribute("data-frame")).toBe(false);
      expect(li.querySelector(".ui-score-mark")).toBeNull();
    }
  });

  it("gives the scoreboard and the player list their own mark nodes", () => {
    const i18n = new I18n();
    const board = new Scoreboard(i18n);
    const list = new PlayerList(i18n);
    board.update(rows, "a");
    list.update(rows, "a");
    list.setOpen(true);
    const inBoard = board.el.querySelector(".dot");
    const inList = list.el.querySelector(".dot");
    expect(inBoard).not.toBeNull();
    expect(inList).not.toBeNull();
    expect(inBoard).not.toBe(inList);
    expect(board.el.contains(inBoard)).toBe(true);
    expect(list.el.contains(inList)).toBe(true);
  });
});
