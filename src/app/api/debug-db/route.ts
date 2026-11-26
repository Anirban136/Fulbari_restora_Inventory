import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function getSafeDbInfo() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return { configured: false };
  try {
    const u = new URL(raw);
    return {
      configured: true,
      host: u.hostname,
      port: u.port,
      username: u.username,
      database: u.pathname.replace("/", ""),
      hasPassword: Boolean(u.password),
      params: u.search,
    };
  } catch {
    return { configured: true, parseError: true };
  }
}

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        role: true,
        pin: true,
      },
    });

    const tabs = await prisma.tab.findMany({
      where: {
        status: "CLOSED",
      },
      orderBy: {
        closedAt: "desc",
      },
      take: 20,
    });

    return NextResponse.json({ success: true, userCount: users.length, users, count: tabs.length, tabs });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        db: getSafeDbInfo(),
        error: error.message,
      },
      { status: 500 }
    );
  }
}
