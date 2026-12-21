// 페르소나 관리 (/admin/persona): 관리자 사무실의 페르소나 캐릭터를 누르면 들어온다. 로그인한 사람에게만 보여준다.

import { AdminGate } from "@/components/admin-gate";
import { PersonaAdmin } from "@/components/persona-admin";

export default function PersonaAdminPage() {
  return (
    <AdminGate>
      <PersonaAdmin />
    </AdminGate>
  );
}
