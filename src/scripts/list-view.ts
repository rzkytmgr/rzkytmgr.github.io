// Switches a list page between its list and card layouts (dropdown) and remembers the choice.

const root = document.querySelector<HTMLElement>("[data-view]");
const trigger = document.getElementById("view-menu-btn");
const menu = document.getElementById("view-menu-list");
const options = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-view-set]"),
);

function apply(view: string) {
    if (!root) {
        return;
    }

    root.dataset.view = view;
    options.forEach((option) => {
        option.setAttribute(
            "aria-checked",
            String(option.dataset.viewSet === view),
        );
    });
}

function setOpen(open: boolean) {
    if (!trigger || !menu) {
        return;
    }

    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
}

if (root && trigger && menu) {
    apply(root.dataset.view ?? "list");

    trigger.addEventListener("click", () => setOpen(menu.hidden));

    options.forEach((option) => {
        option.addEventListener("click", () => {
            const view = option.dataset.viewSet ?? "list";

            apply(view);
            setOpen(false);
            trigger.focus();

            try {
                localStorage.setItem(root.dataset.viewKey ?? "list-view", view);
            } catch {
                // Storage can be unavailable (private mode); the choice just won't persist.
            }
        });
    });

    document.addEventListener("click", (event) => {
        if (!menu.hidden && !(event.target as Element).closest(".view-menu")) {
            setOpen(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !menu.hidden) {
            setOpen(false);
            trigger.focus();
        }
    });
}

export {};
