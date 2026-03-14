import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getBalance, getAccount } from "@/lib/ledger";

export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.name) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const username = session.user.name.toLowerCase();
  try {
    const [balance, account] = await Promise.all([
      getBalance(username),
      getAccount(username),
    ]);
    return NextResponse.json({ balance, account });
  } catch {
    return NextResponse.json(
      { error: `Account not found for user: ${username}` },
      { status: 404 }
    );
  }
}
