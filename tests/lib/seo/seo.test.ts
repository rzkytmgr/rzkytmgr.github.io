import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contentLastModified } from "@/lib/seo/content-dates";

const SITE = "https://rzkytmgr.github.io";
const distDir = path.resolve(__dirname, "../../..", "dist");
const hasDist = existsSync(path.join(distDir, "index.html"));
const NOINDEX = new Set(["/bookmarks/", "/404.html"]);

function htmlFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);

        if (statSync(full).isDirectory()) {
            return htmlFiles(full);
        }

        return name.endsWith(".html") ? [full] : [];
    });
}

function routeOf(file: string): string {
    const relative = path.relative(distDir, file).split(path.sep).join("/");

    return relative.endsWith("index.html")
        ? `/${relative.slice(0, -"index.html".length)}`
        : `/${relative}`;
}

function read(html: string, pattern: RegExp): string | undefined {
    return pattern.exec(html)?.[1];
}

describe("contentLastModified", () => {
    const dates = contentLastModified();

    it("dates every article from its frontmatter", () => {
        expect(dates.get("/post/observability-for-small-teams/")).toBe(
            "2026-08-22",
        );
        expect(dates.get("/lab/automating-ci-cd-deployment-pipeline/")).toBe(
            "2026-10-21",
        );
    });

    it("dates listings and home by their newest entry", () => {
        expect(dates.get("/post/")).toBe("2026-10-30");
        expect(dates.get("/projects/")).toBe("2026-11-12");
        expect(dates.get("/")).toBe("2026-11-12");
    });
});

function sitemapHasNoShowcase(): boolean {
    const file = path.join(distDir, "sitemap-0.xml");

    return (
        !existsSync(file) || !readFileSync(file, "utf8").includes("/showcase/")
    );
}

describe.skipIf(!hasDist)("SEO metadata (bundled)", () => {
    const allPages = htmlFiles(distDir).map((file) => ({
        route: routeOf(file),
        html: readFileSync(file, "utf8"),
    }));
    // Redirect stubs (e.g. the old /showcase/ URLs) are checked separately below.
    const isRedirect = (html: string) => html.includes('http-equiv="refresh"');
    const pages = allPages.filter(({ html }) => !isRedirect(html));

    it("redirects the old /showcase/ URLs to /projects/", () => {
        const redirects = new Map(
            allPages
                .filter(({ html }) => isRedirect(html))
                .map(({ route, html }) => [
                    route,
                    read(html, /http-equiv="refresh" content="0;url=([^"]+)"/),
                ]),
        );

        expect(redirects.get("/showcase/")).toBe("/projects/");
        expect(redirects.get("/showcase/devnotes-knowledge-base/")).toBe(
            "/projects/devnotes-knowledge-base/",
        );
        expect(sitemapHasNoShowcase()).toBe(true);
    });

    it("gives every page a unique, branded title", () => {
        const titles = pages.map(({ route, html }) => {
            const title = read(html, /<title>([^<]*)<\/title>/)!;

            if (route === "/") {
                expect(title.startsWith("rzkytmgr — ")).toBe(true);
            } else {
                expect(title.endsWith(" · rzkytmgr"), route).toBe(true);
            }

            return title;
        });

        expect(new Set(titles).size).toBe(titles.length);
    });

    it("keeps meta descriptions within 160 characters", () => {
        for (const { route, html } of pages) {
            const description = read(
                html,
                /<meta name="description" content="([^"]*)"/,
            );

            expect(description, route).toBeTruthy();
            expect(description!.length, route).toBeLessThanOrEqual(160);
        }
    });

    it("canonicalises indexable pages and noindexes the rest", () => {
        for (const { route, html } of pages) {
            const canonical = read(
                html,
                /<link rel="canonical" href="([^"]*)"/,
            );
            const robots = read(html, /<meta name="robots" content="([^"]*)"/);

            if (NOINDEX.has(route)) {
                expect(robots, route).toContain("noindex");
                expect(canonical, route).toBeUndefined();
            } else {
                expect(robots, route).toBeUndefined();
                expect(canonical, route).toBe(`${SITE}${route}`);
            }
        }
    });

    it("marks articles up as articles with structured data", () => {
        for (const { route, html } of pages) {
            const section = /^\/(post|lab|projects)\/[^/]+\/$/.exec(route)?.[1];
            const ldJson = read(
                html,
                /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
            );

            if (!section) {
                continue;
            }

            const data = JSON.parse(ldJson!);

            expect(
                read(html, /<meta property="og:type" content="([^"]*)"/),
            ).toBe("article");
            expect(data["@type"]).toBe(
                section === "post" ? "BlogPosting" : "Article",
            );
            expect(data.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
            expect(data.url).toBe(`${SITE}${route}`);
            expect(html).toContain('property="article:published_time"');
        }
    });

    it("describes the site and its author on the home page", () => {
        const home = pages.find(({ route }) => route === "/")!;
        const data = JSON.parse(
            read(
                home.html,
                /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
            )!,
        );

        expect(data.map((item: { "@type": string }) => item["@type"])).toEqual([
            "WebSite",
            "Person",
        ]);
    });

    it("links internal pages with trailing slashes", () => {
        for (const { route, html } of pages) {
            const links = [...html.matchAll(/href="(\/[^"#?]*)"/g)].map(
                (match) => match[1],
            );
            const pageLinks = links.filter(
                (href) => !/\.[a-z0-9]+$/i.test(href),
            );

            for (const href of pageLinks) {
                expect(href.endsWith("/"), `${href} on ${route}`).toBe(true);
            }
        }
    });

    it("points robots.txt at a sitemap that exists and is complete", () => {
        const robots = readFileSync(path.join(distDir, "robots.txt"), "utf8");
        const sitemap = readFileSync(
            path.join(distDir, "sitemap-0.xml"),
            "utf8",
        );
        const entries = [
            ...sitemap.matchAll(
                /<url><loc>([^<]+)<\/loc>(<lastmod>[^<]+<\/lastmod>)?/g,
            ),
        ];

        expect(robots).toContain(`Sitemap: ${SITE}/sitemap-index.xml`);
        expect(existsSync(path.join(distDir, "sitemap-index.xml"))).toBe(true);
        expect(sitemap).not.toContain("/bookmarks/");

        for (const [, loc, lastmod] of entries) {
            if (/\/(post|lab|projects)\/[^/]+\/$/.test(loc)) {
                expect(lastmod, loc).toBeTruthy();
            }
        }
    });
});
