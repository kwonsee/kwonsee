// 라운지 (/admin): 관리자와 팀원이 함께 보는 사무실. 팀원은 볼 수만 있고 직원 페이지로는 들어가지 못한다.

import { AdminGate } from "@/components/admin-gate";
import { AdminOffice } from "@/components/admin-office";

export default function AdminPage() {
  return (
    <AdminGate allowMember>
      <AdminOffice />
    </AdminGate>
  );
}
