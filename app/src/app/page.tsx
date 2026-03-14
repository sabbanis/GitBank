"use client";
import { useSession, signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Balance, Transaction } from "@/lib/ledger";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const [balance, setBalance] = useState<Balance | null>(null);
  const [recentTxs, setRecentTxs] = useState<Transaction[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    fetch("/api/balance")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setBalance(d.balance);
      });

    fetch("/api/transactions")
      .then((r) => r.json())
      .then((d) => {
        if (d.settled) setRecentTxs(d.settled.slice(0, 5));
      });
  }, [session]);

  if (status === "loading") return <p className="text-muted">Loading…</p>;

  if (!session) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 48 }}>
        <h1 style={{ marginBottom: 8 }}>Welcome to GitBank</h1>
        <p className="text-muted" style={{ marginBottom: 24 }}>
          GitHub is the entire backend. Transfers are pull requests. Merges
          settle transactions.
        </p>
        <button className="btn btn-primary" onClick={() => signIn("github")}>
          Sign in with GitHub
        </button>
      </div>
    );
  }

  return (
    <>
      <h1>Dashboard</h1>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <h2>Your Balance</h2>
        {balance ? (
          <>
            <div>
              <span className="balance-amount">${balance.balance.toFixed(2)}</span>
              <span className="balance-currency">{balance.currency}</span>
            </div>
            <p className="text-muted" style={{ marginTop: 8, fontSize: 12 }}>
              Last updated: {new Date(balance.updatedAt).toLocaleString()}
            </p>
          </>
        ) : (
          <p className="text-muted">Loading balance…</p>
        )}
        <div className="mt-16">
          <Link href="/send" className="btn btn-primary">
            Send Money
          </Link>
        </div>
      </div>

      <div className="card">
        <h2>Recent Settled Transactions</h2>
        {recentTxs.length === 0 ? (
          <p className="text-muted">No settled transactions yet.</p>
        ) : (
          <ul className="tx-list">
            {recentTxs.map((tx) => (
              <li key={tx.id} className="tx-item">
                <div>
                  <div>
                    <strong>{tx.from}</strong>
                    <span className="tx-arrow"> → </span>
                    <strong>{tx.to}</strong>
                  </div>
                  <div className="tx-meta">
                    {tx.note && <span>{tx.note} · </span>}
                    {tx.settledAt
                      ? new Date(tx.settledAt).toLocaleString()
                      : new Date(tx.createdAt).toLocaleString()}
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
        <div className="mt-16">
          <Link href="/transactions" className="text-muted" style={{ fontSize: 13 }}>
            View all transactions →
          </Link>
        </div>
      </div>
    </>
  );
}
