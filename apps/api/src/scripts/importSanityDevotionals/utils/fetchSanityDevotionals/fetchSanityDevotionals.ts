import { z } from "zod";

const SANITY_API_VERSION = "v2025-02-19";

/** Everything the import reads of a devotional, with the image assets already as URLs. */
const QUERY = `*[_type == "devocionals"] | order(publishedAt asc) {
  _id, _createdAt, isPublished, title, "slug": slug.current, readingTime, publishedAt, biblicalPassage,
  "cover": mainImage { "url": asset->url, alt },
  body[] { ..., _type == "image" => { "url": asset->url, alt } },
  "author": author->{ _id, name, bio, "imageUrl": image.asset->url }
}`;

const span = z.object({
  _type: z.string(),
  text: z.string().optional(),
  marks: z.array(z.string()).optional(),
});

export const portableTextBlock = z.looseObject({
  _type: z.string(),
  _key: z.string().optional(),
  style: z.string().optional(),
  listItem: z.string().optional(),
  level: z.number().optional(),
  children: z.array(span).optional(),
  markDefs: z
    .array(
      z.looseObject({
        _key: z.string(),
        _type: z.string(),
        href: z.string().optional(),
      }),
    )
    .optional(),
  url: z.string().nullable().optional(),
  alt: z.string().nullable().optional(),
});
export type PortableTextBlock = z.infer<typeof portableTextBlock>;

const sanityDevotional = z.object({
  _id: z.string(),
  _createdAt: z.string(),
  isPublished: z.boolean().nullable().optional(),
  title: z.string().nullable().optional(),
  slug: z.string().nullable().optional(),
  readingTime: z.number().nullable().optional(),
  publishedAt: z.string().nullable().optional(),
  biblicalPassage: z.string().nullable().optional(),
  cover: z
    .object({
      url: z.string().nullable().optional(),
      alt: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  body: z.array(portableTextBlock).nullable().optional(),
  author: z
    .object({
      _id: z.string(),
      name: z.string().nullable().optional(),
      bio: z.array(portableTextBlock).nullable().optional(),
      imageUrl: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});
export type SanityDevotional = z.infer<typeof sanityDevotional>;

const response = z.object({ result: z.array(sanityDevotional) });

/**
 * Reads the devotionals of the legacy Sanity project through its HTTP query API (no SDK): the
 * dataset is public, so no token is needed. Only published documents (`perspective=published`).
 */
export async function fetchSanityDevotionals(input: {
  project: string;
  dataset: string;
  fetch?: typeof globalThis.fetch;
}): Promise<SanityDevotional[]> {
  const {
    project,
    dataset,
    fetch: fetchImplementation = globalThis.fetch,
  } = input;
  const url = new URL(
    `https://${project}.api.sanity.io/${SANITY_API_VERSION}/data/query/${dataset}`,
  );
  url.searchParams.set("query", QUERY);
  url.searchParams.set("perspective", "published");
  const res = await fetchImplementation(url);
  if (!res.ok) throw new Error(`Sanity answered ${res.status}`);
  return response.parse(await res.json()).result;
}
