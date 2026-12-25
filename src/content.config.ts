import { file, glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const writeups = defineCollection({
    loader: glob({
        base: "./contents/writeups",
        pattern: "*.mdx",
        generateId: ({ entry }) =>
            entry
                .replace(/\.mdx$/, "")
                .replace(/^\d{8}_/, "")
                .replace(/^\d+_/, ""),
    }),
    schema: z.object({
        id: z.string(),
        tag: z.string(),
        slug: z.string(),
        title: z.string(),
        description: z.string(),
        date: z.string(),
        reading_time: z.string(),
    }),
});

const showcase = defineCollection({
    loader: glob({
        base: "./contents/showcase",
        pattern: "*.mdx",
        generateId: ({ entry }) =>
            entry.replace(/\.mdx$/, "").replace(/^\d{8}_/, ""),
    }),
    schema: z.object({
        id: z.string(),
        slug: z.string(),
        title: z.string(),
        description: z.string(),
        thumbnail: z.string(),
        category: z.string(),
        tech_stack: z.array(z.string()),
        date: z.string(),
        reading_time: z.string(),
        is_archive: z.boolean(),
        link: z
            .object({
                repository: z.string().optional(),
                preview: z.string().optional(),
            })
            .optional(),
    }),
});

const laboratory = defineCollection({
    loader: glob({
        base: "./contents/laboratory",
        pattern: "*.mdx",
        generateId: ({ entry }) =>
            entry.replace(/\.mdx$/, "").replace(/^\d{8}_/, ""),
    }),
    schema: z.object({
        id: z.string(),
        slug: z.string(),
        title: z.string(),
        description: z.string(),
        category: z.string(),
        stack: z.array(z.string()),
        date: z.string(),
        reading_time: z.string(),
        links: z
            .array(
                z.object({
                    label: z.string(),
                    url: z.string().url(),
                }),
            )
            .optional(),
    }),
});

const exploration = defineCollection({
    loader: file("contents/exploration.yaml"),
    schema: z.object({
        id: z.string(),
        title: z.string(),
        author: z.string(),
        // Publication year of the linked piece, shown in the citation.
        date: z.string(),
        // A passage quoted from the piece after reading it, kept verbatim with its own punctuation.
        quote: z.string().optional(),
        link: z.string().url(),
        // When it was saved here; used only for ordering.
        added: z.string(),
    }),
});

const about = defineCollection({
    loader: glob({
        base: "./contents",
        pattern: "about.mdx",
    }),
    schema: z.object({}),
});

export const collections = {
    about,
    writeups,
    showcase,
    laboratory,
    exploration,
};
