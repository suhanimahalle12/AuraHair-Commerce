import { requireAdmin } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { ContactSubmissionModel, OrderModel, QAThreadModel, ReviewModel } from "@backend/models";
import { AdminShell } from "@/components/admin/AdminShell";
import { ToastProvider } from "@/components/ui/ToastProvider";

export const dynamic = "force-dynamic";

/**
 * Admin shell — server-side role enforcement on every admin page
 * (middleware is the first gate; this is the authoritative one).
 * The chrome itself (sidebar/topbar per the reference admin UI) lives in
 * AdminShell; the badge counts here are live DB numbers, never mocked.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("/admin");

  await connectDb();
  const [fulfilment, pendingReviews, pendingQa, newContact] = await Promise.all([
    OrderModel.countDocuments({ status: { $in: ["paid", "processing"] } }),
    ReviewModel.countDocuments({ status: "pending" }),
    QAThreadModel.countDocuments({ status: "pending" }),
    ContactSubmissionModel.countDocuments({ status: "new" }),
  ]);

  return (
    <ToastProvider>
      <AdminShell
        user={{ name: user.name, email: user.email, role: user.role }}
        badges={{ orders: fulfilment, reviews: pendingReviews + pendingQa, contact: newContact }}
      >
        {children}
      </AdminShell>
    </ToastProvider>
  );
}
