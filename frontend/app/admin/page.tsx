// 관리자 모드 (/admin): 로그인에 성공하면 이동하는 화면. 로그인한 사람에게만 사무실을 보여준다.

import { AdminGate } from "@/components/admin-gate";
import { AdminOffice } from "@/components/admin-office";

export default function AdminPage() {
  return (
    <AdminGate>
      <AdminOffice />
    </AdminGate>
  );
}
