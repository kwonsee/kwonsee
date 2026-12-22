// 팀 워크스페이스 (/workspace): 팀원이 로그인하면 이동하는 화면. 팀원 목록은 WorkspaceOffice 가 백엔드(/workspace/team)를 거쳐 가져온다.

import { WorkspaceOffice } from "@/components/workspace-office";

export default function WorkspacePage() {
  return <WorkspaceOffice />;
}
