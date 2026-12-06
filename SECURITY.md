# セキュリティ / 依存関係のメンテナンス方針

このリポジトリは 2019 年に作成した Angular 8 のサンプルアプリです。
2026 年時点の Dependabot アラート（200 件超）を整理するため、2026-12 に
`package-lock.json` を再生成し、`package.json` の `overrides` で推移的依存の
脆弱なバージョンを修正版へ固定しました。このファイルはその判断の記録です。

## 実施したこと

- `package-lock.json` を lockfileVersion 3 で再生成（`npm install --package-lock-only`）
- `npm audit fix`（semver 内の更新。`@angular/cli` 8.3.29 / `@angular-devkit/build-angular` 0.803.29 など）
- `package.json` の `overrides` で、上位パッケージの API を壊さない範囲の修正版に固定
  - 例: `node-forge@1.4.4`, `qs@6.17.1`, `terser@4.8.2`, `lodash@4.18.1`, `js-yaml@3.15.2`,
    `express@4.22.3`, `follow-redirects@1.16.3`, `body-parser@1.20.9`, `serialize-javascript@7.1.5`
  - `overrides` は「葉に近いパッケージ」だけを対象にし、Angular 8 / webpack 4 の
    メジャー API を跨ぐ更新（`postcss` / `webpack-dev-server` / `tar` など）は行っていません。
- `.npmrc` に `legacy-peer-deps=true` を追加（npm 7+ の厳格な peer 解決では
  2019 年当時の peer 範囲が矛盾するため。`npm install` を再現可能にする目的）

## あえて更新していないもの（Dependabot で dismiss したもの）

| 対象 | 理由 |
| --- | --- |
| `@angular/*` 8.2.14（core / common / compiler / router など） | 修正版は Angular 10〜22 系のみ。Angular 8 のままでは適用不可で、アップグレードはアプリ全体の書き換えになる。このリポジトリは公開デモ用のサンプルで、本番配備していない。 |
| `tar` 4.4.19 | 修正には tar >= 8 が必要だが、Angular CLI 8 が使う `pacote@9` は tar 4 系の API 前提で、tar 8 にすると `ng add` / `ng update` が壊れる（`extract needs input or file` で再現）。tar 4.4.19 で修正可能なもの（GHSA-qq89-hq3f-393p など）は更新済み。 |
| `postcss` 7.0.17 | 修正版は postcss 8 系のみ。Angular 8 の `postcss-loader` / `autoprefixer` 9 系が postcss 7 前提のため、上げるとビルドが壊れる。 |
| `webpack-dev-server` 3.9.0 / `webpack-dev-middleware` 3.7.2 / `http-proxy-middleware` 0.19.1 | 修正版は wds 5 系。`@angular-devkit/build-angular@0.803` は wds 3 の設定 API 前提で、上げると `ng serve` が動かない。 |
| `request` 2.88.0 | 修正版が存在しない（メンテ終了）。`less` / `protractor` / `webdriver-manager` の推移的依存で、アプリの実行時コードパスには入らない。 |
| `uuid` 3.4.0 | 修正版は 11.x のみだが、`request` / `sockjs` / `webpack-log` が `require('uuid/v4')`（v11 で削除された deep import）を使っており、上げると `ng serve` / ビルドが壊れる。 |
| `glob` 7.2.3 | 開発時のみ（karma coverage の依存）。修正版は glob 14 のみで、Node 20+ / ESM 前提のため karma 4 世代のプラグインから読めない。 |
| `elliptic` 6.6.1 | 修正版が公開されていない（全バージョンが対象のアドバイザリ）。webpack 4 のブラウザ向け crypto ポリフィル経由でのみ到達し、アプリの実行時コードでは使わない。 |
| `ip` 1.1.9 | 修正版が公開されていない。`webpack-dev-server` 3 系（ローカル開発サーバー）でのみ使用。 |

`sprintf-js` のアドバイザリ（GHSA-hp3w-g68c-fv3c）は withdrawn のため、GitHub 側で
自動的にクローズされました（手動 dismiss はしていません）。

## 結果（2026-12 時点）

- Dependabot open アラート: 213 件 → 0 件
  - lockfile 更新で解消（GitHub 側で fixed / auto_dismissed）: 154 件
  - 上表の理由で dismiss: 59 件
- `npm audit`: 160 件（critical 24 / high 71 / moderate 55 / low 10）
  → 75 件（critical 1 / high 25 / moderate 43 / low 6）。残りはすべて Angular 8
  ツールチェーン（webpack 4 / postcss 7 / Angular CLI 8 の npm 内部依存）由来です。

## ビルド確認

Angular 8 の CLI は Node 16 までを想定しています。Node 24 で動かす場合は
webpack 4 の md4 ハッシュと `source-map@0.7.3` の fetch 検出のため、次の
ワークアラウンドが必要です（依存更新とは無関係の既存の問題）。

```
NODE_OPTIONS="--openssl-legacy-provider --require ./no-fetch.cjs" npm run build
```

`no-fetch.cjs` は `globalThis.fetch = undefined;` の 1 行です。
上記の環境で `npm run build` が成功することを確認済みです。
