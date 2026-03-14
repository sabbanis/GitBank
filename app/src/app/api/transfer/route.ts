import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { createTransfer, getBalance } from "@/lib/ledger";

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.user?.name) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const from = session.user.name.toLowerCase();
  const body = await req.json();
  const { to, amount, note } = body;

  if (!to || !amount) {
    return NextResponse.json(
      { error: "Missing required fields: to, amount" },
      { status: 400 }
    );
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
  }

  if (from === to.toLowerCase()) {
    return NextResponse.json(
      { error: "Cannot transfer to yourself" },
      { status: 400 }
    );
  }

  // Pre-flight balance check (the Action also validates, but give fast UX feedback)
  try {
    const balance = await getBalance(from);
    if (balance.balance < parsedAmount) {
      return NextResponse.json(
        {
          error: `Insufficient funds. Your balance is $${balance.balance} USD.`,
        },
        { status: 422 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: `Sender account not found: ${from}` },
      { status: 404 }
    );
  }

  try {
    const result = await createTransfer({
      from,
      to: to.toLowerCase(),
      amount: parsedAmount,
      note: note ?? "",
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("Transfer creation failed:", err);
    return NextResponse.json(
      { error: "Failed to create transfer" },
      { status: 500 }
    );
  }
}
