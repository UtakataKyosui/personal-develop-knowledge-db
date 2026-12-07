import { defineConfig } from "blume";
import { cloudflare } from "blume/deploy";
import { z } from "zod";

export default defineConfig({
  title: "個人開発ナレッジ",
  description: "個人開発のためのナレッジベース",
  deployment: cloudflare({ site: process.env.SITE_URL }),
  seo: { og: { enabled: false } },
  frontmatter: {
    extend: {
      okf_version: z.unknown().optional(),
      license: z.unknown().optional(),
      resource: z.unknown().optional(),
      tags: z.unknown().optional(),
      sources: z.unknown().optional(),
      usage_window: z.unknown().optional(),
      generated: z.unknown().optional(),
      verified: z.unknown().optional(),
      stale_after: z.unknown().optional(),
      status: z.unknown().optional(),
      superseded_by: z.unknown().optional(),
      runtime: z.unknown().optional(),
      computation: z.unknown().optional(),
      parameters: z.unknown().optional(),
      executor: z.unknown().optional(),
      attester: z.unknown().optional(),
    },
  },
});
