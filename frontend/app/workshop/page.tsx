// 작업장 (/workshop): 라운지의 [작업장으로 이동]으로 들어온다. 팀원 목록은 WorkshopRoom 이 백엔드(/workspace/team)를 거쳐 가져온다.

import { WorkshopRoom } from "@/components/workshop-room";

export default function WorkshopPage() {
  return <WorkshopRoom />;
}
