import { getLedgerOctokit, REPO_OWNER, REPO_NAME } from "@/lib/octokit";
import type { Transaction } from "@/lib/ledger";
import Link from "next/link";

async function getTransaction(id: string): Promise<{
  tx: Transaction;
  pr?: { number: number; url: string; labels: string[]; state: string };
} | null> {
  const octokit = getLedgerOctokit();

  // Try completed first
  try {
    const { data } = await octokit.repos.getContent({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      path: `transactions/completed/${id}.json`,
    });
    if (!Array.isArray(data) && data.type === "file") {
      const tx = JSON.parse(
        Buffer.from(data.content, "base64").toString("utf-8")
      ) as Transaction;
      return { tx };
    }
  } catch {}

  // Try open PRs
  try {
    const { data: prs } = await octokit.pulls.list({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      state: "open",
      head: `${REPO_OWNER}:tx/${id}`,
      per_page: 1,
    });
    if (prs.length > 0) {
      const pr = prs[0];
      const { data } = await octokit.repos.getContent({
        owner: REPO_OWNER,
        repo: REPO_NAME,
        path: `transactions/${id}.json`,
        ref: pr.head.sha,
      });
      if (!Array.isArray(data) && data.type === "file") {
        const tx = JSON.parse(
          Buffer.from(data.content, "base64").toString("utf-8")
        ) as Transaction;
        return {
          tx,
          pr: {
            number: pr.number,
            url: pr.html_url,
            labels: pr.labels.map((l) => l.name ?? ""),
            state: pr.state,
          },
        };
      }
    }
  } catch {}

  return null;
}

export default async function TxDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getTransaction(id);

  if (!data) {
    return (
      <div className="card">
        <p className="text-muted">Transaction not found: {id}</p>
        <Link href="/transactions">← Back to transactions</Link>
      </div>
    );
  }

  const { tx, pr } = data;

  function statusLabel() {
    if (tx.status === "settled")
      return <span className="label label-settled">settled</span>;
    if (pr?.labels.includes("approved"))
      return <span className="label label-approved">approved</span>;
    if (pr?.labels.includes("insufficient-funds"))
      return <span className="label label-insufficient">insufficient funds</span>;
    return <span className="label label-pending">pending</span>;
  }

  return (
    <>
      <Link href="/transactions" className="text-muted" style={{ fontSize: 13 }}>
        ← Back to transactions
      </Link>
      <h1 style={{ marginTop: 16 }}>Transaction {tx.id}</h1>

      <div className="card">
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <tbody>
            {[
              ["Status", statusLabel()],
              ["From", <strong key="from">{tx.from}</strong>],
              ["To", <strong key="to">{tx.to}</strong>],
              ["Amount", `$${tx.amount.toFixed(2)} ${tx.currency}`],
              ["Note", tx.note || "—"],
              ["Created", new Date(tx.createdAt).toLocaleString()],
              tx.settledAt
                ? ["Settled", new Date(tx.settledAt).toLocaleString()]
                : null,
              pr
                ? [
                    "Pull Request",
                    <a key="pr" href={pr.url} target="_blank" rel="noreferrer">
                      PR #{pr.number} →
                    </a>,
                  ]
                : null,
            ]
              .filter(Boolean)
              .map(([label, value], i) => (
                <tr
                  key={i}
                  style={{
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <td
                    style={{
                      padding: "10px 0",
                      color: "var(--muted)",
                      width: 160,
                      verticalAlign: "top",
                    }}
                  >
                    {label as string}
                  </td>
                  <td style={{ padding: "10px 0" }}>{value as React.ReactNode}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
