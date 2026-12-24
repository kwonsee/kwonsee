// 픽셀 캐릭터: 글자 한 개가 픽셀 한 칸이다. 라운지와 페르소나 관리 화면이 함께 쓴다.
// P 바지, F 신발,
// O 외곽선, H 머리카락, S 피부, E 눈, B 볼, M 입, A 모자·로봇 몸체, Y 장식, K 로봇 화면, C 옷, D 옷 그늘, W 옷깃

const FACE = [
  "..OHSSSSSSSSHO..",
  "..OHSSSSSSSSHO..",
  "..OSSESSSSESSO..",
  "..OSSESSSSESSO..",
  "..OSBSSSSSSBSO..",
  "...OSSSMMSSSO...",
  "....OSSSSSSO....",
];

const HAIR_TOP = ["....OOOOOOOO....", "...OHHHHHHHHO...", "..OHHHHHHHHHHO..", "..OHHHHHHHHHHO..", "..OHHSHHHSHHHO.."];

const HEADS = {
  short: [...HAIR_TOP, ...FACE],
  long: [
    ...HAIR_TOP,
    ".OHHSSSSSSSSHHO.",
    ".OHHSSSSSSSSHHO.",
    ".OHSSESSSSESSHO.",
    ".OHSSESSSSESSHO.",
    ".OHSBSSSSSSBSHO.",
    ".OHHSSSMMSSSHHO.",
    ".OHHHSSSSSSHHHO.",
  ],
  bun: ["......OOOO......", ".....OHHHHO.....", "...OOHHHHHHOO...", "..OHHHHHHHHHHO..", "..OHHHHSSHHHHO..", ...FACE],
  cap: ["....OOOOOOOO....", "...OAAAAAAAAO...", "..OAAAAYYAAAAO..", "..OAAAAYYAAAAO..", ".OOOOOOOOOOOOOO.", ...FACE],
  hood: [
    "....OOOOOOOO....",
    "...OAAAAAAAAO...",
    "..OAAAAAAAAAAO..",
    ".OAAAAAYYAAAAAO.",
    ".OAAHHHYYHHHAAO.",
    ".OAHHSSSSSSHHAO.",
    ".OAHSSSSSSSSHAO.",
    ".OASSESSSSESSAO.",
    ".OASSESSSSESSAO.",
    ".OASBSSSSSSBSAO.",
    ".OAASSSMMSSSAAO.",
    ".OAAASSSSSSAAAO.",
  ],
  robot: [
    ".......YY.......",
    ".......OO.......",
    "..OOOOOOOOOOOO..",
    "..OAAAAAAAAAAO..",
    "..OAOOOOOOOOAO..",
    ".OOAOKKKKKKOAOO.",
    ".OAAOKYKKYKOAAO.",
    ".OAAOKYKKYKOAAO.",
    ".OOAOKKKKKKOAOO.",
    "..OAOKYYYYKOAO..",
    "..OAOOOOOOOOAO..",
    "..OOOOOOOOOOOO..",
  ],
};

const BODY = [
  "...OOCCSSCCOO...",
  "..OCCCCWWCCCCO..",
  "..OCCCCCCCCCCO..",
  "..OCDCCCCCCDCO..",
  "..OSDCCCCCCDSO..",
  "..OODCCCCCCDOO..",
];

// 온몸을 그릴 때 쓰는 몸통·팔·다리. 팔다리는 따로 움직이도록 나눠 둔다.
const TORSO = ["....OCCSSCCO....", "....OCCWWCCO....", ...Array<string>(4).fill("....OCCCCCCO....")];
const LEFT_ARM = ["OCC", "OCD", "OCD", "OSO", ".O."];
const RIGHT_ARM = ["CCO", "DCO", "DCO", "OSO", ".O."];
const SIDE_ARM = ["OCCO", "OCDO", "OCDO", "OSSO", ".OO."];
const LEG = ["OPPO", "OPPO", "OPPO", "OFFO", "OOOO"];
const SITTING_LEGS = ["...OPPPPPPPPO...", "...OPPPOOPPPO...", "....OOO..OOO...."];

// 안경 픽셀 [가로, 세로]
const GLASSES = [6, 9].flatMap((y) => [4, 5, 6, 9, 10, 11].map((x) => [x, y])).concat(
  [7, 8].flatMap((y) => [4, 6, 9, 11].map((x) => [x, y])),
  [[7, 7], [8, 7]],
);

type Look = { head: keyof typeof HEADS; hair: string; skin: string; accent?: string; glasses?: boolean };

export const LOOKS = {
  titanic: { head: "cap", hair: "#8a5a34", skin: "#f6cfa8", accent: "#f7f4ee" },
  feature: { head: "bun", hair: "#c2562e", skin: "#fbdcbc", glasses: true },
  cctv: { head: "short", hair: "#2f2a35", skin: "#e8b48a", glasses: true },
  map: { head: "long", hair: "#6b4226", skin: "#f6cfa8" },
  persona: { head: "hood", hair: "#3a2748", skin: "#fbdcbc", accent: "#7a4fc0" },
  chatbot: { head: "robot", hair: "#9fb3c8", skin: "#9fb3c8", accent: "#c9d6e4" },
  mail: { head: "cap", hair: "#3b2a20", skin: "#e8b48a", accent: "#5d9446" },
  guide: { head: "long", hair: "#e0a83e", skin: "#fbdcbc" },
  boss: { head: "short", hair: "#4a2f22", skin: "#f6cfa8" },
  // 라운지 개발실 직원
  architect: { head: "short", hair: "#8d97a8", skin: "#f6cfa8", glasses: true },
  dba: { head: "bun", hair: "#2f2a35", skin: "#fbdcbc" },
  developer: { head: "hood", hair: "#4a2f22", skin: "#e8b48a", accent: "#2f7f8f" },
  operator: { head: "cap", hair: "#2f2a35", skin: "#fbdcbc", accent: "#3b5fa8" },
  publisher: { head: "long", hair: "#d9708f", skin: "#fbdcbc" },
  devops: { head: "short", hair: "#c9702e", skin: "#e8b48a" },
} satisfies Record<string, Look>;

export type CharacterId = keyof typeof LOOKS;

export const SPRITE_WIDTH = 16;
export const SPRITE_HEIGHT = 18;

function paletteOf(look: Look, shirt: string): Record<string, string> {
  return {
    O: "#2b1d2e",
    H: look.hair,
    S: look.skin,
    E: "#2b1d2e",
    B: "#f29b8a",
    M: "#b5503f",
    A: look.accent ?? shirt,
    Y: "#ffd34d",
    K: "#23384f",
    C: shirt,
    D: `color-mix(in oklab, ${shirt}, #1c1020 28%)`,
    W: "#ffffff",
    P: "#3f4a66",
    F: "#f4efe6",
  };
}

// 같은 색이 이어진 칸은 사각형 하나로 합친다.
function Cells({ rows, colors, x = 0, y = 0 }: { rows: string[]; colors: Record<string, string>; x?: number; y?: number }) {
  return rows.flatMap((row, rowIndex) =>
    [...row.matchAll(/([A-Z])\1*/g)].map((run) => (
      <rect key={`${run.index}-${rowIndex}`} x={x + run.index} y={y + rowIndex} width={run[0].length} height="1" fill={colors[run[1]]} />
    )),
  );
}

function Glasses({ shift = 0 }: { shift?: number }) {
  return GLASSES.map(([x, y]) => <rect key={`${x}-${y}`} x={x + shift} y={y} width="1" height="1" fill="#3d4a66" />);
}

// 한 칸이 1인 <g> 를 그린다. 크기와 위치는 부르는 쪽에서 정한다.
export function PixelCharacter({ character, shirt }: { character: CharacterId; shirt: string }) {
  const look: Look = LOOKS[character];
  return (
    <g shapeRendering="crispEdges">
      <Cells rows={[...HEADS[look.head], ...BODY]} colors={paletteOf(look, shirt)} />
      {look.glasses && <Glasses />}
    </g>
  );
}

export type Facing = "down" | "up" | "left" | "right";
export type Pose = "stand" | "walk" | "sit" | "type";

// 보는 방향에 맞춰 얼굴을 바꾼다. 옆은 눈을 한 칸 옮기고, 뒤는 얼굴을 머리카락이나 모자로 덮는다.
function headRows(head: Look["head"], facing: Facing): string[] {
  const rows = HEADS[head];
  if (facing === "left") return rows.map((row) => row.replace(/SE/g, "ES").replace(/KY(?=K)/g, "YK"));
  if (facing === "right") return rows.map((row) => row.replace(/ES/g, "SE").replace(/(?<=K)YK/g, "KY"));
  if (facing === "down") return rows;
  if (head === "robot") return rows.map((row, y) => (y < 2 ? row : row.replace(/[KY]/g, "A")));
  if (head === "hood") return rows.map((row) => row.replace(/[HSEBMY]/g, "A"));
  return rows.map((row) => row.replace(/[SEBM]/g, "H").replace(/Y/g, "A"));
}

const STEP = "animate-[workshop-step_.4s_ease-in-out_infinite]";
const SWING = "origin-top [transform-box:fill-box] animate-[workshop-swing_.5s_ease-in-out_infinite]";
const STEP_LATE = `${STEP} [animation-delay:-.2s]`;
const SWING_LATE = `${SWING} [animation-delay:-.25s]`;

type PixelPersonProps = { character: CharacterId; shirt: string; pose: Pose; facing: Facing; showLegs?: boolean };

// 온몸 캐릭터: 가로 가운데와 발끝(다리를 숨기면 허리)이 원점이다. 걸을 때는 팔다리가 번갈아 움직인다.
export function PixelPerson({ character, shirt, pose, facing, showLegs = true }: PixelPersonProps) {
  const look: Look = LOOKS[character];
  const colors = paletteOf(look, shirt);
  const walking = pose === "walk";
  const isSide = facing === "left" || facing === "right";
  const legRows = !showLegs ? 0 : pose === "sit" ? SITTING_LEGS.length : LEG.length;
  const [early, late] = !walking ? [undefined, undefined] : isSide ? [SWING, SWING_LATE] : [STEP, STEP_LATE];

  return (
    <g transform={`translate(${-SPRITE_WIDTH / 2} ${-SPRITE_HEIGHT - legRows})`} shapeRendering="crispEdges">
      {showLegs && pose === "sit" && <Cells rows={SITTING_LEGS} colors={colors} y={SPRITE_HEIGHT} />}
      {showLegs && pose !== "sit" && (
        <>
          <g className={early}>
            <Cells rows={LEG} colors={colors} x={isSide ? 6 : 4} y={SPRITE_HEIGHT} />
          </g>
          <g className={late}>
            <Cells rows={LEG} colors={colors} x={isSide ? 6 : 8} y={SPRITE_HEIGHT} />
          </g>
        </>
      )}
      <Cells rows={facing === "up" ? TORSO.map((row) => row.replace(/W/g, "C")) : TORSO} colors={colors} y={12} />
      {isSide ? (
        <g className={late}>
          <Cells rows={SIDE_ARM} colors={colors} x={6} y={13} />
        </g>
      ) : (
        <>
          <g className={late}>
            <Cells rows={LEFT_ARM} colors={colors} x={2} y={13} />
          </g>
          <g className={early}>
            <Cells rows={RIGHT_ARM} colors={colors} x={11} y={13} />
          </g>
        </>
      )}
      <Cells rows={headRows(look.head, facing)} colors={colors} />
      {look.glasses && facing !== "up" && <Glasses shift={facing === "left" ? -1 : facing === "right" ? 1 : 0} />}
    </g>
  );
}
