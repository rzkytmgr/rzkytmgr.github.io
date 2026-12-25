import { readFileSync } from "node:fs";
import path from "node:path";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import type { HTMLElement, HTMLInputElement } from "happy-dom";

const distDir = path.resolve(__dirname, "../..", "dist");

// Scripts shared across pages (e.g. list-filter) are emitted as external
// chunks. Inline their side-effect imports so they can be evaluated as plain
// code; chunks with named imports/exports (the main layout) are skipped, as
// they were when only inline scripts were evaluated.
function bundleExternalScript(src: string): string | null {
    const file = path.join(distDir, src);
    const code = readFileSync(file, "utf8").replace(
        /import\s*["'](\.\/[^"']+)["'];?/g,
        (_, specifier: string) =>
            bundleExternalScript(
                path.posix.join(path.posix.dirname(src), specifier),
            ) ?? "",
    );

    return /(^|[;}\s])(import|export)[\s{*]/.test(code) ? null : code;
}

function loadPage(pagePath: string) {
    const html = readFileSync(path.join(distDir, pagePath), "utf8");
    const window = new Window({ url: `https://example.com/${pagePath}` });
    window.document.write(html);

    const scripts = Array.from(
        window.document.querySelectorAll("script[type='module']"),
    ).map((script) => {
        const src = script.getAttribute("src");

        return src ? bundleExternalScript(src) : (script.textContent ?? "");
    });

    for (const code of scripts) {
        if (code) {
            window.eval(code);
        }
    }

    return window;
}

function clickPills(window: Window, key: string) {
    const pill = window.document.querySelector<HTMLElement>(
        `[data-filter-key="${key}"]`,
    );
    expect(pill, `pill "${key}" should exist`).toBeTruthy();
    pill!.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
}

function visibleCount(elements: HTMLElement[]) {
    return elements.filter((element) => !element.hasAttribute("hidden")).length;
}

const PILL_ACTIVE = ["text-zinc-950", "dark:text-zinc-50"];
const PILL_IDLE = [
    "text-zinc-700",
    "hover:text-zinc-950",
    "dark:text-zinc-300",
    "dark:hover:text-zinc-50",
];

function expectPillState(window: Window, key: string, active: boolean) {
    const pill = window.document.querySelector<HTMLElement>(
        `[data-filter-key="${key}"]`,
    )!;
    const activeClasses = PILL_ACTIVE.filter((cls) =>
        pill.classList.contains(cls),
    );
    const idleClasses = PILL_IDLE.filter((cls) => pill.classList.contains(cls));

    expect(pill.getAttribute("aria-pressed"), `aria-pressed for ${key}`).toBe(
        String(active),
    );

    // Pills with their own styling (data-filter-plain) are styled from aria-pressed only.
    if (pill.hasAttribute("data-filter-plain")) {
        expect(activeClasses.length + idleClasses.length).toBe(0);

        return;
    }

    expect(activeClasses.length > 0, `active classes on ${key}`).toBe(active);
    expect(idleClasses.length > 0, `idle classes on ${key}`).toBe(!active);
}

const hasDist = existsSync(path.join(distDir, "index.html"));

describe.skipIf(!hasDist)("home writeups filter (bundled)", () => {
    it("filters cards by category pill and restores on second click", () => {
        const window = loadPage("index.html");
        const document = window.document;

        const cards = Array.from(
            document.querySelectorAll<HTMLElement>("[data-filter-item]"),
        );
        expect(cards.length).toBe(11);
        expect(visibleCount(cards)).toBe(11);

        clickPills(window, "Performance");

        const performance = cards.filter(
            (card) => card.dataset.filterTag === "Performance",
        );
        expect(performance.length).toBe(2);
        expect(visibleCount(cards)).toBe(2);

        const pill = document.querySelector<HTMLElement>(
            "[data-filter-key='Performance']",
        )!;
        expect(pill.getAttribute("aria-pressed")).toBe("true");
        expectPillState(window, "Performance", true);
        expectPillState(window, "all", false);

        const indicator = document.querySelector<HTMLElement>(
            "[data-filter-indicator]",
        )!;
        expect(indicator.style.opacity).toBe("1");
        expect(indicator.style.width).not.toBe("");

        clickPills(window, "Performance");
        expect(visibleCount(cards)).toBe(11);
        expectPillState(window, "Performance", false);
        expectPillState(window, "all", true);
    });
});
