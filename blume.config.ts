import { defineConfig } from "blume";
import { cloudflare } from "blume/deploy";
import { filesystem, notion } from "blume/sources";
import * as v from "valibot";

const notionDatabaseIds = (process.env.NOTION_DATABASE_ID ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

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
      ...notionDatabaseIds.map((database, index) =>
        notion({
          prefix: index === 0 ? "notion" : `notion-${index + 1}`,
          database,
          publishedValue: process.env.NOTION_PUBLISHED_VALUE ?? "Published",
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
