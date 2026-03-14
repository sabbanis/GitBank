"use client";
import { useSession, signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Transaction } from "@/lib/ledger";

interface OpenTx {
  tx: Transaction;
  pr: { number: number; url: string; labels: string[] };
}

export default function TransactionsPage() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState<OpenTx[]>([]);
  const [settled, setSettled] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    fetch("/api/transactions")
      .then((r) => r.json())
      .then((d) => {
        setOpen(d.open ?? []);
        setSettled(d.settled ?? []);
        setLoading(false);
      });
  }, [session]);

  if (status === "loading" || (session && loading))
    return <p className="text-muted">Loading…</p>;

  if (!session) {
    return (
      <div className="card">
        <p>
          Please{" "}
          <button className="btn" onClick={() => signIn("github")}>
            sign in
          </button>{" "}
          to view transactions.
        </p>
      </div>
    );
  }

  function labelClass(labels: string[]) {
    if (labels.includes("approved")) return "label label-approved";
    if (labels.includes("insufficient-funds")) return "label label-insufficient";
    return "label label-pending";
  }

  function labelText(labels: string[]) {
    if (labels.includes("approved")) return "approved";
    if (labels.includes("insufficient-funds")) return "insufficient funds";
    return "pending";
  }

  return (
    <>
      <h1>Transactions</h1>

      <div className="card">
        <h2>Pending (Open PRs)</h2>
        {open.length === 0 ? (
          <p className="text-muted">No pending transfers.</p>
        ) : (
          <ul className="tx-list">
            {open.map(({ tx, pr }) => (
              <li key={tx.id} className="tx-item">
                <div>
                  <div>
                    <strong>{tx.from}</strong>
                    <span className="tx-arrow"> → </span>
                    <strong>{tx.to}</strong>
                  </div>
                  <div className="tx-meta">
                    {tx.note && <span>{tx.note} · </span>}
                    {new Date(tx.createdAt).toLocaleString()} ·{" "}
                    <a href={pr.url} target="_blank" rel="noreferrer">
                      PR #{pr.number}
                    </a>
                  </div>
                </div>
                <div>
                  <span className={labelClass(pr.labels)}>
                    {labelText(pr.labels)}
                  </span>
                </div>
                <div className="tx-amount">${tx.amount.toFixed(2)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h2>Settled</h2>
        {settled.length === 0 ? (
          <p className="text-muted">No settled transactions yet.</p>
        ) : (
          <ul className="tx-list">
            {settled.map((tx) => (
              <li key={tx.id} className="tx-item">
                <div>
                  <div>
                    <strong>{tx.from}</strong>
                    <span className="tx-arrow"> → </span>
                    <strong>{tx.to}</strong>
                  </div>
                  <div className="tx-meta">
                    {tx.note && <span>{tx.note} · </span>}
                    settled{" "}
                    {tx.settledAt
                      ? new Date(tx.settledAt).toLocaleString()
                      : ""}
                  </div>
                </div>
                <div>
                  <span className="label label-settled">settled</span>
                </div>
                <div className="tx-amount">${tx.amount.toFixed(2)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
