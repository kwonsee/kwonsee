// 보고 에이전트 (/admin/report): 라운지의 보고 에이전트를 누르면 들어온다. 관리자에게만 보여준다.

import { AdminGate } from "@/components/admin-gate";
import { DailyReport } from "@/components/daily-report";

export default function DailyReportPage() {
  return (
    <AdminGate>
      <DailyReport />
    </AdminGate>
  );
}
