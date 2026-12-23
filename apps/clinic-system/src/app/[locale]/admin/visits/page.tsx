import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getAdminInbox, getUnreadCount } from "@/app/actions/messages";
import { getSiteTrafficStats } from "@/lib/siteTraffic";
import VisitsClient from "./VisitsClient";

export default async function AdminVisitsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ar = locale === "ar";
  const session = await requireAuth(locale);
  if (session.role !== "admin") redirect(`/${locale}/doctor`);

  const [stats, messages, unreadCount] = await Promise.all([
    getSiteTrafficStats(),
    getAdminInbox(session.userId),
    getUnreadCount(session.userId),
  ]);

  const payload = {
    visitsByDay:   stats.visitsByDay ?? {},
    installsByDay: stats.installsByDay ?? {},
    visitTotal:    stats.visits.total,
    installTotal:  stats.installs.total,
    today:         stats.today,
  };

  return (
    <DashboardLayout
      locale={locale}
      userName={session.name}
      role="admin"
      userId={session.userId}
      messages={messages as never}
      unreadCount={unreadCount}
      supportUnread={unreadCount}
    >
      <VisitsClient payload={payload} ar={ar} />
    </DashboardLayout>
  );
}
