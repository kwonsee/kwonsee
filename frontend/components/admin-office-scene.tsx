// 라운지 그림: 아이소메트릭 SVG. 좌표는 바닥 칸(x: 오른쪽 아래, y: 왼쪽 아래, z: 위) 단위이고 뒤에 있는 것부터 그린다.

import type { ReactNode } from "react";
import { PixelCharacter, SPRITE_HEIGHT, SPRITE_WIDTH, type CharacterId } from "@/components/pixel-character";

export type TeamId = "analysis" | "consulting" | "operations" | "lobby" | "development";
export type Employee = {
  role: string;
  task: string;
  href: string | null;
  character: CharacterId;
  x: number;
  y: number;
};
export type Team = { id: TeamId; label: string; color: string; employees: Employee[] };

// x, y 는 책상의 뒤쪽 모서리다. href 가 없는 직원은 아직 연결된 페이지가 없다.
export const TEAMS: Team[] = [
  {
    id: "analysis",
    label: "분석실",
    color: "#3b7dd8",
    employees: [
      { role: "타이타닉 분석가", task: "생존 예측", href: "/titanic", character: "titanic", x: 11.4, y: 1.9 },
      { role: "특성 엔지니어", task: "특성 테이블", href: "/features", character: "feature", x: 16.6, y: 1.9 },
      { role: "게이머", task: "게임개발실", href: "/admin/game", character: "cctv", x: 11.4, y: 6.4 },
      { role: "보고 에이전트", task: "주가·날씨 보고", href: "/admin/report", character: "map", x: 16.6, y: 6.4 },
    ],
  },
  {
    id: "consulting",
    label: "상담실",
    color: "#e0633f",
    employees: [
      { role: "페르소나", task: "사주 관리", href: "/admin/persona", character: "persona", x: 11.4, y: 23 },
      { role: "챗봇", task: "질문 답변", href: "/chat", character: "chatbot", x: 16.2, y: 23 },
    ],
  },
  {
    id: "operations",
    label: "운영실",
    color: "#5d9446",
    employees: [{ role: "메일 관리자", task: "메일 관리", href: "/mail", character: "mail", x: 23.6, y: 23 }],
  },
  {
    id: "lobby",
    label: "로비",
    color: "#8a5cc2",
    employees: [{ role: "안내원", task: "준비 중", href: null, character: "guide", x: 17.5, y: 13.4 }],
  },
  {
    id: "development",
    label: "개발실",
    color: "#c2478f",
    employees: [
      { role: "아키텍트", task: "준비 중", href: null, character: "architect", x: 22.6, y: 1.9 },
      { role: "DBA", task: "준비 중", href: null, character: "dba", x: 29.2, y: 1.9 },
      { role: "디벨로퍼", task: "준비 중", href: null, character: "developer", x: 35.8, y: 1.9 },
      { role: "오퍼레이터", task: "준비 중", href: null, character: "operator", x: 22.6, y: 6.4 },
      { role: "퍼블리셔", task: "준비 중", href: null, character: "publisher", x: 29.2, y: 6.4 },
      { role: "데브옵스", task: "준비 중", href: null, character: "devops", x: 35.8, y: 6.4 },
    ],
  },
];

export const BOSS = { x: 34.4, y: 23.2 };

// 팀원들의 자리. 직원이 없는 구역이라 TEAMS 와 따로 두고, 누르면 작업장으로 간다.
export const WORKSHOP = {
  label: "작업장",
  color: "#1f8a86",
  href: "/workshop",
  desks: [
    { x: 1.6, y: 23.4 },
    { x: 6, y: 23.4 },
  ],
};

export const VIEW_WIDTH = 2560;
export const VIEW_HEIGHT = 1440;
const FLOOR_X = 41;
const FLOOR_Y = 28;
// 로비가 가운데를 가로지르고, 방은 그 앞뒤로 한 줄씩 있다.
const ROOM_DEPTH = 9;
const LOBBY_Y = ROOM_DEPTH;
const FRONT_Y = 19;
const DESK_WIDTH = 2.3;

export function project(x: number, y: number, z = 0): [number, number] {
  return [1046 + (x - y) * 36, 130 + (x + y) * 18 - z * 36];
}

function points(...corners: [number, number, number][]): string {
  return corners.map(([x, y, z]) => project(x, y, z).join(",")).join(" ");
}

const shade = (color: string, percent: number) => `color-mix(in oklab, ${color}, #3a1c10 ${percent}%)`;

type BoxProps = { x: number; y: number; z?: number; w: number; d: number; h: number; color: string };

function Box({ x, y, z = 0, w, d, h, color }: BoxProps) {
  const top = z + h;
  return (
    <>
      <polygon points={points([x, y + d, z], [x + w, y + d, z], [x + w, y + d, top], [x, y + d, top])} fill={shade(color, 14)} />
      <polygon points={points([x + w, y, z], [x + w, y + d, z], [x + w, y + d, top], [x + w, y, top])} fill={shade(color, 30)} />
      <polygon points={points([x, y, top], [x + w, y, top], [x + w, y + d, top], [x, y + d, top])} fill={color} />
    </>
  );
}

type DiscProps = { x: number; y: number; z?: number; r: number; fill: string; opacity?: number };

export function Disc({ x, y, z = 0, r, fill, opacity }: DiscProps) {
  const [cx, cy] = project(x, y, z);
  return <ellipse cx={cx} cy={cy} rx={r * 50.9} ry={r * 25.5} fill={fill} opacity={opacity} />;
}

function Cylinder({ x, y, z = 0, r, h, color }: { x: number; y: number; z?: number; r: number; h: number; color: string }) {
  const [cx, bottom] = project(x, y, z);
  const top = bottom - h * 36;
  const rx = r * 50.9;
  const ry = r * 25.5;
  return (
    <>
      <path d={`M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}Z`} fill={shade(color, 22)} />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill={color} />
    </>
  );
}

export function Plant({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  const [cx, cy] = project(x, y);
  return (
    <g transform={`translate(${cx} ${cy}) scale(${size})`}>
      <ellipse cy="2" rx="24" ry="11" fill="#7a3d1c" opacity=".22" />
      <g stroke="#2f6a35" strokeWidth="1.5">
        <path d="M0-22C-30-26-38-46-34-58C-14-54-2-42 0-22Z" fill="#4c9a4a" />
        <path d="M0-22C30-26 38-46 34-58C14-54 2-42 0-22Z" fill="#3f8a42" />
        <path d="M0-22C-20-44-18-70-8-82C4-68 8-44 0-22Z" fill="#67b35c" />
        <path d="M0-22C12-44 20-60 20-76C4-68-4-44 0-22Z" fill="#4c9a4a" />
      </g>
      <path d="M-15-26H15L11 2Q0 8-11 2Z" fill="#f3e6d6" />
      <ellipse cy="-26" rx="15" ry="6" fill="#6b4429" />
    </g>
  );
}

const PIXEL = 5;

// 발끝을 살짝 띄워 책상과 노트북 위로 얼굴이 다 보이게 한다.
function Seated({ x, y, character, shirt }: { x: number; y: number; character: CharacterId; shirt: string }) {
  const [cx, cy] = project(x, y);
  return (
    <g transform={`translate(${cx - (SPRITE_WIDTH * PIXEL) / 2} ${cy - 16 - SPRITE_HEIGHT * PIXEL}) scale(${PIXEL})`}>
      <PixelCharacter character={character} shirt={shirt} />
    </g>
  );
}

// character 가 없으면 빈 책상이다.
type WorkstationProps = { x: number; y: number; character?: CharacterId; color: string; laptop: string };

export function Workstation({ x, y, character, color, laptop }: WorkstationProps) {
  const [logoX, logoY] = project(x + 1.15, y + 0.75, 1.42);
  return (
    <>
      <Disc x={x + 1.1} y={y + 0.6} r={1.35} fill="#7a3d1c" opacity={0.12} />
      {character && <Seated x={x + 1} y={y - 0.35} character={character} shirt={color} />}
      <Box x={x} y={y} w={0.25} d={1.2} h={0.9} color="#ead9c4" />
      <Box x={x + DESK_WIDTH - 0.25} y={y} w={0.25} d={1.2} h={0.9} color="#ead9c4" />
      <Box x={x} y={y} z={0.9} w={DESK_WIDTH} d={1.2} h={0.14} color="#fff6ea" />
      <Box x={x + 0.6} y={y + 0.7} z={1.04} w={1.1} d={0.07} h={0.72} color={laptop} />
      <circle cx={logoX} cy={logoY} r="4" fill="#fff" opacity=".85" />
      <Cylinder x={x + 2} y={y + 0.75} z={1.04} r={0.12} h={0.26} color="#ffffff" />
    </>
  );
}

// 파티션 위 팀 간판. 글자는 x축 방향으로 기울인다.
export function Sign({ x, y, w, label, color }: { x: number; y: number; w: number; label: string; color: string }) {
  const [tx, ty] = project(x + w / 2, y + 0.15, 2.95);
  return (
    <>
      <Box x={x + 0.2} y={y} w={0.12} d={0.12} h={2.6} color="#d8c3ab" />
      <Box x={x + w - 0.32} y={y} w={0.12} d={0.12} h={2.6} color="#d8c3ab" />
      <Box x={x} y={y} z={2.6} w={w} d={0.15} h={0.8} color={color} />
      <text transform={`matrix(1 .5 0 1 ${tx} ${ty + 7})`} textAnchor="middle" fontSize="21" fontWeight="700" fill="#fff">
        {label}
      </text>
    </>
  );
}

export function Railing() {
  const alongX = Array.from({ length: FLOOR_X / 2 + 1 }, (_, index) => index * 2);
  const alongY = Array.from({ length: FLOOR_Y / 2 + 1 }, (_, index) => index * 2);
  return (
    <>
      <polygon points={points([0, 0, 0], [FLOOR_X, 0, 0], [FLOOR_X, 0, 2.2], [0, 0, 2.2])} fill="#dfeaff" opacity=".28" />
      <polygon points={points([0, 0, 0], [0, FLOOR_Y, 0], [0, FLOOR_Y, 2.2], [0, 0, 2.2])} fill="#fff" opacity=".22" />
      <g stroke="#3b3350" strokeWidth="4" strokeLinecap="round" fill="none">
        <polyline points={points([0, FLOOR_Y, 2.2], [0, 0, 2.2], [FLOOR_X, 0, 2.2])} strokeWidth="6" />
        {alongX.map((x) => (
          <polyline key={`x${x}`} points={points([x, 0, 0], [x, 0, 2.2])} />
        ))}
        {alongY.map((y) => (
          <polyline key={`y${y}`} points={points([0, y, 0], [0, y, 2.2])} />
        ))}
      </g>
    </>
  );
}

export function Floor() {
  const linesX = Array.from({ length: FLOOR_X - 1 }, (_, index) => index + 1);
  return (
    <>
      <Box x={-0.3} y={-0.3} z={-0.9} w={FLOOR_X + 0.6} d={FLOOR_Y + 0.6} h={0.88} color="#f4dcc3" />
      <polygon points={points([0, 0, 0], [FLOOR_X, 0, 0], [FLOOR_X, FLOOR_Y, 0], [0, FLOOR_Y, 0])} fill="url(#office-floor)" />
      <g stroke="#b9713a" strokeOpacity=".16" strokeWidth="1.5">
        {linesX.map((x) => (
          <polyline key={x} points={points([x, 0, 0], [x, FLOOR_Y, 0])} />
        ))}
      </g>
    </>
  );
}

const BOOK_COLORS = ["#d9583c", "#3b7dd8", "#f0b54a", "#5d9446", "#8a5cc2", "#f3e6d6"];

export function Bookcase({ x }: { x: number }) {
  return (
    <>
      <Box x={x} y={0.3} w={2.6} d={0.7} h={2.6} color="#a5673a" />
      {[0.25, 1.05, 1.85].map((z, row) => (
        <g key={z}>
          <polygon points={points([x + 0.12, 1, z], [x + 2.48, 1, z], [x + 2.48, 1, z + 0.62], [x + 0.12, 1, z + 0.62])} fill="#5b331b" />
          {Array.from({ length: 9 }, (_, index) => {
            const left = x + 0.18 + index * 0.25;
            const height = 0.4 + ((index * 3 + row) % 4) * 0.05;
            return (
              <polygon
                key={index}
                points={points([left, 1, z], [left + 0.2, 1, z], [left + 0.2, 1, z + height], [left, 1, z + height])}
                fill={BOOK_COLORS[(index + row * 2) % BOOK_COLORS.length]}
              />
            );
          })}
        </g>
      ))}
    </>
  );
}

type RoomFloorProps = { x: number; y: number; w: number; d?: number; color: string };

function RoomFloor({ x, y, w, d = ROOM_DEPTH, color }: RoomFloorProps) {
  return (
    <polygon
      points={points([x + 0.3, y + 0.3, 0], [x + w - 0.3, y + 0.3, 0], [x + w - 0.3, y + d - 0.3, 0], [x + 0.3, y + d - 0.3, 0])}
      fill={color}
      opacity=".24"
    />
  );
}

const PARTITION_HEIGHT = 1.5;

// 바닥의 두 점을 잇는 유리 파티션
function GlassPanel({ from, to }: { from: [number, number]; to: [number, number] }) {
  return (
    <>
      <polygon
        points={points([...from, 0], [...to, 0], [...to, PARTITION_HEIGHT], [...from, PARTITION_HEIGHT])}
        fill="#e4f1fa"
        fillOpacity=".5"
        stroke="#fff"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <polyline points={points([...from, 0], [...to, 0])} stroke="#8d7a86" strokeWidth="5" strokeLinecap="round" />
    </>
  );
}

// 옆방과 나누는 파티션. 가운데는 드나드는 문으로 비워 둔다.
function Partition({ x, y }: { x: number; y: number }) {
  return (
    <>
      <GlassPanel from={[x, y + 0.2]} to={[x, y + 3.3]} />
      <GlassPanel from={[x, y + 5.7]} to={[x, y + ROOM_DEPTH - 0.2]} />
    </>
  );
}

// 로비와 방을 나누는 파티션. edges 는 방의 경계이고, 방마다 가운데에 문이 있다.
function LobbyPartitions({ y, edges }: { y: number; edges: number[] }) {
  return edges.slice(1).map((right, index) => {
    const left = edges[index];
    const middle = (left + right) / 2;
    return (
      <g key={left}>
        <GlassPanel from={[left + 0.2, y]} to={[middle - 1.5, y]} />
        <GlassPanel from={[middle + 1.5, y]} to={[right - 0.2, y]} />
      </g>
    );
  });
}

// 가구 묶음을 바닥 칸만큼 옮긴다.
function Moved({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${(x - y) * 36} ${(x + y) * 18})`}>{children}</g>;
}

export function Cafe() {
  return (
    <>
      <Box x={3.4} y={0.4} w={1.2} d={0.9} h={2.5} color="#4a4458" />
      <polygon points={points([3.55, 1.3, 0.5], [4.45, 1.3, 0.5], [4.45, 1.3, 2.3], [3.55, 1.3, 2.3])} fill="#9be0e8" />
      <Box x={5} y={0.9} w={4.2} d={0.9} h={1.3} color="#c98247" />
      <Cylinder x={5.6} y={1.3} z={1.3} r={0.18} h={0.4} color="#e0633f" />
      <Box x={6.4} y={1.1} z={1.3} w={0.8} d={0.5} h={0.55} color="#6d6780" />
      {[5.6, 6.8, 8, 9.1].map((x) => (
        <g key={x}>
          <Cylinder x={x} y={2.5} r={0.07} h={0.75} color="#6b4429" />
          <Cylinder x={x} y={2.5} z={0.75} r={0.3} h={0.14} color="#e88a4c" />
        </g>
      ))}
    </>
  );
}

export function Lounge() {
  return (
    <>
      <Disc x={3.4} y={5.4} r={2.5} fill="#7fa8c9" opacity={0.75} />
      <Box x={0.9} y={3.4} w={0.5} d={4.2} h={1.35} color="#e9e1d6" />
      <Box x={1.4} y={3.4} w={1} d={4.2} h={0.65} color="#f7f1e8" />
      <Box x={0.9} y={3.1} w={1.5} d={0.4} h={0.95} color="#efe7dc" />
      <Box x={1.45} y={3.8} z={0.65} w={0.3} d={0.8} h={0.5} color="#e88a4c" />
      <Box x={1.45} y={6.2} z={0.65} w={0.3} d={0.8} h={0.5} color="#5d9446" />
      <Box x={0.9} y={7.5} w={1.5} d={0.4} h={0.95} color="#efe7dc" />
      <Cylinder x={4} y={4.4} r={0.6} h={0.5} color="#e0633f" />
      <Cylinder x={4.2} y={6.4} r={0.6} h={0.5} color="#7dab4b" />
    </>
  );
}

export function GameZone() {
  return (
    <>
      {[
        { y: 9.4, color: "#4b5fd0", screen: "#8ff0ff" },
        { y: 10.9, color: "#c2478f", screen: "#ffe27a" },
      ].map((machine) => (
        <g key={machine.y}>
          <Box x={0.7} y={machine.y} w={1} d={1.1} h={2.3} color={machine.color} />
          <polygon
            points={points([1.7, machine.y + 0.15, 1.2], [1.7, machine.y + 0.95, 1.2], [1.7, machine.y + 0.95, 2], [1.7, machine.y + 0.15, 2])}
            fill={machine.screen}
          />
          <Box x={1.7} y={machine.y} z={0.75} w={0.4} d={1.1} h={0.2} color="#2f2a45" />
        </g>
      ))}
      <Box x={3} y={11.7} w={0.2} d={0.2} h={0.7} color="#6b4429" />
      <Box x={4.4} y={11.7} w={0.2} d={0.2} h={0.7} color="#6b4429" />
      <Box x={3} y={13.9} w={0.2} d={0.2} h={0.7} color="#6b4429" />
      <Box x={4.4} y={13.9} w={0.2} d={0.2} h={0.7} color="#6b4429" />
      <Box x={2.9} y={11.6} z={0.65} w={1.8} d={2.6} h={0.5} color="#8d5430" />
      <polygon points={points([3.1, 11.8, 1.16], [4.5, 11.8, 1.16], [4.5, 14, 1.16], [3.1, 14, 1.16])} fill="#4fa35a" />
      {[12.2, 12.7, 13.2, 13.7].map((y, index) => (
        <g key={y}>
          <polyline points={points([2.6, y, 1.3], [5, y, 1.3])} stroke="#e8e4ee" strokeWidth="3" />
          <Cylinder x={3.5} y={y} z={1.16} r={0.08} h={0.3} color={index % 2 ? "#d9583c" : "#3b7dd8"} />
          <Cylinder x={4.1} y={y} z={1.16} r={0.08} h={0.3} color={index % 2 ? "#d9583c" : "#3b7dd8"} />
        </g>
      ))}
    </>
  );
}

export function MeetingTable() {
  const seats = [5.5, 6.7, 7.9];
  return (
    <>
      <Disc x={6.9} y={9} r={2.9} fill="#f1b9a0" opacity={0.6} />
      <Box x={5.2} y={6.3} w={0.12} d={0.12} h={2.5} color="#8b8496" />
      <Box x={8.4} y={6.3} w={0.12} d={0.12} h={2.5} color="#8b8496" />
      <Box x={5} y={6.3} z={0.9} w={3.7} d={0.12} h={1.7} color="#ffffff" />
      <g fill="none" strokeWidth="4" strokeLinecap="round">
        <polyline points={points([5.4, 6.42, 1.2], [6, 6.42, 1.7], [6.6, 6.42, 1.45], [7.4, 6.42, 2.2])} stroke="#e0633f" />
        <polyline points={points([7.4, 6.42, 1.3], [8.3, 6.42, 1.3])} stroke="#3b7dd8" />
      </g>
      {seats.map((x) => (
        <Box key={x} x={x} y={7.5} w={0.7} d={0.6} h={1.1} color="#e88a4c" />
      ))}
      <Box x={5.6} y={8.6} w={2.7} d={0.8} h={0.8} color="#8d5430" />
      <Box x={5.1} y={8.2} z={0.8} w={3.7} d={1.6} h={0.16} color="#c98247" />
      <Box x={6.1} y={8.6} z={0.96} w={0.6} d={0.45} h={0.04} color="#ffffff" />
      <Box x={7.4} y={8.9} z={0.96} w={0.6} d={0.45} h={0.04} color="#ffffff" />
      {seats.map((x) => (
        <Box key={x} x={x} y={10.1} w={0.7} d={0.6} h={0.75} color="#e88a4c" />
      ))}
    </>
  );
}

export function Elevator() {
  const front = 17.2;
  return (
    <>
      <Box x={1.6} y={15.2} w={2.6} d={2} h={3.1} color="#e6dcd6" />
      <polygon points={points([1.95, front, 0], [3.85, front, 0], [3.85, front, 2.4], [1.95, front, 2.4])} fill="#8d8798" />
      <polygon points={points([2.05, front, 0], [2.87, front, 0], [2.87, front, 2.3], [2.05, front, 2.3])} fill="#c9c4d0" />
      <polygon points={points([2.93, front, 0], [3.75, front, 0], [3.75, front, 2.3], [2.93, front, 2.3])} fill="#bab4c4" />
    </>
  );
}

function BossDesk() {
  return (
    <>
      <Box x={BOSS.x + 0.5} y={BOSS.y - 1} w={1.1} d={0.3} h={2.1} color="#5b331b" />
      <Seated x={BOSS.x + 1} y={BOSS.y - 0.35} character="boss" shirt="#2f3550" />
      <Box x={BOSS.x} y={BOSS.y} w={2.6} d={1.2} h={1} color="#a5673a" />
      <Box x={BOSS.x - 0.1} y={BOSS.y - 0.05} z={1} w={2.8} d={1.35} h={0.12} color="#c98247" />
      <Box x={BOSS.x + 0.6} y={BOSS.y + 0.65} z={1.12} w={1.1} d={0.07} h={0.65} color="#e8e4ee" />
    </>
  );
}

function Workshop({ dimmed }: { dimmed: boolean }) {
  return (
    <g opacity={dimmed ? 0.25 : 1} className="transition-opacity">
      <RoomFloor x={0} y={FRONT_Y} w={10} color={WORKSHOP.color} />
      <Moved x={0} y={FRONT_Y + 0.1}>
        <Bookcase x={0.8} />
      </Moved>
      <Sign x={4.8} y={19.7} w={3} label={WORKSHOP.label} color={WORKSHOP.color} />
      {WORKSHOP.desks.map((desk) => (
        <Workstation key={desk.x} x={desk.x} y={desk.y} color={WORKSHOP.color} laptop={shade(WORKSHOP.color, 25)} />
      ))}
    </g>
  );
}

function TeamZone({ team, dimmed, children }: { team: Team; dimmed: boolean; children?: ReactNode }) {
  return (
    <g opacity={dimmed ? 0.25 : 1} className="transition-opacity">
      {children}
      {team.employees.map((employee) => (
        <Workstation
          key={employee.role}
          x={employee.x}
          y={employee.y}
          character={employee.character}
          color={team.color}
          laptop={shade(team.color, 25)}
        />
      ))}
    </g>
  );
}

export function OfficeScene({ activeTeam }: { activeTeam: TeamId | null }) {
  const [analysis, consulting, operations, lobby, development] = TEAMS;
  const isDimmed = (team: Team) => activeTeam !== null && activeTeam !== team.id;

  return (
    <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <linearGradient id="office-floor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbd3a2" />
          <stop offset="1" stopColor="#f0a868" />
        </linearGradient>
      </defs>
      <Floor />
      <Railing />

      {/* 뒷줄: 휴게실, 분석실, 개발실 */}
      <RoomFloor x={0} y={0} w={10} color="#7fa8c9" />
      <Plant x={0.9} y={0.9} size={1.2} />
      <Cafe />
      <Lounge />
      <Partition x={10} y={0} />
      <TeamZone team={analysis} dimmed={isDimmed(analysis)}>
        <RoomFloor x={10} y={0} w={11} color={analysis.color} />
        <Sign x={14.5} y={0.5} w={3} label={analysis.label} color={analysis.color} />
      </TeamZone>
      <Partition x={21} y={0} />
      <TeamZone team={development} dimmed={isDimmed(development)}>
        <RoomFloor x={21} y={0} w={20} color={development.color} />
        <Sign x={32.4} y={0.5} w={3} label={development.label} color={development.color} />
      </TeamZone>
      <LobbyPartitions y={LOBBY_Y} edges={[0, 10, 21, FLOOR_X]} />

      {/* 가운데: 로비 */}
      <RoomFloor x={0} y={LOBBY_Y} w={FLOOR_X} d={FRONT_Y - LOBBY_Y} color={lobby.color} />
      <Moved x={-1.1} y={-2.6}>
        <Elevator />
      </Moved>
      <Moved x={5} y={1.9}>
        <GameZone />
      </Moved>
      <TeamZone team={lobby} dimmed={isDimmed(lobby)}>
        <Disc x={18.6} y={14} r={3.2} fill="#cdb2ea" opacity={0.65} />
        <Sign x={13} y={13} w={2.8} label={lobby.label} color={lobby.color} />
      </TeamZone>
      <Moved x={21.5} y={5.9}>
        <MeetingTable />
      </Moved>
      <Plant x={35.5} y={11.4} size={1.2} />
      <Plant x={39.7} y={17.4} size={1.2} />
      <LobbyPartitions y={FRONT_Y} edges={[0, 10, 20, 30, FLOOR_X]} />

      {/* 앞줄: 작업장, 상담실, 운영실, 대표실 */}
      <Workshop dimmed={activeTeam !== null} />
      <Partition x={10} y={FRONT_Y} />
      <TeamZone team={consulting} dimmed={isDimmed(consulting)}>
        <RoomFloor x={10} y={FRONT_Y} w={10} color={consulting.color} />
        <Sign x={13.5} y={19.7} w={3} label={consulting.label} color={consulting.color} />
      </TeamZone>
      <Partition x={20} y={FRONT_Y} />
      <TeamZone team={operations} dimmed={isDimmed(operations)}>
        <RoomFloor x={20} y={FRONT_Y} w={10} color={operations.color} />
        <Sign x={23.6} y={19.7} w={2.8} label={operations.label} color={operations.color} />
      </TeamZone>
      <Plant x={28.7} y={26.7} />
      <Partition x={30} y={FRONT_Y} />
      <RoomFloor x={30} y={FRONT_Y} w={11} color="#d9a441" />
      <Sign x={34} y={19.7} w={3} label="대표실" color="#2f3550" />
      <BossDesk />
      <Plant x={39.7} y={26.7} size={1.2} />
    </svg>
  );
}

// 창밖 노을 진 도시. 건물 높이와 불빛은 번호로 계산해 늘 같은 모양이다.
export function Skyline() {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="office-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d6bb8" />
          <stop offset=".3" stopColor="#e58fa6" />
          <stop offset=".5" stopColor="#ffc18a" />
          <stop offset="1" stopColor="#b7a3d6" />
        </linearGradient>
        <linearGradient id="office-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b7a3d6" stopOpacity="0" />
          <stop offset="1" stopColor="#b7a3d6" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#office-sky)" />
      <circle cx="1290" cy="170" r="150" fill="#ffd9a0" opacity=".35" />
      <circle cx="1290" cy="170" r="62" fill="#fff0c4" />
      {[
        { count: 27, step: 62, width: 50, base: 170, range: 9, color: "#a77bb0" },
        { count: 21, step: 80, width: 58, base: 90, range: 7, color: "#6d5a9c" },
      ].map((layer, layerIndex) => (
        <g key={layer.color}>
          {Array.from({ length: layer.count }, (_, index) => {
            const x = index * layer.step - 20;
            const height = layer.base + ((index * 5 + 3) % layer.range) * 26;
            const top = 480 - height;
            return (
              <g key={index}>
                <rect x={x} y={top} width={layer.width} height={height + 60} fill={layer.color} />
                {Array.from({ length: 12 }, (_, light) =>
                  (light * 7 + index * 3 + layerIndex) % 5 < 2 ? (
                    <rect
                      key={light}
                      x={x + 9 + (light % 3) * 14}
                      y={top + 14 + Math.floor(light / 3) * 24}
                      width="6"
                      height="10"
                      fill="#ffdf9e"
                      opacity=".85"
                    />
                  ) : null,
                )}
              </g>
            );
          })}
        </g>
      ))}
      <rect y="330" width="1600" height="215" fill="url(#office-haze)" />
      <rect y="540" width="1600" height="360" fill="#b7a3d6" />
    </svg>
  );
}
