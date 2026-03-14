import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { listOpenTransactions, listSettledTransactions } from "@/lib/ledger";

export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.name) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [open, settled] = await Promise.all([
    listOpenTransactions(),
    listSettledTransactions(),
  ]);

  return NextResponse.json({ open, settled });
}
