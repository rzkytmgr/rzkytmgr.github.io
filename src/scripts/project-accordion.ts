// Projects page: animate opening and closing of each project <details>.
// Without JS the native `name` attribute still keeps one project open at a
// time; with JS we take over so both the opening and the closing one animate.
const items = Array.from(
    document.querySelectorAll<HTMLDetailsElement>("details.proj-details"),
);
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const DURATION = 280;
const EASING = "cubic-bezier(0.2, 0, 0, 1)";

const bodyOf = (d: HTMLDetailsElement) =>
    d.querySelector<HTMLElement>(".proj-body");

function expand(d: HTMLDetailsElement) {
    d.open = true;
    const body = bodyOf(d);
    if (!body || reduced.matches) return;
    body.animate(
        [
            { height: "0px", opacity: 0 },
            { height: `${body.scrollHeight}px`, opacity: 1 },
        ],
        { duration: DURATION, easing: EASING },
    );
}

function collapse(d: HTMLDetailsElement) {
    const body = bodyOf(d);
    if (!body || reduced.matches) {
        d.open = false;
        return;
    }
    d.classList.add("is-closing");
    body.animate(
        [
            { height: `${body.offsetHeight}px`, opacity: 1 },
            { height: "0px", opacity: 0 },
        ],
        { duration: DURATION, easing: EASING },
    ).onfinish = () => {
        d.open = false;
        d.classList.remove("is-closing");
    };
}

items.forEach((d) => {
    d.removeAttribute("name");
    d.querySelector("summary")?.addEventListener("click", (e) => {
        e.preventDefault();
        if (d.open && !d.classList.contains("is-closing")) {
            collapse(d);
            return;
        }
        items.forEach((other) => {
            if (other !== d && other.open) collapse(other);
        });
        expand(d);
    });
});
