import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { connectDb } from "@backend/lib/db";
import { UserModel } from "@backend/models";
import { evaluateUserSegments } from "@backend/lib/segments/segmentEngine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json({ segments: [], perks: [], recommendations: [] });
    }

    await connectDb();
    const user = await UserModel.findOne({ email: session.user.email.toLowerCase(), role: "client" });
    if (!user) {
      return NextResponse.json({ segments: [], perks: [], recommendations: [] });
    }

    const segments = await evaluateUserSegments(user._id);

    const perks: string[] = [];
    const recommendations: string[] = [];

    const lowerSegments = segments.map((s) => s.toLowerCase());

    if (lowerSegments.some((s) => s.includes("vip") || s.includes("gold"))) {
      perks.push("VIP Exclusive: 15% off auto-applied + Complimentary Kansa Scalp Massager on orders > ₹2,499.");
    }
    if (lowerSegments.some((s) => s.includes("loyal"))) {
      perks.push("Loyalty Reward: 2x Reward Points on every Ayurvedic order.");
    }
    if (lowerSegments.some((s) => s.includes("gift-card") || s.includes("gift card"))) {
      perks.push("Gift Card Perk: Instant balance application enabled at checkout.");
    }

    if (lowerSegments.some((s) => s.includes("hair-fall") || s.includes("hair fall"))) {
      recommendations.push("hair-fall");
    }
    if (lowerSegments.some((s) => s.includes("dry-hair") || s.includes("dry hair"))) {
      recommendations.push("dry-hair");
    }
    if (lowerSegments.some((s) => s.includes("dandruff"))) {
      recommendations.push("dandruff");
    }

    return NextResponse.json({
      user: { name: user.name, email: user.email },
      segments,
      perks,
      recommendations,
    });
  } catch (err) {
    return NextResponse.json({ segments: [], perks: [], recommendations: [] });
  }
}
