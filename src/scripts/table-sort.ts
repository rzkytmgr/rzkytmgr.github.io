// Click a column header to sort the table by it; clicking again flips ASC and DESC.

const table = document.querySelector<HTMLTableElement>("[data-sort-table]");

if (table) {
    const body = table.tBodies[0];
    const buttons = Array.from(
        table.querySelectorAll<HTMLButtonElement>("[data-sort-key]"),
    );

    // The server renders the table sorted by number, ascending.
    let activeKey = "no";
    let ascending = true;

    function valueOf(row: HTMLTableRowElement, key: string): string | number {
        const raw =
            row.dataset[`sort${key[0].toUpperCase()}${key.slice(1)}`] ?? "";
        const numeric = key === "no" || key === "date";

        return numeric ? Number(raw) : raw;
    }

    function sort() {
        const rows = Array.from(body.rows);

        rows.sort((a, b) => {
            const left = valueOf(a, activeKey);
            const right = valueOf(b, activeKey);
            const order =
                typeof left === "number" && typeof right === "number"
                    ? left - right
                    : String(left).localeCompare(String(right));

            return ascending ? order : -order;
        });

        rows.forEach((row) => body.appendChild(row));

        buttons.forEach((button) => {
            const th = button.closest("th");
            const state =
                button.dataset.sortKey === activeKey
                    ? ascending
                        ? "ascending"
                        : "descending"
                    : "none";

            th?.setAttribute("aria-sort", state);
        });
    }

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            const key = button.dataset.sortKey ?? "no";

            if (key === activeKey) {
                ascending = !ascending;
            } else {
                activeKey = key;
                ascending = true;
            }

            sort();
        });
    });
}

export {};
