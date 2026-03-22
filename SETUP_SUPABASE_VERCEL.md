# Supabase + Vercel セットアップガイド

このガイドでは、こども食堂アプリを Supabase（PostgreSQL）と Vercel でセットアップする手順を説明します。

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
```sql
-- Create ENUM type for roles
CREATE TYPE "public"."role" AS ENUM('user', 'admin');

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

-- Create users table
CREATE TABLE "users" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
  "openId" varchar(64) NOT NULL,
  "name" text,
  "email" varchar(320),
  "loginMethod" varchar(64),
  "role" "role" DEFAULT 'user' NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
  "lastSignedIn" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "users_openId_unique" UNIQUE("openId")
);

-- Insert initial settings row
INSERT INTO "settings" ("id", "shopName", "location", "ownerName", "stampGoal")
VALUES (1, 'こども食堂', '', '', 10);
```

### 2.3 実行完了を確認
「Run」ボタンをクリックして、エラーなく実行されることを確認します。

---

## ステップ 3: データベース接続文字列を取得

### 3.1 接続文字列を確認
1. Supabase ダッシュボード → **「Settings」** → **「Database」**
2. **「Connection string」** セクションを探す
3. **「URI」** タブを選択
4. 接続文字列をコピー（例: `postgresql://postgres:password@...`）

### 3.2 パスワードを置き換え
コピーした接続文字列内の `[YOUR-PASSWORD]` を、ステップ 1.3 で設定したパスワードに置き換えます。

---

## ステップ 4: ローカル開発環境をセットアップ（オプション）

### 4.1 `.env.local` ファイルを作成
プロジェクトルートに `.env.local` ファイルを作成し、以下を追加：

```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.REGION.supabase.co:5432/postgres
JWT_SECRET=your-random-secret-key-here
ADMIN_PASSWORD=admin123
```

### 4.2 ローカルで起動
```bash
pnpm dev
```

ブラウザで `http://localhost:3000` にアクセスしてテストします。

---

## ステップ 5: Vercel にデプロイ

### 5.1 Vercel にログイン
https://vercel.com にアクセスしてログインします。

### 5.2 プロジェクトをインポート
1. **「Add New...」** → **「Project」**
2. GitHub リポジトリを選択（`kodomo-shokudo-app`）
3. **「Import」** をクリック

### 5.3 環境変数を設定
**「Environment Variables」** セクションで以下を追加：

| 変数名 | 値 | 説明 |
|--------|-----|------|
| `DATABASE_URL` | Supabase の接続文字列 | PostgreSQL 接続文字列 |
| `JWT_SECRET` | ランダムな長い文字列 | セッション署名用秘密鍵 |
| `ADMIN_PASSWORD` | 任意のパスワード | 管理画面ログイン用 |

**例:**
```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.REGION.supabase.co:5432/postgres
JWT_SECRET=your-random-secret-key-here
ADMIN_PASSWORD=your-admin-password
```

### 5.4 デプロイを開始
**「Deploy」** ボタンをクリックしてデプロイを開始します。

### 5.5 デプロイ完了を確認
デプロイが完了すると、Vercel が自動的に本番 URL を生成します。
例: `https://kodomo-shokudo-app.vercel.app`

---

## ステップ 6: デプロイ後の初期設定

### 6.1 管理画面にアクセス
本番 URL の `/admin` にアクセス：
```
https://your-domain.vercel.app/admin
```

### 6.2 管理者パスワードでログイン
ステップ 5.3 で設定した `ADMIN_PASSWORD` を入力します。

### 6.3 店舗情報を設定
- 店名
- 開催場所
- 代表者氏名
- 次回開催日時
- スタンプゴール数
- 店舗画像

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

Supabase Storage の設定が必要です：

1. Supabase ダッシュボード → **「Storage」**
2. **「Create new bucket」** をクリック
3. Bucket name: `shop-images`
4. **「Create bucket」** をクリック
5. **「Policies」** タブで公開アクセスを許可

---

## セキュリティに関する注意

- **本番環境では必ず強力なパスワードを使用してください**
- **JWT_SECRET と ADMIN_PASSWORD は絶対に公開しないでください**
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

**セットアップ完了おめでとうございます！🎉**
