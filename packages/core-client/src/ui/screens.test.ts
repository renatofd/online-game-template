// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { I18n } from "../i18n/i18n";
import { hudView, menuScreen } from "./screens";

const base = {
  title: "Demo",
  name: "",
  maxNameLength: 16,
  canFullscreen: false,
  onNameInput: () => {},
  onPlay: () => {},
  onLocale: () => {},
  onFullscreen: () => {},
  onSettings: () => {},
};

describe("main menu", () => {
  it("shows a button per game page, under Play, in order", () => {
    const opened: string[] = [];
    const el = menuScreen(new I18n(), {
      ...base,
      pages: [
        { id: "achievements", label: "Achievements", onOpen: () => opened.push("achievements") },
        { id: "credits", label: "Credits", onOpen: () => opened.push("credits") },
      ],
    });
    const row = el.querySelector(".ui-menu-pages");
    expect(row?.previousElementSibling?.tagName).toBe("FORM");
    const buttons = [...(row?.querySelectorAll<HTMLButtonElement>("button[data-page]") ?? [])];
    expect(buttons.map((b) => b.textContent)).toEqual(["Achievements", "Credits"]);
    buttons[1]?.click();
    expect(opened).toEqual(["credits"]);
  });

  it("has no page row without pages", () => {
    expect(menuScreen(new I18n(), base).querySelector(".ui-menu-pages")).toBeNull();
    expect(menuScreen(new I18n(), { ...base, pages: [] }).querySelector(".ui-menu-pages")).toBeNull();
  });
});

describe("HUD bar on touch", () => {
  const bar = (onChat?: () => void) =>
    hudView(
      new I18n(),
      {
        onMenu: () => {},
        canFullscreen: false,
        onFullscreen: () => {},
        touch: true,
        onChat,
        onPlayers: () => {},
        widgets: [],
        gameHud: document.createElement("div"),
      },
      document.createElement("div"),
    ).textContent;

  it("has a chat button only when the game has a chat", () => {
    expect(bar(() => {})).toContain("💬");
    expect(bar()).not.toContain("💬");
  });
});
