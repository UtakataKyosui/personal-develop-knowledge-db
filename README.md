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
`blume.config.ts` の `frontmatter.extend` に追加してください。Blumeの表示はOKFの検証や信頼度の判定を行いません。

## Cloudflare Workersへのデプロイ

CloudflareアカウントとWorkersが必要です。初回は `npx wrangler login` で認証し、
必要なら `wrangler.jsonc` のWorker名を変更します。公開URLを `SITE_URL` に指定してビルドし、
同じディレクトリからデプロイします。

```sh
SITE_URL=https://your-site.example.com npm run build
npx wrangler deploy
```

`SITE_URL` は実際の `workers.dev` URLまたはカスタムドメインに置き換えてください。
正規URLやサイトマップに使用されます。Cloudflare Workers BuildsでGit連携する場合は
`SITE_URL` 環境変数を設定し、ビルドコマンドを `npm run build`、デプロイコマンドを
`npx wrangler deploy` に設定します。`.wrangler/` と `dist/` は生成物のためコミットしません。
