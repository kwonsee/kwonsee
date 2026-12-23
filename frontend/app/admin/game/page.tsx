// 게임개발실 (/admin/game): 라운지의 게이머 캐릭터를 누르면 들어온다. 관리자에게만 보여준다.

import { AdminGate } from "@/components/admin-gate";
import { GameStudio } from "@/components/game-studio";

export default function GameStudioPage() {
  return (
    <AdminGate>
      <GameStudio />
    </AdminGate>
  );
}
