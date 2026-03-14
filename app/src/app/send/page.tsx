"use client";
import { useSession, signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SendPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    txId: string;
    prNumber: number;
    prUrl: string;
  } | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    if (!session) return;
    fetch("/api/balance")
      .then((r) => r.json())
      .then((d) => { if (d.balance) setBalance(d.balance.balance); });
  }, [session]);

  if (status === "loading") return <p className="text-muted">Loading…</p>;
  if (!session) {
    return (
      <div className="card">
        <p>Please <button className="btn" onClick={() => signIn("github")}>sign in</button> to send money.</p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, amount: parseFloat(amount), note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Transfer failed");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <>
        <h1>Transfer Initiated</h1>
        <div className="card">
          <div className="alert alert-success">
            Transfer request created! The validator bot will check balances.
          </div>
          <p>
            <strong>Transaction ID:</strong> <code>{result.txId}</code>
          </p>
          <p className="mt-16">
            <a href={result.prUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
              View PR #{result.prNumber} on GitHub →
            </a>
          </p>
          <p className="mt-16">
            <button className="btn" onClick={() => router.push("/transactions")}>
              View all transactions
            </button>
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>Send Money</h1>
      <div className="card" style={{ maxWidth: 480 }}>
        {balance !== null && (
          <p className="text-muted" style={{ marginBottom: 20 }}>
            Available balance: <strong>${balance.toFixed(2)} USD</strong>
          </p>
        )}
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Recipient GitHub username</label>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="e.g. bob"
              required
            />
          </div>
          <div className="form-group">
            <label>Amount (USD)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              min="0.01"
              step="0.01"
              required
            />
          </div>
          <div className="form-group">
            <label>Note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Lunch split, rent, etc."
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Creating transfer…" : "Send"}
          </button>
        </form>
      </div>
    </>
  );
}
