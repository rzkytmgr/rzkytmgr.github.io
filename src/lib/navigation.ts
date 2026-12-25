export interface NavItemType {
    href: string;
    label: string;
}

export const NAV_ITEMS: NavItemType[] = [
    { href: "/", label: "Home" },
    { href: "/lab/", label: "Laboratory" },
    { href: "/projects/", label: "Projects" },
    { href: "/about/", label: "About" },
];

export function isNavActive(href: string, pathname: string): boolean {
    const current = pathname.endsWith("/") ? pathname : `${pathname}/`;

    return href === "/" ? current === "/" : current.startsWith(href);
}
