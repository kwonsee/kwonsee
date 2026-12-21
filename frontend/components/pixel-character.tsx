// 픽셀 캐릭터: 글자 한 개가 픽셀 한 칸이다. 관리자 사무실과 페르소나 관리 화면이 함께 쓴다.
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
} satisfies Record<string, Look>;

export type CharacterId = keyof typeof LOOKS;

export const SPRITE_WIDTH = 16;
export const SPRITE_HEIGHT = 18;

// 한 칸이 1인 <g> 를 그린다. 크기와 위치는 부르는 쪽에서 정한다.
export function PixelCharacter({ character, shirt }: { character: CharacterId; shirt: string }) {
  const look: Look = LOOKS[character];
  const accent = look.accent ?? shirt;
  const colors: Record<string, string> = {
    O: "#2b1d2e",
    H: look.hair,
    S: look.skin,
    E: "#2b1d2e",
    B: "#f29b8a",
    M: "#b5503f",
    A: accent,
    Y: "#ffd34d",
    K: "#23384f",
    C: shirt,
    D: `color-mix(in oklab, ${shirt}, #1c1020 28%)`,
    W: "#ffffff",
  };

  return (
    <g shapeRendering="crispEdges">
      {[...HEADS[look.head], ...BODY].flatMap((row, y) =>
        // 같은 색이 이어진 칸은 사각형 하나로 합친다.
        [...row.matchAll(/([A-Z])\1*/g)].map((run) => (
          <rect key={`${run.index}-${y}`} x={run.index} y={y} width={run[0].length} height="1" fill={colors[run[1]]} />
        )),
      )}
      {look.glasses && GLASSES.map(([x, y]) => <rect key={`g${x}-${y}`} x={x} y={y} width="1" height="1" fill="#3d4a66" />)}
    </g>
  );
}
