// Laboratory: the search box in the header filters the table rows by title or category.
// Works alongside table-sort.ts, which only reorders rows and leaves `hidden` alone.

const input = document.querySelector<HTMLInputElement>("[data-lab-search]");
const table = document.querySelector<HTMLTableElement>("[data-sort-table]");
const empty = document.querySelector<HTMLElement>("[data-lab-empty]");

if (input && table) {
    const body = table.tBodies[0];

    const filter = () => {
        const query = input.value.trim().toLowerCase();
        let shown = 0;

        Array.from(body.rows).forEach((row) => {
            const text =
                row.querySelector(".title")?.textContent?.toLowerCase() ?? "";
            const match = query === "" || text.includes(query);

            row.hidden = !match;
            if (match) shown++;
        });

        if (empty) empty.hidden = shown > 0;
    };

    input.addEventListener("input", filter);
    // Browsers may restore the field value on back navigation.
    filter();
}
