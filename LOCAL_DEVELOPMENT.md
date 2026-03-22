# ローカル開発ガイド

このガイドでは、ローカル環境でこども食堂アプリを開発・実行する手順を説明します。

---

## 前提条件

- Node.js 18.x 以上
- pnpm 10.x 以上
- PostgreSQL 14.x 以上（ローカル DB の場合）
  または Supabase アカウント（クラウド DB の場合）

---

## セットアップ手順

### ステップ 1: リポジトリをクローン

```bash
git clone https://github.com/your-username/kodomo-shokudo-app.git
cd kodomo-shokudo-app
```

### ステップ 2: 依存関係をインストール

```bash
pnpm install
```

### ステップ 3: 環境変数を設定

#### オプション A: Supabase を使用（推奨）

1. **Supabase プロジェクトを作成**
   - https://app.supabase.com にアクセス
   - 新規プロジェクトを作成
   - 接続文字列（URI）をコピー

2. **`.env.local` ファイルを作成**

   ```bash
   cp .env.example .env.local
   ```

3. **`.env.local` を編集**

   ```
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.REGION.supabase.co:5432/postgres
   JWT_SECRET=your-random-secret-key-here
   ADMIN_PASSWORD=admin123
   ```

   - `YOUR_PASSWORD`: Supabase プロジェクト作成時に設定したパスワード
   - `REGION`: プロジェクトのリージョン（例: `ap-northeast-1`）
   - `JWT_SECRET`: `openssl rand -base64 32` で生成

#### オプション B: ローカル PostgreSQL を使用

1. **PostgreSQL をインストール**

   ```bash
   # macOS (Homebrew)
   brew install postgresql

   # Ubuntu/Debian
   sudo apt-get install postgresql postgresql-contrib

   # Windows
   # https://www.postgresql.org/download/windows/ からインストーラーをダウンロード
   ```

2. **PostgreSQL サーバーを起動**

   ```bash
   # macOS
   brew services start postgresql

   # Ubuntu/Debian
   sudo service postgresql start

   # Windows (PowerShell)
   # PostgreSQL サービスを開始
   ```

3. **データベースを作成**

   ```bash
   psql -U postgres -c "CREATE DATABASE kodomo_shokudo;"
   ```

4. **`.env.local` ファイルを作成**

   ```bash
   cp .env.example .env.local
   ```

5. **`.env.local` を編集**

   ```
   DATABASE_URL=postgresql://postgres:password@localhost:5432/kodomo_shokudo
   JWT_SECRET=your-random-secret-key-here
   ADMIN_PASSWORD=admin123
   ```

### ステップ 4: データベーススキーマをセットアップ

```bash
pnpm drizzle-kit migrate
```

このコマンドで、`drizzle/0000_dazzling_shockwave.sql` のマイグレーション SQL が実行されます。

### ステップ 5: 開発サーバーを起動

```bash
pnpm dev
```

ブラウザで以下の URL にアクセス：
- **ユーザー側**: http://localhost:3000
- **管理画面**: http://localhost:3000/admin
- **スタンプ受取**: http://localhost:3000/stamp

---

## 開発中のよくあるコマンド

### テストを実行

```bash
pnpm test
```

### TypeScript をチェック

```bash
pnpm check
```

### コードをフォーマット

```bash
pnpm format
```

### ビルド

```bash
pnpm build
```

### 本番環境で起動（ビルド後）

```bash
pnpm start
```

---

## データベーススキーマの変更

スキーマを変更した場合の手順：

1. **`drizzle/schema.ts` を編集**

2. **マイグレーション SQL を生成**

   ```bash
   pnpm drizzle-kit generate
   ```

3. **生成された SQL ファイルを確認**

   ```bash
   # 例: drizzle/0001_*.sql
   cat drizzle/0001_*.sql
   ```

4. **マイグレーションを実行**

   ```bash
   pnpm drizzle-kit migrate
   ```

---

## ローカル DB のリセット

開発中にデータベースをリセットしたい場合：

### Supabase の場合

1. Supabase ダッシュボード → Settings → Danger Zone
2. **「Reset database」** をクリック

### ローカル PostgreSQL の場合

```bash
# データベースを削除
psql -U postgres -c "DROP DATABASE kodomo_shokudo;"

# データベースを再作成
psql -U postgres -c "CREATE DATABASE kodomo_shokudo;"

# マイグレーションを実行
pnpm drizzle-kit migrate
```

---

## トラブルシューティング

### `Cannot find module 'postgres'` エラー

```bash
pnpm install
```

### データベース接続エラー

1. **接続文字列が正しいか確認**
   - `.env.local` の `DATABASE_URL` を確認

2. **PostgreSQL が起動しているか確認**

   ```bash
   # Supabase の場合は不要
   # ローカル PostgreSQL の場合
   pg_isready -h localhost -p 5432
   ```

3. **パスワードが正しいか確認**
   - ローカル PostgreSQL: デフォルトは `postgres`
   - Supabase: プロジェクト作成時に設定したパスワード

### ポート 3000 が既に使用されている場合

```bash
# 別のポートで起動
PORT=3001 pnpm dev
```

---

## Git ワークフロー

### 新機能を開発

```bash
# 新しいブランチを作成
git checkout -b feature/your-feature-name

# 変更をコミット
git add .
git commit -m "feat: add your feature description"

# リモートにプッシュ
git push origin feature/your-feature-name

# GitHub で Pull Request を作成
```

### 本番環境にデプロイ

```bash
# main ブランチにマージ
git checkout main
git merge feature/your-feature-name

# リモートにプッシュ（Vercel が自動デプロイ）
git push origin main
```

---

## 環境変数リファレンス

| 変数名 | 必須 | 説明 |
|--------|------|------|
| `DATABASE_URL` | ✅ | PostgreSQL 接続文字列 |
| `JWT_SECRET` | ✅ | セッション署名用秘密鍵 |
| `ADMIN_PASSWORD` | ✅ | 管理画面ログイン用パスワード |
| `VITE_APP_ID` | ❌ | Manus OAuth App ID（本番のみ） |
| `OAUTH_SERVER_URL` | ❌ | OAuth サーバー URL（本番のみ） |
| `VITE_OAUTH_PORTAL_URL` | ❌ | OAuth ポータル URL（本番のみ） |

---

## ファイル構成

```
kodomo-shokudo-app/
├── client/                 # フロントエンド（React + Vite）
│   ├── src/
│   │   ├── pages/         # ページコンポーネント
│   │   ├── components/    # UI コンポーネント
│   │   ├── hooks/         # カスタムフック
│   │   └── lib/           # ユーティリティ
│   └── index.html
├── server/                 # バックエンド（Express + tRPC）
│   ├── routers.ts         # tRPC ルーター
│   ├── db.ts              # DB ヘルパー
│   └── _core/             # フレームワーク内部
├── drizzle/               # DB スキーマ & マイグレーション
│   ├── schema.ts          # Drizzle ORM スキーマ
│   └── *.sql              # マイグレーション SQL
├── package.json
├── tsconfig.json
├── drizzle.config.ts
└── README.md
```

---

## 次のステップ

- **本番デプロイ**: `SETUP_SUPABASE_VERCEL.md` を参照
- **API ドキュメント**: tRPC ルーターは `server/routers.ts` を参照
- **UI コンポーネント**: shadcn/ui を使用（`client/src/components/ui/`）

---

**Happy coding! 🚀**
