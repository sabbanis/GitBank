# GitBank — POC

A nano bank where **GitHub is the entire backend**.

- Ledger lives in a git repo (`gitbank/`)
- Accounts and balances are JSON files
- Transfers are pull requests
- Merges settle transactions
- The commit history is the audit trail

---

## Repo structure

```
GitBank/
  gitbank/                      ← the ledger repo (push this to GitHub)
    .github/workflows/
      validate-transaction.yml  ← checks balance on PR open
      settle-transaction.yml    ← updates balances on PR merge
    accounts/alice.json
    accounts/bob.json
    balances/alice.json         ← $1000 seed
    balances/bob.json           ← $1000 seed
    transactions/
    transactions/completed/
    README.md
  app/                          ← Next.js web app (deploy to Vercel)
    src/
      app/                      ← Next.js App Router pages
      lib/ledger.ts             ← Octokit helpers (read/write ledger repo)
      components/
    .env.local.example
```

---

## Setup

### 1. Create the ledger repo on GitHub

```bash
cd gitbank/
git init
git add .
git commit -m "init: seed accounts and balances"
# Create a new repo on GitHub called "gitbank" then:
git remote add origin https://github.com/YOUR_USERNAME/gitbank.git
git push -u origin main
```

### 2. Create a GitHub OAuth App

Go to **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**:

- Homepage URL: `http://localhost:3000`
- Callback URL: `http://localhost:3000/api/auth/callback/github`

Copy the **Client ID** and **Client Secret**.

### 3. Create a GitHub PAT (for ledger read/write)

Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained**:

- Repository access: only `gitbank`
- Permissions: `Contents: Read and Write`, `Pull requests: Read and Write`, `Issues: Read and Write`

### 4. Configure the web app

```bash
cd app/
cp .env.local.example .env.local
# Fill in GITHUB_ID, GITHUB_SECRET, NEXTAUTH_SECRET, GITBANK_GITHUB_TOKEN,
# GITBANK_REPO_OWNER, GITBANK_REPO_NAME
npm install
npm run dev
```

### 5. Configure GitHub Actions secrets

In the ledger repo settings → Secrets → Actions, add:

- `GITHUB_TOKEN` is automatically provided — no extra setup needed

---

## End-to-end test flow

1. Sign in as Alice
2. Go to `/send`, transfer $50 to Bob
3. Watch the PR open in the ledger repo
4. Validator Action runs, labels PR `approved`
5. Merge the PR
6. Settlement Action runs, updates balance files
7. Check `balances/alice.json` → $950, `balances/bob.json` → $1050
8. Check `transactions/completed/tx_*.json` → `status: settled`

### Rejection test

Transfer $2000 from Alice (balance $1000) → PR gets labeled `insufficient-funds` and merge is blocked.
