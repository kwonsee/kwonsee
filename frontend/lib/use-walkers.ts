// 작업장 캐릭터 움직임: 접속한 팀원을 목표 위치까지 매 프레임 조금씩 걷게 한다.
// 의자·소파를 누르거나 그 앞에서 멈추면 앉고, 자기 자리에 닿으면 앉아서 타자를 친다.
// 내 캐릭터는 방향키(WASD)와 바닥 클릭으로, 다른 팀원은 백엔드가 알려 준 위치로 움직인다.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Facing, Pose } from "@/components/pixel-character";
import type { WorkspaceMember } from "@/components/workshop-scene";
import { useWorkshopStore, type Point } from "@/stores/workshop-store";

// layer: 몇 번째 책상 줄보다 앞에 있는지, away: 자리를 떠나 있는지
export type WalkerView = { layer: number; away: boolean; pose: Pose; facing: Facing; spot: Spot | null };
// 앉을 수 있는 곳. 앉은 캐릭터의 아래쪽 끝 좌표이고, 식탁이나 의자에 가리면 다리를 그리지 않는다.
export type Spot = Point & { facing: Facing; showLegs: boolean };
type Views = Record<number, WalkerView>;
type Options = {
  members: WorkspaceMember[];
  arrivedIds: number[];
  seatOf: (member: WorkspaceMember) => Point | null;
  spots: Spot[];
  entrance: Point;
  bounds: { left: number; top: number; right: number; bottom: number };
  // 책상 줄마다 책상 앞쪽 끝의 y (위에서부터)
  deskLines: number[];
};

const SPEED = 220;
// 의자를 누른 것으로 볼 거리와, 방향키를 뗐을 때 저절로 앉을 거리
const CLICK_REACH = 45;
const SIT_REACH = 28;
// 누른 자리에 이미 누가 앉아 있을 때 옆자리를 찾을 거리
const NEIGHBOR_REACH = 100;
const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function facingOf(from: Point, to: Point): Facing {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy) * 0.9) return dx < 0 ? "left" : "right";
  return dy < 0 ? "up" : "down";
}

// 다른 팀원이 앉아 있지 않은 자리 가운데 가장 가까운 곳
function findSpot({ spots, members }: Options, point: Point, reach: number): Spot | null {
  const free = spots.filter(
    (spot) => !members.some((member) => !member.is_me && member.is_online && member.x === spot.x && member.y === spot.y),
  );
  const [nearest] = free.sort((a, b) => distance(a, point) - distance(b, point));
  return nearest && distance(nearest, point) <= reach ? nearest : null;
}

// 누른 곳에 의자가 있으면 그 자리, 누가 앉아 있으면 옆 빈자리를 돌려준다.
function findClickedSpot(options: Options, point: Point): Spot | null {
  if (!options.spots.some((spot) => distance(spot, point) <= CLICK_REACH)) return null;
  return findSpot(options, point, CLICK_REACH) ?? findSpot(options, point, NEIGHBOR_REACH);
}

function moveToward(from: Point, to: Point, length: number): Point {
  const gap = distance(from, to);
  if (gap <= length) return to;
  return { x: from.x + ((to.x - from.x) / gap) * length, y: from.y + ((to.y - from.y) / gap) * length };
}

export function useWalkers(options: Options) {
  const [views, setViews] = useState<Views>({});
  const optionsRef = useRef(options);
  const positions = useRef(new Map<number, Point>());
  const nodes = useRef(new Map<number, SVGGElement>());
  // 내가 가려는 곳. "seat" 은 내 자리, "keys" 는 방향키로 걷는 중, null 은 제자리다.
  const goal = useRef<Point | "seat" | "keys" | null>("seat");

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const pressed = new Set<string>();
    const isTyping = (target: EventTarget | null) =>
      target instanceof Element && target.closest("input, textarea, select, [role=dialog], [role=menu]") !== null;

    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.code in KEYS) || event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      if (!optionsRef.current.members.some((member) => member.is_me && member.is_online)) return;
      event.preventDefault();
      pressed.add(event.code);
    }
    const handleKeyUp = (event: KeyboardEvent) => pressed.delete(event.code);
    const handleBlur = () => pressed.clear();

    function moveMe(from: Point, seat: Point, seconds: number): Point {
      const { bounds } = optionsRef.current;
      let dx = 0;
      let dy = 0;
      for (const code of pressed) {
        dx += KEYS[code][0];
        dy += KEYS[code][1];
      }
      if (dx || dy) {
        goal.current = "keys";
        const step = (SPEED * seconds) / Math.hypot(dx, dy);
        return {
          x: clamp(from.x + dx * step, bounds.left, bounds.right),
          y: clamp(from.y + dy * step, bounds.top, bounds.bottom),
        };
      }
      if (goal.current === "keys") {
        goal.current = distance(from, seat) <= SIT_REACH ? "seat" : findSpot(optionsRef.current, from, SIT_REACH);
      }
      if (goal.current === null) return from;
      return moveToward(from, goal.current === "seat" ? seat : goal.current, SPEED * seconds);
    }

    let current: Views = {};
    let last = performance.now();
    let frame = 0;
    function step(now: number) {
      const seconds = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      const { members, arrivedIds, seatOf, spots, entrance, deskLines } = optionsRef.current;
      const { position, setPosition } = useWorkshopStore.getState();
      const next: Views = {};

      for (const member of members) {
        const seat = seatOf(member);
        if (!member.is_online || !seat) continue;
        const target = member.x !== null && member.y !== null ? { x: member.x, y: member.y } : seat;
        let from = positions.current.get(member.id);
        if (!from) {
          from = arrivedIds.includes(member.id) ? entrance : member.is_me ? (position ?? seat) : target;
          if (member.is_me) goal.current = arrivedIds.includes(member.id) || !position ? "seat" : null;
        }
        // 다른 팀원은 멀리 있어도 다음 소식이 오기 전에 도착하도록 더 빨리 걷는다.
        const gap = distance(from, target);
        const to = member.is_me ? moveMe(from, seat, seconds) : moveToward(from, target, Math.max(SPEED, gap / 2) * seconds);
        positions.current.set(member.id, to);

        const walking = to.x !== from.x || to.y !== from.y;
        const away = distance(to, seat) > 1;
        const spot = walking ? null : (spots.find((item) => distance(item, to) < 1) ?? null);
        const pose = walking ? "walk" : !away ? "type" : spot ? "sit" : "stand";
        const facing = walking ? facingOf(from, to) : !away ? "down" : (spot?.facing ?? current[member.id]?.facing ?? "down");
        const bob = walking ? Math.abs(Math.sin(now / 130)) * 3 : 0;
        nodes.current.get(member.id)?.setAttribute("transform", `translate(${to.x} ${to.y - bob})`);
        next[member.id] = { layer: deskLines.filter((line) => to.y > line).length, away, pose, facing, spot };

        if (member.is_me) {
          const reported = away ? { x: Math.round(to.x), y: Math.round(to.y) } : null;
          if (reported?.x !== position?.x || reported?.y !== position?.y) setPosition(reported);
        }
      }

      for (const id of positions.current.keys()) if (!(id in next)) positions.current.delete(id);
      const ids = Object.keys(next);
      const changed =
        ids.length !== Object.keys(current).length ||
        ids.some((id) => {
          const [a, b] = [next[+id], current[+id]];
          return !b || a.layer !== b.layer || a.away !== b.away || a.pose !== b.pose || a.facing !== b.facing || a.spot !== b.spot;
        });
      if (changed) {
        current = next;
        setViews(next);
      }
      frame = requestAnimationFrame(step);
    }

    frame = requestAnimationFrame(step);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  const attach = useCallback((id: number, node: SVGGElement | null) => {
    if (!node) {
      nodes.current.delete(id);
      return;
    }
    nodes.current.set(id, node);
    const position = positions.current.get(id);
    if (position) node.setAttribute("transform", `translate(${position.x} ${position.y})`);
  }, []);

  const walkTo = useCallback((target: Point | "seat") => {
    const { bounds } = optionsRef.current;
    goal.current =
      target === "seat"
        ? target
        : (findClickedSpot(optionsRef.current, { x: target.x, y: target.y + 20 }) ?? {
            x: clamp(target.x, bounds.left, bounds.right),
            y: clamp(target.y, bounds.top, bounds.bottom),
          });
  }, []);

  return { views, attach, walkTo };
}
