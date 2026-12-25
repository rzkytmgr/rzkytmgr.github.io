// Navbar behaviour: border and avatar on scroll, and the search palette.

interface SearchItem {
    title: string;
    kind: string;
    href: string;
}

const ESCAPES: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
};

function escapeHtml(value: string): string {
    return value.replace(/[&<>"]/g, (char) => ESCAPES[char]);
}

function bindScroll(header: HTMLElement) {
    // On the home page the avatar is hidden until the hero avatar has scrolled under the navbar.
    // Pages without a hero avatar keep whatever the markup says (shown).
    const heroAvatar =
        document.querySelector<HTMLElement>("[data-hero-avatar]");

    function sync() {
        header.classList.toggle("is-scrolled", window.scrollY > 8);

        if (heroAvatar) {
            const passed =
                heroAvatar.getBoundingClientRect().bottom <=
                header.offsetHeight;

            header.dataset.avatar = passed ? "shown" : "hidden";
        }
    }

    window.addEventListener("scroll", sync, { passive: true });
    sync();
}

function bindPalette() {
    const palette = document.getElementById("search-palette");
    const input = document.getElementById(
        "search-input",
    ) as HTMLInputElement | null;
    const list = document.getElementById("search-list");
    const openButton = document.getElementById("search-open");
    const indexNode = document.getElementById("search-index");

    if (!palette || !input || !list || !openButton || !indexNode) {
        return;
    }

    const items: SearchItem[] = JSON.parse(indexNode.textContent ?? "[]");
    const isMac = /Mac|iPhone|iPad/.test(
        navigator.platform || navigator.userAgent,
    );
    const kbd = document.getElementById("search-kbd");

    if (kbd) {
        kbd.textContent = isMac ? "⌘K" : "Ctrl K";
    }

    let active = 0;
    let shown: SearchItem[] = [];

    const isOpen = () => palette.classList.contains("is-open");

    function render() {
        const query = input!.value.trim().toLowerCase();

        shown = items
            .filter(
                (item) =>
                    !query ||
                    item.title.toLowerCase().includes(query) ||
                    item.kind.toLowerCase().includes(query),
            )
            .slice(0, 12);

        if (active >= shown.length) {
            active = 0;
        }

        list!.innerHTML = shown.length
            ? shown
                  .map(
                      (item, index) =>
                          `<li><a href="${escapeHtml(item.href)}" class="${index === active ? "is-active" : ""}"><span>${escapeHtml(item.title)}</span><span>${escapeHtml(item.kind)}</span></a></li>`,
                  )
                  .join("")
            : '<li class="sh-palette__empty">No matches.</li>';
    }

    function open() {
        palette!.classList.add("is-open");
        input!.value = "";
        active = 0;
        render();
        input!.focus();
    }

    function close() {
        palette!.classList.remove("is-open");
    }

    openButton.addEventListener("click", open);
    palette.addEventListener("click", (event) => {
        if (event.target === palette) {
            close();
        }
    });
    input.addEventListener("input", () => {
        active = 0;
        render();
    });

    document.addEventListener("keydown", (event) => {
        const target = event.target as Element | null;
        const typing =
            !!target?.closest?.("input, textarea, select, [contenteditable]") &&
            target !== input;
        // Pages with their own list filter keep "/" for it.
        const slashFree = !document.querySelector("[data-search-shortcut]");

        if (
            (event.key === "k" && (event.metaKey || event.ctrlKey)) ||
            (event.key === "/" &&
                slashFree &&
                !isOpen() &&
                !typing &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.altKey)
        ) {
            event.preventDefault();
            isOpen() ? close() : open();

            return;
        }

        if (!isOpen()) {
            return;
        }

        if (event.key === "Escape") {
            close();
        } else if (event.key === "ArrowDown" && shown.length) {
            event.preventDefault();
            active = (active + 1) % shown.length;
            render();
        } else if (event.key === "ArrowUp" && shown.length) {
            event.preventDefault();
            active = (active - 1 + shown.length) % shown.length;
            render();
        } else if (event.key === "Enter" && shown[active]) {
            window.location.href = shown[active].href;
        }
    });
}

export function bindShell() {
    const header = document.getElementById("site-header");

    if (header) {
        bindScroll(header);
    }

    bindPalette();
}
