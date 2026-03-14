"use client";
import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";

export function Nav() {
  const { data: session } = useSession();

  return (
    <nav>
      <Link href="/" className="brand">🏦 GitBank</Link>
      <Link href="/">Dashboard</Link>
      <Link href="/send">Send</Link>
      <Link href="/transactions">Transactions</Link>
      <span className="spacer" />
      <div className="user">
        {session ? (
          <>
            {session.user?.image && (
              <img src={session.user.image} alt={session.user.name ?? ""} />
            )}
            <span>{session.user?.name}</span>
            <button onClick={() => signOut()} style={{ fontSize: 12 }}>
              Sign out
            </button>
          </>
        ) : (
          <button onClick={() => signIn("github")}>Sign in with GitHub</button>
        )}
      </div>
    </nav>
  );
}
