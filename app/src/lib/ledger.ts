import { getLedgerOctokit, REPO_OWNER, REPO_NAME } from "./octokit";

export interface Balance {
  owner: string;
  balance: number;
  currency: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  name: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  from: string;
  to: string;
  amount: number;
  currency: string;
  note: string;
  status: "pending" | "settled" | "rejected";
  createdAt: string;
  settledAt?: string;
  prNumber?: number;
  prUrl?: string;
}

async function getFileContent(path: string, ref = "main"): Promise<string> {
  const octokit = getLedgerOctokit();
  const { data } = await octokit.repos.getContent({
    owner: REPO_OWNER,
    repo: REPO_NAME,
    path,
    ref,
  });
  if (Array.isArray(data) || data.type !== "file") {
    throw new Error(`${path} is not a file`);
  }
  return Buffer.from(data.content, "base64").toString("utf-8");
}

export async function getBalance(username: string): Promise<Balance> {
  const raw = await getFileContent(`balances/${username}.json`);
  return JSON.parse(raw);
}

export async function getAccount(username: string): Promise<Account> {
  const raw = await getFileContent(`accounts/${username}.json`);
  return JSON.parse(raw);
}

export async function listOpenTransactions(): Promise<
  { tx: Transaction; pr: { number: number; url: string; labels: string[] } }[]
> {
  const octokit = getLedgerOctokit();
  const { data: prs } = await octokit.pulls.list({
    owner: REPO_OWNER,
    repo: REPO_NAME,
    state: "open",
    per_page: 50,
  });

  const results = [];
  for (const pr of prs) {
    if (!pr.head.ref.startsWith("tx/")) continue;
    try {
      const txPath = `transactions/${pr.head.ref.replace("tx/", "")}.json`;
      const raw = await getFileContent(txPath, pr.head.sha);
      const tx: Transaction = JSON.parse(raw);
      results.push({
        tx,
        pr: {
          number: pr.number,
          url: pr.html_url,
          labels: pr.labels.map((l) => l.name ?? ""),
        },
      });
    } catch {
      // skip PRs that don't match the expected shape
    }
  }
  return results;
}

export async function listSettledTransactions(): Promise<Transaction[]> {
  const octokit = getLedgerOctokit();
  let items: { name: string }[] = [];
  try {
    const { data } = await octokit.repos.getContent({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      path: "transactions/completed",
    });
    if (Array.isArray(data)) {
      items = data.filter((f) => f.name.endsWith(".json")) as { name: string }[];
    }
  } catch {
    return [];
  }

  const txs: Transaction[] = [];
  for (const item of items) {
    try {
      const raw = await getFileContent(`transactions/completed/${item.name}`);
      txs.push(JSON.parse(raw));
    } catch {}
  }
  return txs.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createTransfer(params: {
  from: string;
  to: string;
  amount: number;
  note: string;
}): Promise<{ txId: string; prNumber: number; prUrl: string }> {
  const octokit = getLedgerOctokit();
  const txId = `tx_${Date.now()}`;
  const branch = `tx/${txId}`;
  const now = new Date().toISOString();

  const tx: Transaction = {
    id: txId,
    from: params.from,
    to: params.to,
    amount: params.amount,
    currency: "USD",
    note: params.note,
    status: "pending",
    createdAt: now,
  };

  // Get main branch SHA
  const { data: ref } = await octokit.git.getRef({
    owner: REPO_OWNER,
    repo: REPO_NAME,
    ref: "heads/main",
  });
  const mainSha = ref.object.sha;

  // Create branch
  await octokit.git.createRef({
    owner: REPO_OWNER,
    repo: REPO_NAME,
    ref: `refs/heads/${branch}`,
    sha: mainSha,
  });

  // Commit transaction file
  await octokit.repos.createOrUpdateFileContents({
    owner: REPO_OWNER,
    repo: REPO_NAME,
    path: `transactions/${txId}.json`,
    message: `tx: create ${txId} — ${params.from} → ${params.to} $${params.amount}`,
    content: Buffer.from(JSON.stringify(tx, null, 2)).toString("base64"),
    branch,
  });

  // Open PR
  const { data: pr } = await octokit.pulls.create({
    owner: REPO_OWNER,
    repo: REPO_NAME,
    title: `Transfer: ${params.from} → ${params.to} $${params.amount}`,
    head: branch,
    base: "main",
    body: [
      `## Transfer Request`,
      ``,
      `| Field | Value |`,
      `|-------|-------|`,
      `| From | **${params.from}** |`,
      `| To | **${params.to}** |`,
      `| Amount | **$${params.amount} USD** |`,
      `| Note | ${params.note || "—"} |`,
      `| Transaction ID | \`${txId}\` |`,
      ``,
      `The validator bot will check balances and label this PR automatically.`,
    ].join("\n"),
  });

  return { txId, prNumber: pr.number, prUrl: pr.html_url };
}
