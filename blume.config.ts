import { defineConfig } from "blume";
import { cloudflare } from "blume/deploy";
import { filesystem, notion } from "blume/sources";
import * as v from "valibot";

const notionDatabases = Object.entries(process.env)
  .flatMap(([key, value]) => {
    const match = /^NOTION_DATABASE_ID(?:_(\d+))?$/.exec(key);
    const id = value?.trim();
    return match && id ? [{ n: Number(match[1] ?? 1), id }] : [];
  })
  .sort((a, b) => a.n - b.n);

const optionalUnknown = () => v.optional(v.unknown());

export default defineConfig({
  title: "個人開発ナレッジ",
  description: "個人開発のためのナレッジベース",
  deployment: cloudflare({ site: process.env.SITE_URL }),
  seo: { og: { enabled: false } },
  agents: {
    mcp: { enabled: true, route: "/mcp" },
  },
  content: {
    sources: [
      filesystem({ root: "docs" }),
      ...notionDatabases.map(({ n, id }) =>
        notion({
          prefix: n === 1 ? "notion" : `notion-${n}`,
          database: id,
          publishedValue:
            process.env[`NOTION_PUBLISHED_VALUE_${n}`]?.trim() ||
            process.env.NOTION_PUBLISHED_VALUE?.trim() ||
            "Published",
          concurrency: 1,
        }),
      ),
    ],
  },
  frontmatter: {
    extend: {
      okf_version: optionalUnknown(),
      license: optionalUnknown(),
      resource: optionalUnknown(),
      tags: optionalUnknown(),
      sources: optionalUnknown(),
      usage_window: optionalUnknown(),
      generated: optionalUnknown(),
      verified: optionalUnknown(),
      stale_after: optionalUnknown(),
      status: optionalUnknown(),
      superseded_by: optionalUnknown(),
      runtime: optionalUnknown(),
      computation: optionalUnknown(),
      parameters: optionalUnknown(),
      executor: optionalUnknown(),
      attester: optionalUnknown(),
    },
  },
});
