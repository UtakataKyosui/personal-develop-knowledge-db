# personal-develop-knowledge-db

個人開発のためのナレッジ管理リポジトリです。仕事用の
[UtakataOpenKnowledge](https://github.com/UtakataKyosui/UtakataOpenKnowledge)とは別に管理します。
`docs/` が [OKF v0.3](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md) のバンドルです。
BlumeでWebサイトを生成し、Cloudflare Workersへデプロイできます。

> **公開範囲に注意:** GitHubリポジトリの公開設定とWebサイトの公開設定は別です。
> WorkersのURLはデフォルトで誰でも閲覧でき、サイトや検索インデックスに `docs/` の内容が含まれます。
> 機密情報や認証情報は保存しないでください。非公開にしたい場合は、公開前にCloudflare Accessなどでアクセス制御を設定してください。

## ローカル開発

Node.js 22.19以上とnpmが必要です。

```sh
npm ci
npm run dev
```

トップページ（`/`）は `pages/index.astro` のランディングページです。`docs/index.md` はOKFバンドルの目次として残し、サイトのトップには表示されません。

`docs/index.md` はバンドルの目次です。ナレッジは `docs/` に `.md` ファイルを追加し、
YAMLフロントマターに `type`、必要に応じて `title`、`description`、`tags` などを記述します。
`index.md` と `log.md` はOKFの予約ファイル名で、概念には使用しません。
Blumeは未知のフロントマターキーを拒否するため、独自の拡張キーを使用する場合は
`blume.config.ts` の `frontmatter.extend` に追加してください。スキーマはStandard Schema対応のライブラリで書けます。
このリポジトリでは[Valibot](https://valibot.dev)を使用しています。Blumeの表示はOKFの検証や信頼度の判定を行いません。

## Notionデータベースの取り込み

環境変数を設定すると、Notionのデータベースを `/notion/` 配下のページとして取り込みます。
データベースを追加するには `NOTION_DATABASE_ID_2`、`NOTION_DATABASE_ID_3` のように連番の環境変数を設定します。`NOTION_DATABASE_ID` は `/notion/`、`_2` は `/notion-2/`、`_3` は `/notion-3/` に取り込みます。
未設定の場合は `docs/` のみでビルドします。

| 環境変数 | 必須 | 説明 |
| --- | --- | --- |
| `NOTION_DATABASE_ID` | 取り込む場合 | データベースURLに含まれるID。 |
| `NOTION_DATABASE_ID_2`, `_3`, … | いいえ | 追加で取り込むデータベースのID。 |
| `NOTION_TOKEN` | 取り込む場合 | Notionインテグレーションのトークン。すべてのデータベースをインテグレーションに共有してください。 |
| `NOTION_PUBLISHED_VALUE` | いいえ | 公開扱いにするStatusの値。既定は `Published`。Notion標準のStatusなら `Done` を指定します。空文字は未設定として扱います。 |
| `NOTION_PUBLISHED_VALUE_2`, `_3`, … | いいえ | 追加データベースごとの公開値。未設定なら `NOTION_PUBLISHED_VALUE` を使います。 |

ローカルでは `.env.local` に記述します。Notionの内容はビルド時に取得するため、Cloudflare Workers Buildsでは
ビルド変数（Variables and secrets のBuild欄）に設定してください。Workerのシークレットは参照されません。Statusが公開値以外のページは下書き扱いで、本番ビルドから除外されます。
プロパティ名の既定は Description / Slug / Order / Status です。取り込んだ内容はWebサイトにも公開されるため、
公開してよいデータベースのみを指定してください。

### 取り込み先の対応

| 環境変数 | データベース | 取り込み先 |
| --- | --- | --- |
| `NOTION_DATABASE_ID` | Personal Tech Knowledge | `/notion/` |
| `NOTION_DATABASE_ID_2` | GitHub Star Repository | `/notion-2/` |

GitHub Star Repository には `Status` プロパティがないため、全ページが公開扱いになります。

### データベースの構成

取り込み元のデータベース「Personal Tech Knowledge」は、次のプロパティを持ちます。

| プロパティ | 型 | 説明 |
| --- | --- | --- |
| 名前 | タイトル | ページ名。組み合わせで実現することを書きます（例: 「CIのLintを1本のワークフローにまとめる」）。URLのスラッグにもなります。 |
| Status | セレクト | `Published` または `Draft`。`Draft` のページは本番ビルドから除外されます。値が空のページは公開扱いです。 |

1ページには、組み合わせて使うリポジトリ群を1つ書きます。本文は「組み合わせ」と「最適化されること」の2見出しだけにし、
リポジトリ単体の説明は書きません。ビルドはページ一覧を毎回取得し、更新されたページだけ本文ブロックを取得します（下記「差分取得」）。
以前のリポジトリ1件ごとのページは、データベース外のページ「Personal Tech Knowledge アーカイブ（リポジトリ別ページ）」に移動してあり、ビルドでは取得されません。

## Claude Codeプラグイン（knowledge-recorder）

このリポジトリは Claude Code のプラグインマーケットプレイスでもあります（`.claude-plugin/marketplace.json`）。
`knowledge-recorder` は、開発中に将来も役立つ知見が出てきたとき、サブエージェントが要約して
「Personal Tech Knowledge」データベースに1ページ記録するプラグインです。

```sh
claude plugin marketplace add UtakataKyosui/personal-develop-knowledge-db
claude plugin install knowledge-recorder@personal-develop-knowledge-db
```

Claude Code のセッション内では、次の1行でも導入できます。

```
/plugin install knowledge-recorder --marketplace UtakataKyosui/personal-develop-knowledge-db
```

Notion MCPサーバーを接続しておく必要があります。claude.ai のNotionコネクタを使うか、公式のNotion MCPサーバーを追加してください。接続した名前に合わせて `notionToolPrefix` を設定します。

動作は次のとおりです。

- 会話に再利用できる知見（ツールの組み合わせ、設定や回避策、ドキュメントと食い違う挙動）が出ると、メインのモデルが `knowledge-recorder:recorder` をバックグラウンドで起動します。`/record-knowledge [メモ]` で手動でも依頼できます。
- 記録エージェントはNotionのMCPツール3つだけを使います。データベースで類似ページを検索し、重複していれば作成しません。無ければ「組み合わせ」「最適化されること」の2見出しで1ページを作成します。
- ページは `Draft` で作成します。公開するにはNotion上で `Published` に変えてください。`status` を `Published` にすると、記録と同時にサイトへ公開されます。
- サブエージェントへ渡す要約は `$.session.redact` で認証情報をマスクします。エージェントのプロンプトでも、認証情報・非公開のプロジェクト名・個人情報を記録しないよう指示しています。

| 設定 | 既定 | 説明 |
| --- | --- | --- |
| `databaseTitle` | `Personal Tech Knowledge` | 記録先データベースの名前。検索に使います。 |
| `dataSourceUrl` | 空 | 記録先のデータソースURL（`collection://...`）。指定すると検索を省きます。 |
| `status` | `Draft` | 記録時のStatus。 |
| `notionToolPrefix` | `mcp__claude_ai_Notion__` | NotionのMCPツール名の接頭辞。 |
| `model` | `sonnet` | 記録エージェントのモデル。 |

設定はインストール時、または `/plugin` の設定画面で変更します。

## MCPサーバー

ビルドしたサイトは `/mcp` でMCP（Streamable HTTP）サーバーとしても動作し、
`search_docs`、`get_page`、`list_pages`、`get_navigation` と、各ページのリソースを読み取り専用で提供します。
Server出力が必要なため、`cf deploy` でWorkerとしてデプロイしてください。静的ホスティングでは動作しません。

```sh
claude mcp add --transport http personal-knowledge https://your-site.example.com/mcp
```

エンドポイントはサイトと同じく認証なしで公開されます。制限する場合はCloudflare Accessなどを設定してください。

## Cloudflare Workersへのデプロイ

デプロイは [Cloudflare CLI（cf）](https://developers.cloudflare.com/cf/)で行い、`wrangler.jsonc` は使用しません。
Worker名・assets・バインディングは `cloudflare.config.ts`、ビルドコマンドとassetsのディレクトリは
`wrangler.config.ts` に定義しています。`cf deploy` が内部で `blume build` を実行するため、別途ビルドする必要はありません。

CloudflareアカウントとWorkersが必要です。初回は `npx cf auth login` で認証し、必要なら
`cloudflare.config.ts` のWorker名を変更します。公開URLを `SITE_URL` に指定してデプロイします。

```sh
npx cf deploy --dry-run  # 認証なしでビルドと検証のみ
SITE_URL=https://your-site.example.com npm run deploy
```

`SITE_URL` は実際の `workers.dev` URLまたはカスタムドメインに置き換えてください。
正規URLやサイトマップに使用されます。Cloudflare Workers BuildsでGit連携する場合は
`SITE_URL` 環境変数を設定し、デプロイコマンドを `npx cf deploy` に設定します。
`.cloudflare/` と `dist/` は生成物のためコミットしません。

GitHub Actions（`.github/workflows/deploy.yml`）では、`cf build` が `wrangler.config.ts` の `build.command` で `blume build` を実行します。
そのため事前に `npm run build` は実行せず、`cf build` が要求する `dist/client` を作るだけにしています。事前ビルドを足すとNotionの取得が2回になります。
`.blume/cache`（Notionのスナップショット）と `.blume/public/blume-assets`（取得済み画像）は `actions/cache` で引き継ぎます。
画像は再ダウンロードされず、Notion APIが失敗した場合はスナップショットでビルドを続けます。
Cloudflare Workers BuildsのGit連携とこのワークフローを併用すると、pushごとにNotionを2回取得します。どちらか一方を使ってください。

### 差分取得

`lib/notion-incremental.ts` が、Blumeの `notionSource` に渡すNotionクライアントを包みます。
ページ一覧の `last_edited_time` が前回取得時と同じページは、本文ブロックを `.blume/cache/<ソース名>/blocks.json` から再利用し、Notion APIを呼びません。
更新のないビルドでは、API呼び出しがページ一覧の取得だけになります。

- ページのプロパティ（タイトル・Status等）は毎回一覧から読むため、変更は常に反映されます。削除・非公開にしたページも一覧から外れて消えます。
- 同期ブロックなど、ページの更新時刻が変わらない編集を拾うため、ブロックのキャッシュは7日を過ぎると取り直します。
- キャッシュが無い・壊れている場合は全件取得にフォールバックします。Notion APIが失敗してスナップショットで続行したビルドでは、ブロックのキャッシュを更新しません。
