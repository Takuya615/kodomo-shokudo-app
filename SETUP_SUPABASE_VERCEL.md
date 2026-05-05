# Supabase + Vercel セットアップガイド

このガイドでは、こども食堂アプリを Supabase（PostgreSQL + Storage）と Vercel でセットアップする手順を説明します。

---

## 前提条件

- GitHub アカウント（既に接続済み）
- Supabase アカウント（https://supabase.com）
- Vercel アカウント（https://vercel.com）

---

## ステップ 1: Supabase プロジェクト作成

### 1.1 Supabase にログイン
https://app.supabase.com にアクセスしてログインします。

### 1.2 新規プロジェクト作成
1. **「New Project」** をクリック
2. **Organization** を選択（初回は自動作成）
3. **Project name** に `kodomo-shokudo` と入力
4. **Database Password** を安全なパスワードに設定（後で使用）
5. **Region** を選択（東京推奨: `ap-northeast-1`）
6. **「Create new project」** をクリック

### 1.3 プロジェクト作成完了を待つ
プロジェクト作成には 1-2 分かかります。完了後、ダッシュボードが表示されます。

---

## ステップ 2: データベーススキーマをセットアップ

### 2.1 SQL エディタを開く
Supabase ダッシュボード → **「SQL Editor」** → **「New Query」**

### 2.2 以下の SQL を実行
（エンドユーザー用の `users` テーブルは作成しません。Drizzle のマイグレーションのみ利用する場合は `pnpm db:push` でも同様の状態にできます。）

```sql
-- Create foods table
CREATE TABLE "foods" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "foods_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
  "name" varchar(255) NOT NULL,
  "quantity" integer DEFAULT 0 NOT NULL,
  "price" integer DEFAULT 0 NOT NULL,
  "imageUrl" text,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);

-- Create settings table
CREATE TABLE "settings" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "settings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
  "shopName" varchar(255) DEFAULT 'こども食堂' NOT NULL,
  "location" varchar(500) DEFAULT '' NOT NULL,
  "ownerName" varchar(255) DEFAULT '' NOT NULL,
  "shopImageUrl" text,
  "eventDate" timestamp with time zone,
  "nextEventDate" timestamp with time zone,
  "stampGoal" integer DEFAULT 10 NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);

-- Insert initial settings row
INSERT INTO "settings" ("id", "shopName", "location", "ownerName", "stampGoal")
VALUES (1, 'こども食堂', '', '', 10);
```

既存のデータベースに旧 `users` テーブルと `role` 型がある場合は、リポジトリの [drizzle/0001_remove_users.sql](drizzle/0001_remove_users.sql) を実行するか、同等の `DROP TABLE "users"; DROP TYPE "public"."role";` を適用してください。

### 2.3 実行完了を確認
「Run」ボタンをクリックして、エラーなく実行されることを確認します。

---

## ステップ 3: Supabase Storage（画像）

アプリは店舗・メニュー画像を **Supabase Storage** に保存し、公開 URL を Postgres の `shopImageUrl` / `imageUrl` に保存します。

1. Supabase ダッシュボード → **「Storage」** → **「New bucket」**
2. **Bucket name**: `media`（アプリのデフォルト。変更する場合は環境変数 `SUPABASE_STORAGE_BUCKET` を合わせる）
3. **Public bucket** を有効にする（または公開読み取りポリシーを Storage Policies で付与）
4. **Policies**: 匿名の **SELECT**（読み取り）を許可し、**INSERT/UPDATE/DELETE** はサービスロール経由のみ（サーバーが `SUPABASE_SERVICE_ROLE_KEY` でアップロード）

---

## ステップ 4: データベース接続文字列を取得

### 4.1 接続文字列を確認
1. Supabase ダッシュボード → **「Settings」** → **「Database」**
2. **「Connection string」** セクションを探す
3. **「URI」** タブを選択
4. 接続文字列をコピー（例: `postgresql://postgres:password@...`）

### 4.2 パスワードを置き換え
コピーした接続文字列内の `[YOUR-PASSWORD]` を、ステップ 1.2 で設定したパスワードに置き換えます。

### 4.3 API 用キー
1. **「Settings」** → **「API」**
2. **Project URL** を `SUPABASE_URL` に使用
3. **service_role** キー（秘密）を `SUPABASE_SERVICE_ROLE_KEY` に使用（クライアントや Git に含めない）

---

## ステップ 5: ローカル開発環境をセットアップ（オプション）

### 5.1 `.env.local` ファイルを作成
プロジェクトルートに `.env.local` ファイルを作成し、以下を追加：

```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.REGION.supabase.co:5432/postgres
ADMIN_PASSWORD=admin123
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret
SUPABASE_STORAGE_BUCKET=media
```

### 5.2 ローカルで起動
```bash
pnpm dev
```

ブラウザで `http://localhost:3000` にアクセスしてテストします。

---

## ステップ 6: Vercel にデプロイ

本リポジトリは **Vite クライアント + Express（tRPC）** をビルドし、本番では [api/index.ts](api/index.ts) が Express アプリをエクスポートします。[vercel.json](vercel.json) の **rewrites** で全リクエストを `/api` のサーバーレス関数に渡し、同一プロセスで静的ファイル（`dist/public`）と `/api/trpc` を配信します。

### 6.1 Vercel にログイン
https://vercel.com にアクセスしてログインします。

### 6.2 プロジェクトをインポート
1. **「Add New...」** → **「Project」**
2. GitHub リポジトリを選択（`kodomo-shokudo-app`）
3. **「Import」** をクリック

### 6.3 環境変数を設定
**「Environment Variables」** セクションで以下を追加：

| 変数名 | 値 | 説明 |
|--------|-----|------|
| `DATABASE_URL` | Supabase の接続文字列 | PostgreSQL 接続文字列 |
| `ADMIN_PASSWORD` | 任意の強いパスワード | 管理画面の共有シークレット（`x-admin-token`） |
| `SUPABASE_URL` | Project URL | Supabase ダッシュボード → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role キー | サーバー専用。絶対に公開しない |
| `SUPABASE_STORAGE_BUCKET` | 省略時 `media` | Storage のバケット名 |

### 6.4 ビルドとタイムアウト
- **Build Command**: `pnpm build`（`vite build` で `dist/public`、`esbuild` で `dist/index.js` を生成）
- サーバーレス関数の **実行時間上限**（画像アップロードなど）に注意してください。大きなペイロードは `api` の `maxDuration` をプランに応じて調整するか、クライアントからの直接アップロード（署名付き URL）へ拡張できます。

### 6.5 デプロイを開始
**「Deploy」** ボタンをクリックしてデプロイを開始します。

### 6.6 デプロイ完了を確認
デプロイが完了すると、Vercel が自動的に本番 URL を生成します。
例: `https://kodomo-shokudo-app.vercel.app`

---

## ステップ 7: デプロイ後の初期設定

### 7.1 管理画面にアクセス
本番 URL の `/admin` にアクセス：
```
https://your-domain.vercel.app/admin
```

### 7.2 管理者パスワードでログイン
ステップ 6.3 で設定した `ADMIN_PASSWORD` を入力します。

### 7.3 店舗情報を設定
- 店名
- 開催場所
- 代表者氏名
- 次回開催日時
- スタンプゴール数
- 店舗画像（Supabase Storage に保存されます）

---

## トラブルシューティング

### データベース接続エラーが出る場合

1. **接続文字列が正しいか確認**
   - Supabase ダッシュボード → Settings → Database で再度確認

2. **パスワードに特殊文字が含まれていないか確認**
   - URL エンコードが必要な場合がある（例: `@` → `%40`）

3. **Vercel の環境変数が正しく設定されているか確認**
   - Vercel ダッシュボード → Settings → Environment Variables で確認

### ファイルアップロードが失敗する場合

1. バケット名が `SUPABASE_STORAGE_BUCKET`（未設定時は `media`）と一致しているか
2. `SUPABASE_URL` と `SUPABASE_SERVICE_ROLE_KEY` が Vercel に設定されているか
3. Storage の RLS / ポリシーでサービスロール経由のアップロードが拒否されていないか

---

## セキュリティに関する注意

- **本番環境では必ず強力な `ADMIN_PASSWORD` を使用してください**
- **`SUPABASE_SERVICE_ROLE_KEY` と `ADMIN_PASSWORD` は絶対に公開しないでください**
- **Supabase の Database Password は安全に保管してください**
- **環境変数は Vercel ダッシュボードでのみ設定し、コミットしないでください**

---

## 次のステップ

- **カスタムドメイン設定**: Vercel ダッシュボード → Settings → Domains
- **SSL 証明書**: Vercel が自動的に設定します
- **ログ確認**: Vercel ダッシュボード → Deployments → Logs
- **データベース監視**: Supabase ダッシュボード → Database → Logs

---

## サポート

問題が発生した場合：

1. **Supabase ドキュメント**: https://supabase.com/docs
2. **Vercel ドキュメント**: https://vercel.com/docs
3. **Drizzle ORM ドキュメント**: https://orm.drizzle.team

---

**セットアップ完了おめでとうございます。**
