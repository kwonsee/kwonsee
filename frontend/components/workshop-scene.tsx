// 작업장 그림: 위에서 내려다본 강의실 SVG. 방 네 곳에 책상이 있고, 접속한 팀원의 캐릭터만 나타나 돌아다닌다.

"use client";

import { useImperativeHandle } from "react";
import type { MouseEvent, Ref } from "react";
import { LOOKS, PixelPerson, SPRITE_HEIGHT, type CharacterId } from "@/components/pixel-character";
import { useWalkers, type Spot, type WalkerView } from "@/lib/use-walkers";

// 백엔드 페이로드 형식 (backend/spokes/workspace/teamroom/domain/workspace_model.py 의 WorkspaceMember, WorkspaceTeam)
export type WorkshopCharacter = Exclude<
  CharacterId,
  "boss" | "architect" | "dba" | "developer" | "operator" | "publisher" | "devops"
>;
export type WorkspaceMember = {
  id: number;
  name: string;
  role: string;
  is_me: boolean;
  workshop_room: "AA" | "DBA" | "DEV" | "FE" | null;
  job_title: string | null;
  workshop_character: WorkshopCharacter | null;
  is_online: boolean;
  x: number | null;
  y: number | null;
  is_in_meeting: boolean;
};
export type WorkspaceTeam = { team: string; members: WorkspaceMember[]; is_meeting_open: boolean };

const WIDTH = 1440;
const HEIGHT = 800;
const ROOM_WIDTH = 444;
const ROOM_HEIGHT = 306;

// id 가 백엔드의 workshop_room 과 같은 팀원이 앉는다. doorX 는 가운데 통로 쪽 벽이다.
type Room = {
  id: NonNullable<WorkspaceMember["workshop_room"]>;
  label: string;
  x: number;
  y: number;
  doorX: number;
  floor: string;
  shirt: string;
  // 팀원이 캐릭터를 고르기 전에 쓰는 기본 캐릭터
  character: WorkshopCharacter;
};

export const ROOMS: Room[] = [
  { id: "AA", label: "AA 아키텍트", x: 36, y: 26, doorX: 474, floor: "#c9dfb4", shirt: "#5d9446", character: "feature" },
  { id: "DBA", label: "DBA DB 관리자", x: 960, y: 26, doorX: 954, floor: "#bfdcee", shirt: "#3b7dd8", character: "persona" },
  { id: "DEV", label: "DEV 서버 개발자", x: 36, y: 344, doorX: 474, floor: "#f8d8a4", shirt: "#e0633f", character: "titanic" },
  { id: "FE", label: "FE 프론트 엔지니어", x: 960, y: 344, doorX: 954, floor: "#dccbed", shirt: "#8a5cc2", character: "guide" },
];
const SEAT_SCALE = 1.5;
const CHARACTER_SCALE = 4.8;
const BOUNDS = { left: 45, top: 150, right: 1395, bottom: 765 };
const ENTRANCE = { x: 720, y: 790 };
const DESK_LINES = [253, 571];

// 자리에 앉았을 때 발의 위치. 책상 뒤에 가려진다.
function seatOf(member: WorkspaceMember) {
  const room = ROOMS.find((item) => item.id === member.workshop_room);
  return room ? { x: room.x + ROOM_WIDTH / 2 + 29, y: room.y + 184 } : null;
}

// 앉을 수 있는 곳: 회의실 의자 8개, 휴게실 소파·빈백, 로비 소파
const SPOTS: Spot[] = [
  { x: 720, y: 360, facing: "down", showLegs: false },
  { x: 811, y: 386, facing: "down", showLegs: false },
  { x: 848, y: 492, facing: "left", showLegs: true },
  { x: 806, y: 574, facing: "up", showLegs: false },
  { x: 720, y: 602, facing: "up", showLegs: false },
  { x: 634, y: 574, facing: "up", showLegs: false },
  { x: 592, y: 492, facing: "right", showLegs: true },
  { x: 629, y: 386, facing: "down", showLegs: false },
  { x: 683, y: 146, facing: "down", showLegs: true },
  { x: 741, y: 146, facing: "down", showLegs: true },
  { x: 626, y: 192, facing: "down", showLegs: true },
  { x: 798, y: 192, facing: "down", showLegs: true },
  { x: 161, y: 756, facing: "down", showLegs: true },
  { x: 219, y: 756, facing: "down", showLegs: true },
  { x: 1221, y: 756, facing: "down", showLegs: true },
  { x: 1279, y: 756, facing: "down", showLegs: true },
];
// 회의 테이블 위 종이의 자리. SPOTS 의 회의실 의자 8개와 순서가 같고, 앉은 캐릭터에 가리지 않는 곳에 둔다.
const PAPER_SPOTS = [
  { x: 720, y: 414 },
  { x: 770, y: 424 },
  { x: 788, y: 474 },
  { x: 762, y: 484 },
  { x: 763, y: 524 },
  { x: 678, y: 484 },
  { x: 652, y: 474 },
  { x: 670, y: 424 },
];
const BOOK_COLORS = ["#d9583c", "#3b7dd8", "#f0b54a", "#5d9446", "#8a5cc2"];

function Board({ x, y, label }: { x: number; y: number; label: string }) {
  const width = label.length * 17 + 28;
  return (
    <g>
      <rect x={x - width / 2} y={y} width={width} height="36" rx="5" fill="#2f4a3c" stroke="#1f3329" strokeWidth="3" />
      <text x={x} y={y + 25} textAnchor="middle" fontSize="19" fontWeight="700" fill="#fff6dc">
        {label}
      </text>
    </g>
  );
}

function Plant({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges">
      <path d="M-4-30h8v8h12v8h-8v8h-16v-8h-12v-8h12z" fill="#3f8a42" />
      <path d="M-16-26h8v8h-8zM8-30h8v8h-8zM-4-36h8v12h-8z" fill="#67b35c" />
      <path d="M-12-6h24v6h-4v14h-16v-14h-4z" fill="#f3dcc0" />
      <path d="M-12-6h24v5h-24z" fill="#a5673a" />
    </g>
  );
}

function Bookcase({ x, y }: { x: number; y: number }) {
  return (
    <g shapeRendering="crispEdges">
      <rect x={x} y={y} width="40" height="78" fill="#8d5430" />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <rect x={x + 4} y={y + 5 + row * 24} width="32" height="20" fill="#5b331b" />
          {[0, 1, 2, 3, 4].map((book) => (
            <rect
              key={book}
              x={x + 5 + book * 6}
              y={y + 8 + row * 24 + ((book + row) % 2) * 3}
              width="5"
              height={17 - ((book + row) % 2) * 3}
              fill={BOOK_COLORS[(book + row * 2) % BOOK_COLORS.length]}
            />
          ))}
        </g>
      ))}
    </g>
  );
}

function RoomWindow({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="78" height="26" fill="#7cc4dc" stroke="#fff6e2" strokeWidth="4" />
      <path d={`M${x + 12} ${y + 22}l16-18h10l-16 18zM${x + 50} ${y + 22}l16-18h6l-16 18z`} fill="#d8f2fa" />
      <path d={`M${x + 39} ${y}v26`} stroke="#fff6e2" strokeWidth="4" />
    </g>
  );
}

// x 는 책상 가운데, y 는 앉은 사람의 머리 위쪽이다.
function Desk({ x, y }: { x: number; y: number }) {
  return (
    <g shapeRendering="crispEdges">
      <rect x={x - 60} y={y + 46} width="120" height="22" fill="#f0a95c" />
      <rect x={x - 60} y={y + 68} width="120" height="18" fill="#b96f35" />
      <rect x={x - 60} y={y + 64} width="120" height="4" fill="#ffd08f" />
      <rect x={x - 50} y={y + 22} width="38" height="28" fill="#2b3a4a" />
      <rect x={x - 46} y={y + 26} width="30" height="20" fill="#3f7f96" />
      <path d={`M${x - 43} ${y + 31}h16M${x - 43} ${y + 37}h22`} stroke="#aee9f2" strokeWidth="3" />
      <rect x={x - 35} y={y + 50} width="8" height="6" fill="#2b3a4a" />
      <rect x={x + 48} y={y + 50} width="8" height="9" fill="#fff" />
    </g>
  );
}

// 책상 위 키보드와 두 손. 앉아 있으면 손이 번갈아 자판을 친다.
function Keyboard({ typist }: { typist: { skin: string; shirt: string } | null }) {
  return (
    <g shapeRendering="crispEdges">
      <rect x="1" y="53" width="38" height="10" fill="#2b3a4a" />
      <path d="M4 56h32M4 60h32" stroke="#aebccb" strokeWidth="2" strokeDasharray="3 1.5" />
      {typist &&
        [6, 25].map((x, index) => (
          <g key={x} className={`animate-[workshop-type_.28s_ease-in-out_infinite] ${index ? "[animation-delay:-.14s]" : ""}`}>
            <rect x={x - 1} y="44" width="11" height="9" fill="#2b1d2e" />
            <rect x={x} y="44" width="9" height="8" fill={typist.shirt} />
            <rect x={x - 1} y="51" width="11" height="7" fill="#2b1d2e" />
            <rect x={x} y="51" width="9" height="6" fill={typist.skin} />
          </g>
        ))}
    </g>
  );
}

function characterOf(member: WorkspaceMember, room: Room): WorkshopCharacter {
  return member.workshop_character ?? room.character;
}

export function seatLabel(member: WorkspaceMember): string {
  return [member.job_title, member.name, member.is_me && "(나)"].filter(Boolean).join(" ");
}

// 책상과 이름표. 접속하지 않은 팀원의 이름표는 흐리게 보인다.
function Seat({ member, room, isTyping }: { member: WorkspaceMember; room: Room; isTyping: boolean }) {
  const label = seatLabel(member);
  const width = label.length * 15 + 50;
  const isMine = member.is_me && member.is_online;
  return (
    <g>
      <title>{`${label} · ${member.is_online ? "접속 중" : "미접속"}`}</title>
      <Desk x={0} y={0} />
      <Keyboard typist={isTyping ? { skin: LOOKS[characterOf(member, room)].skin, shirt: room.shirt } : null} />
      <rect
        x={-width / 2}
        y={78}
        width={width}
        height="26"
        rx="6"
        fill={isMine ? "#dcfbe9" : member.is_online ? "#fffaf0" : "#e4ddd2"}
        stroke={isMine ? "#17a673" : "#d8c3ab"}
        strokeWidth={isMine ? 3 : 1.5}
      />
      <circle cx={-width / 2 + 14} cy={91} r="4.5" fill={member.is_online ? "#17a673" : "#9a938c"} />
      <text x={7} y={97} textAnchor="middle" fontSize="17" fontWeight="600" fill={member.is_online ? "#2f2a35" : "#7d766f"}>
        {label}
      </text>
    </g>
  );
}

type WalkerProps = { member: WorkspaceMember; view: WalkerView; attach: (id: number, node: SVGGElement | null) => void };

// 원점이 발끝이다. 위치는 useWalkers 가 매 프레임 바꾼다.
function Walker({ member, view, attach }: WalkerProps) {
  const room = ROOMS.find((item) => item.id === member.workshop_room);
  if (!room) return null;
  const { pose, facing, spot, away } = view;
  const showLegs = spot ? spot.showLegs : pose !== "type";
  const nameWidth = member.name.length * 17 + 20;
  const titleWidth = (member.job_title?.length ?? 0) * 15 + 20;
  const legRows = !showLegs ? 0 : pose === "sit" ? 3 : 5;
  const headY = -(SPRITE_HEIGHT + legRows) * CHARACTER_SCALE;
  return (
    <g ref={(node) => attach(member.id, node)} className="pointer-events-none" data-pose={pose} data-facing={facing}>
      {(pose === "walk" || pose === "stand") && <ellipse rx="30" ry="8" fill="#5b331b" opacity=".22" />}
      <g transform={`scale(${CHARACTER_SCALE})`}>
        <PixelPerson character={characterOf(member, room)} shirt={room.shirt} pose={pose} facing={facing} showLegs={showLegs} />
      </g>
      {/* 등을 보이고 앉으면 의자 등받이가 앞에 온다. */}
      {pose === "sit" && facing === "up" && (
        <rect x="-25" y="-30" width="50" height="34" rx="9" fill="#4d3560" stroke="#36234a" strokeWidth="4" />
      )}
      {member.job_title && (
        <g transform={`translate(0 ${headY - 29})`}>
          <rect x={-titleWidth / 2} width={titleWidth} height="23" rx="11.5" fill="#fffaf0" stroke="#8d5a3a" strokeWidth="2" />
          <text y="17" textAnchor="middle" fontSize="14" fontWeight="700" fill="#5b331b">
            {member.job_title}
          </text>
        </g>
      )}
      {away && (
        <>
          <rect x={-nameWidth / 2} y="6" width={nameWidth} height="25" rx="6" fill={member.is_me ? "#17a673" : "#2f2a35"} opacity=".9" />
          <text y="24" textAnchor="middle" fontSize="16" fontWeight="600" fill="#fff">
            {member.name}
          </text>
        </>
      )}
    </g>
  );
}

function TeamRoom({ room }: { room: Room }) {
  const onLeft = room.x < WIDTH / 2;
  return (
    <g>
      <rect x={room.x} y={room.y} width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={room.floor} />
      <rect x={room.x} y={room.y} width={ROOM_WIDTH} height={ROOM_HEIGHT} fill="url(#workshop-tiles)" />
      <rect x={room.x} y={room.y} width={ROOM_WIDTH} height="22" fill="#5b331b" opacity=".12" />
      <rect x={room.x} y={room.y} width={ROOM_WIDTH} height={ROOM_HEIGHT} fill="none" stroke="#fff1d2" strokeWidth="12" />
      <path d={`M${room.x - 6} ${room.y + ROOM_HEIGHT + 8}h${ROOM_WIDTH + 12}`} stroke="#8d5a3a" strokeWidth="5" />
      <rect x={room.doorX} y={room.y + 120} width="12" height="68" fill="#eab878" />
      <RoomWindow x={room.x + 46} y={room.y - 4} />
      <RoomWindow x={room.x + ROOM_WIDTH - 124} y={room.y - 4} />
      <Bookcase x={onLeft ? room.x + 8 : room.x + ROOM_WIDTH - 48} y={room.y + 148} />
      <Plant x={onLeft ? room.x + 28 : room.x + ROOM_WIDTH - 28} y={room.y + 76} />
      <Board x={room.x + ROOM_WIDTH / 2} y={room.y + 18} label={room.label} />
    </g>
  );
}

function BreakRoom() {
  return (
    <g>
      <rect x="534" y="26" width="372" height="190" fill="#f6cfc4" />
      <rect x="534" y="26" width="372" height="190" fill="url(#workshop-tiles)" />
      <rect x="534" y="26" width="372" height="22" fill="#5b331b" opacity=".12" />
      <rect x="534" y="26" width="372" height="190" fill="none" stroke="#fff1d2" strokeWidth="12" />
      <path d="M528 224h384" stroke="#8d5a3a" strokeWidth="5" />
      <RoomWindow x={556} y={22} />
      <RoomWindow x={806} y={22} />

      <ellipse cx="712" cy="160" rx="118" ry="44" fill="#e58f86" />
      <ellipse cx="712" cy="160" rx="102" ry="35" fill="none" stroke="#fff1d2" strokeWidth="3" strokeDasharray="10 7" />
      <Sofa x={644} y={86} />

      <g shapeRendering="crispEdges">
        {/* 음료 자판기 */}
        <rect x="548" y="66" width="56" height="88" fill="#c9433f" />
        <rect x="553" y="72" width="34" height="56" fill="#23384f" />
        {[0, 1, 2].map((row) =>
          [0, 1, 2].map((can) => (
            <rect
              key={`${row}-${can}`}
              x={556 + can * 10}
              y={75 + row * 18}
              width="7"
              height="13"
              fill={BOOK_COLORS[(row * 2 + can) % BOOK_COLORS.length]}
            />
          )),
        )}
        <rect x="592" y="80" width="7" height="14" fill="#ffd34d" />
        <rect x="553" y="134" width="46" height="12" fill="#6d211f" />

        {/* 커피 바: 커피 머신, 컵, 도넛 */}
        <rect x="800" y="102" width="94" height="16" fill="#fff6ea" />
        <rect x="800" y="118" width="94" height="30" fill="#a5673a" />
        <path d="M831 118v30M862 118v30" stroke="#7d4a28" strokeWidth="3" />
        <rect x="806" y="70" width="36" height="36" fill="#4a4458" />
        <rect x="811" y="75" width="26" height="9" fill="#9be0e8" />
        <rect x="818" y="94" width="12" height="12" fill="#fff" />
        <rect x="850" y="94" width="10" height="12" fill="#e0633f" />
        <rect x="864" y="94" width="10" height="12" fill="#3b7dd8" />
      </g>
      <circle cx="884" cy="102" r="7" fill="#f2a0b8" stroke="#c98247" strokeWidth="2" />
      <circle cx="884" cy="102" r="2" fill="#fff6ea" />
      <path d="M820 66q-4-6 0-11t0-10M829 66q-4-6 0-11t0-10" fill="none" stroke="#fff" strokeWidth="3" opacity=".8" />

      {/* 빈백과 간식 테이블 */}
      <ellipse cx="626" cy="176" rx="23" ry="18" fill="#5d9446" />
      <ellipse cx="626" cy="170" rx="15" ry="10" fill="#7dab4b" />
      <ellipse cx="798" cy="176" rx="23" ry="18" fill="#8a5cc2" />
      <ellipse cx="798" cy="170" rx="15" ry="10" fill="#a583d6" />
      <ellipse cx="712" cy="173" rx="44" ry="21" fill="#a5673a" />
      <ellipse cx="712" cy="168" rx="44" ry="21" fill="#fbe0b0" stroke="#c98247" strokeWidth="3" />
      <circle cx="692" cy="167" r="7" fill="#fff" />
      <circle cx="692" cy="167" r="4" fill="#6b4429" />
      <circle cx="732" cy="169" r="7" fill="#fff" />
      <circle cx="732" cy="169" r="4" fill="#6b4429" />
      <ellipse cx="712" cy="162" rx="10" ry="6" fill="#d9583c" />

      <Plant x={568} y={204} />
      <Plant x={872} y={204} />
      <Board x={720} y={202} label="휴게실" />
    </g>
  );
}

// 회의실에 들어온 팀원 앞에 놓이는 종이. 가장 가까운 의자의 자리를 쓴다.
function MeetingPaper({ member }: { member: WorkspaceMember }) {
  if (!member.is_in_meeting || member.x === null || member.y === null) return null;
  const point = { x: member.x, y: member.y };
  const gaps = PAPER_SPOTS.map((_, seat) => Math.hypot(SPOTS[seat].x - point.x, SPOTS[seat].y - point.y));
  const { x, y } = PAPER_SPOTS[gaps.indexOf(Math.min(...gaps))];
  return (
    <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges" data-paper={member.id}>
      <rect x="-11" y="-15" width="26" height="34" fill="#8d5a3a" opacity=".35" />
      <rect x="-13" y="-17" width="26" height="34" fill="#fff" stroke="#8b8f9c" strokeWidth="2" />
      <path d="M-8-10h16M-8-4h16M-8 2h16M-8 8h9" stroke="#3b7dd8" strokeWidth="2" />
    </g>
  );
}

// 방의 범위는 백엔드 workspace_service.py 의 MEETING_ROOM_X, MEETING_ROOM_Y 와 같아야 한다.
function MeetingRoom() {
  return (
    <g>
      <rect x="538" y="262" width="364" height="372" rx="34" fill="#a583ad" stroke="#6d4a78" strokeWidth="5" />
      <rect x="550" y="274" width="340" height="348" rx="26" fill="none" stroke="#e9d8ee" strokeWidth="4" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((seat) => (
        <g key={seat} transform={`rotate(${seat * 45} 720 466)`}>
          <rect x="696" y="326" width="48" height="44" rx="10" fill="#4d3560" stroke="#36234a" strokeWidth="4" />
        </g>
      ))}
      <circle cx="720" cy="470" r="104" fill="#a5673a" />
      <circle cx="720" cy="464" r="104" fill="#fbe0b0" stroke="#c98247" strokeWidth="5" />
      <Plant x={720} y={474} />
      <Board x={720} y={636} label="중앙 회의실" />
    </g>
  );
}

function Sofa({ x, y = 696 }: { x: number; y?: number }) {
  return (
    <g transform={`translate(0 ${y - 696})`} shapeRendering="crispEdges">
      <rect x={x} y="696" width="136" height="48" fill="#345a70" />
      <rect x={x + 12} y="702" width="112" height="16" fill="#4f8299" />
      <rect x={x + 12} y="720" width="54" height="18" fill="#6ba3b8" />
      <rect x={x + 70} y="720" width="54" height="18" fill="#6ba3b8" />
      <rect x={x + 16} y="708" width="16" height="16" fill="#ffd08f" />
      <rect x={x + 104} y="708" width="16" height="16" fill="#ffd08f" />
    </g>
  );
}

export type WorkshopSceneHandle = { goToSeat: () => void };
type WorkshopSceneProps = { team: WorkspaceTeam; arrivedIds: number[]; ref?: Ref<WorkshopSceneHandle> };

export function WorkshopScene({ team, arrivedIds, ref }: WorkshopSceneProps) {
  const { views, attach, walkTo } = useWalkers({
    members: team.members,
    arrivedIds,
    seatOf,
    spots: SPOTS,
    entrance: ENTRANCE,
    bounds: BOUNDS,
    deskLines: DESK_LINES,
  });
  const me = team.members.find((member) => member.is_me && member.is_online);
  const canWalk = me !== undefined;

  useImperativeHandle(ref, () => ({ goToSeat: () => walkTo("seat") }), [walkTo]);

  function handleClick(event: MouseEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM();
    if (!me || !matrix) return;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    // 내 책상을 누르면 자리에 앉는다.
    const seat = seatOf(me);
    const onMyDesk = seat && Math.abs(x - seat.x + 29) < 95 && y > seat.y - 70 && y < seat.y + 72;
    walkTo(onMyDesk ? "seat" : { x, y });
  }

  // 책상 줄 사이사이에 캐릭터를 그려, 책상 뒤에 있으면 가려지고 앞에 있으면 보이게 한다.
  const walkers = (layer: number) =>
    team.members
      .filter((member) => views[member.id]?.layer === layer)
      .map((member) => <Walker key={member.id} member={member} view={views[member.id]} attach={attach} />);
  const desks = (rooms: Room[]) =>
    rooms.map((room) => {
      const member = team.members.find((item) => item.workshop_room === room.id);
      return (
        <g key={room.id} transform={`translate(${room.x + ROOM_WIDTH / 2} ${room.y + 98}) scale(${SEAT_SCALE})`}>
          {member ? <Seat member={member} room={room} isTyping={views[member.id]?.pose === "type"} /> : <Desk x={0} y={0} />}
        </g>
      );
    });

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={canWalk ? "block w-full cursor-pointer select-none" : "block w-full"}
      aria-hidden="true"
      onClick={handleClick}
    >
      <defs>
        <pattern id="workshop-wood" width="160" height="40" patternUnits="userSpaceOnUse">
          <rect width="160" height="40" fill="#eab878" />
          <path d="M0 0H160M0 20H160M40 0V20M120 20V40" stroke="#c98b4e" strokeOpacity=".45" strokeWidth="2" />
        </pattern>
        <pattern id="workshop-tiles" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M0 0H32M0 0V32" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
        </pattern>
      </defs>
      <rect x="3" y="3" width={WIDTH - 6} height={HEIGHT - 6} rx="14" fill="url(#workshop-wood)" stroke="#8d5a3a" strokeWidth="6" />
      <rect x="11" y="11" width={WIDTH - 22} height={HEIGHT - 22} rx="8" fill="none" stroke="#fff1d2" strokeWidth="10" />
      <rect x="636" y={HEIGHT - 22} width="168" height="20" fill="#b98a5c" />

      <BreakRoom />
      <MeetingRoom />
      {team.members.map((member) => (
        <MeetingPaper key={member.id} member={member} />
      ))}
      {ROOMS.map((room) => (
        <TeamRoom key={room.id} room={room} />
      ))}

      <Plant x={70} y={730} />
      <Sofa x={122} />
      <Plant x={310} y={730} />
      <Board x={720} y={694} label="공용 로비" />
      <Plant x={1130} y={730} />
      <Sofa x={1182} />
      <Plant x={1370} y={730} />

      {walkers(0)}
      {desks(ROOMS.slice(0, 2))}
      {walkers(1)}
      {desks(ROOMS.slice(2))}
      {walkers(2)}
    </svg>
  );
}
