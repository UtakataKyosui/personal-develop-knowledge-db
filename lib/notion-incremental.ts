import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { Client } from "@notionhq/client";
import {
  notionSource,
  type NotionClientLike,
  type NotionSourceOptions,
} from "blume/sources/notion.ts";
import type { ContentSource, SourceContext } from "blume/sources/types.ts";

type PageList = Awaited<ReturnType<NotionClientLike["dataSources"]["query"]>>;
type BlockList = Awaited<
  ReturnType<NotionClientLike["blocks"]["children"]["list"]>
>;
type Block = BlockList["results"][number];

interface CachedList {
  /** ページの last_edited_time。一覧クエリで見た値と一致する間だけ有効。 */
  edited: string;
  fetchedAt: number;
  results: Block[];
}

type BlockCache = Record<string, CachedList>;

/** Notionがページの更新時刻を返さない編集（同期ブロック等）を拾うため、この期間を過ぎたら取り直す。 */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const readCache = async (file: string): Promise<BlockCache> => {
  try {
    return JSON.parse(await readFile(file, "utf-8")) as BlockCache;
  } catch {
    return {};
  }
};

const writeCache = async (file: string, cache: BlockCache): Promise<void> => {
  try {
    await mkdir(join(file, ".."), { recursive: true });
    await writeFile(file, `${JSON.stringify(cache)}\n`, "utf-8");
  } catch {
    // キャッシュは最適化なので、書き込み失敗でビルドを止めない。
  }
};

interface Run {
  previous: BlockCache;
  next: BlockCache;
  pageEdited: Map<string, string>;
  /** ブロックID → そのブロックが属するページID。 */
  owners: Map<string, string>;
  pending: Map<string, Block[]>;
}

const newRun = (previous: BlockCache): Run => ({
  next: {},
  owners: new Map(),
  pageEdited: new Map(),
  pending: new Map(),
  previous,
});

const registerChildren = (run: Run, owner: string, blocks: Block[]): void => {
  for (const block of blocks) {
    if (block.has_children) {
      run.owners.set(block.id, owner);
    }
  }
};

const createClient = (getRun: () => Run): NotionClientLike => {
  let real: NotionClientLike | undefined;
  const client = (): NotionClientLike => {
    if (real) {
      return real;
    }
    const auth = process.env.NOTION_TOKEN;
    if (!auth) {
      throw new Error("NOTION_TOKEN is not set");
    }
    real = new Client({ auth }) as unknown as NotionClientLike;
    return real;
  };

  return {
    blocks: {
      children: {
        list: async (args) => {
          const run = getRun();
          const owner = run.owners.get(args.block_id);
          const edited = owner ? run.pageEdited.get(owner) : undefined;
          if (!owner || !edited) {
            return client().blocks.children.list(args);
          }

          const cached = run.previous[args.block_id];
          if (
            cached &&
            cached.edited === edited &&
            Date.now() - cached.fetchedAt < MAX_AGE_MS
          ) {
            run.next[args.block_id] = cached;
            registerChildren(run, owner, cached.results);
            return { has_more: false, next_cursor: null, results: cached.results };
          }

          const response = await client().blocks.children.list(args);
          const collected = args.start_cursor
            ? (run.pending.get(args.block_id) ?? [])
            : [];
          collected.push(...response.results);
          registerChildren(run, owner, response.results);
          if (response.has_more) {
            run.pending.set(args.block_id, collected);
          } else {
            run.pending.delete(args.block_id);
            run.next[args.block_id] = {
              edited,
              fetchedAt: Date.now(),
              results: collected,
            };
          }
          return response;
        },
      },
    },
    databases: {
      retrieve: (args) => client().databases.retrieve(args),
    },
    dataSources: {
      query: async (args): Promise<PageList> => {
        const response = await client().dataSources.query(args);
        const run = getRun();
        for (const page of response.results) {
          run.owners.set(page.id, page.id);
          if (page.last_edited_time) {
            run.pageEdited.set(page.id, page.last_edited_time);
          }
        }
        return response;
      },
    },
  };
};

/**
 * 本文ブロックの取得を、更新されていないページについて省くNotionソース。
 * ページ一覧の `last_edited_time` が前回と同じなら、前回取得したブロックを再利用する。
 */
export const incrementalNotionSource = (
  options: NotionSourceOptions,
  ctx?: SourceContext,
): ContentSource => {
  const cacheFile = join(
    ctx?.cacheDir ?? join(".blume", "cache", options.name),
    "blocks.json",
  );
  let run = newRun({});
  const inner = notionSource({ ...options, client: createClient(() => run) }, ctx);

  return {
    ...inner,
    load: async () => {
      run = newRun(await readCache(cacheFile));
      const result = await inner.load();
      const offline = result.diagnostics.some(
        (diagnostic) => diagnostic.code === "BLUME_SOURCE_OFFLINE",
      );
      if (!offline) {
        await writeCache(cacheFile, run.next);
      }
      return result;
    },
    withContext: (next) => incrementalNotionSource(options, next),
  };
};
