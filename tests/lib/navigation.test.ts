import { describe, expect, it } from "vitest";
import { isNavActive, NAV_ITEMS } from "@/lib/navigation";

describe("isNavActive", () => {
    it("matches home only on the root path", () => {
        expect(isNavActive("/", "/")).toBe(true);
        expect(isNavActive("/", "/post/")).toBe(false);
    });

    it("matches a section and every page inside it", () => {
        expect(isNavActive("/post/", "/post/")).toBe(true);
        expect(isNavActive("/post/", "/post/some-post/")).toBe(true);
        expect(isNavActive("/post/", "/post")).toBe(true);
        expect(isNavActive("/post/", "/bookmarks/")).toBe(false);
    });

    it("uses trailing slashes for every navigation link", () => {
        expect(NAV_ITEMS.every(({ href }) => href.endsWith("/"))).toBe(true);
    });
});
