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

`docs/index.md` はバンドルの目次です。ナレッジは `docs/` に `.md` ファイルを追加し、
YAMLフロントマターに `type`、必要に応じて `title`、`description`、`tags` などを記述します。
`index.md` と `log.md` はOKFの予約ファイル名で、概念には使用しません。
Blumeは未知のフロントマターキーを拒否するため、独自の拡張キーを使用する場合は
`blume.config.ts` の `frontmatter.extend` に追加してください。スキーマはStandard Schema対応のライブラリで書けます。
このリポジトリでは[Valibot](https://valibot.dev)を使用しています。Blumeの表示はOKFの検証や信頼度の判定を行いません。

## Notionデータベースの取り込み

環境変数を設定すると、Notionのデータベースを `/notion/` 配下のページとして取り込みます。
未設定の場合は `docs/` のみでビルドします。

| 環境変数 | 必須 | 説明 |
| --- | --- | --- |
| `NOTION_DATABASE_ID` | 取り込む場合 | データベースURLに含まれるID。 |
| `NOTION_TOKEN` | 取り込む場合 | Notionインテグレーションのトークン。データベースをインテグレーションに共有してください。 |
| `NOTION_PUBLISHED_VALUE` | いいえ | 公開扱いにするStatusの値。既定は `Published`。Notion標準のStatusなら `Done` を指定します。 |

ローカルでは `.env.local` に記述します。Notionの内容はビルド時に取得するため、Cloudflare Workers Buildsでは
ビルド変数（Variables and secrets のBuild欄）に設定してください。Workerのシークレットは参照されません。Statusが公開値以外のページは下書き扱いで、本番ビルドから除外されます。
プロパティ名の既定は Description / Slug / Order / Status です。取り込んだ内容はWebサイトにも公開されるため、
公開してよいデータベースのみを指定してください。

### 実データでの動作確認

1. [Notionのインテグレーション](https://www.notion.so/profile/integrations)を作成し、トークンを控えます。
2. 取り込むデータベースのページで「接続」からインテグレーションを追加します。共有していないと、トークンが有効でもデータベースを取得できません。
3. データベースURLのIDを `NOTION_DATABASE_ID` に指定します。`.env.example` を `.env.local` にコピーすると手早く設定できます。
4. データベースに `Status` プロパティ（select または status）を用意し、公開するページだけを `NOTION_PUBLISHED_VALUE` と同じ値にします。
5. `npm run build` を実行し、`dist/` に `/notion/` 配下のページが生成されることを確認します。`npm run dev` でも `/notion/` 配下の表示を確認できます。
6. Statusが公開値以外のページが生成されないことを確認します。
7. Cloudflare Workers Buildsのビルド変数に `NOTION_TOKEN`、`NOTION_DATABASE_ID`（必要なら `NOTION_PUBLISHED_VALUE`）を設定して再デプロイし、本番でも同じ結果になることを確認します。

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
