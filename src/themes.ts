export interface KpTheme {
  id: number;
  name: string;
  bg: string;
  panel: string;
  elevated: string;
  text: string;
  muted: string;
  accent: string;
  dim: string;
  isLight?: boolean;
}

// KPlayer TV v0.0.1 — Flix Signature Themes (Cinema, Glass, Midnight, Minimal) + Extra Palettes
export const KP_THEMES: KpTheme[] = [
  {
    id: 0,
    name: 'Cinema (Flix)',
    bg: 'rgb(8, 12, 18)',
    panel: 'rgb(16, 21, 29)',
    elevated: 'rgb(26, 33, 44)',
    text: 'rgb(245, 247, 250)',
    muted: 'rgb(160, 168, 180)',
    accent: 'rgb(229, 9, 20)',
    dim: 'rgb(112, 122, 136)',
  },
  {
    id: 1,
    name: 'Glass (Apple TV)',
    bg: 'rgb(14, 18, 26)',
    panel: 'rgb(28, 34, 46)',
    elevated: 'rgb(44, 52, 68)',
    text: 'rgb(245, 245, 247)',
    muted: 'rgb(186, 194, 208)',
    accent: 'rgb(142, 197, 255)',
    dim: 'rgb(138, 148, 166)',
  },
  {
    id: 2,
    name: 'Midnight (Violeta)',
    bg: 'rgb(14, 9, 28)',
    panel: 'rgb(24, 16, 48)',
    elevated: 'rgb(38, 26, 72)',
    text: 'rgb(246, 243, 255)',
    muted: 'rgb(182, 170, 214)',
    accent: 'rgb(139, 92, 246)',
    dim: 'rgb(138, 122, 174)',
  },
  {
    id: 3,
    name: 'Minimal (Monocromático)',
    bg: 'rgb(11, 12, 14)',
    panel: 'rgb(20, 22, 25)',
    elevated: 'rgb(32, 34, 39)',
    text: 'rgb(242, 244, 247)',
    muted: 'rgb(168, 172, 180)',
    accent: 'rgb(229, 231, 235)',
    dim: 'rgb(122, 126, 134)',
  },
  {
    id: 4,
    name: 'Google TV Obsidiana',
    bg: 'rgb(14, 16, 20)',
    panel: 'rgb(22, 25, 31)',
    elevated: 'rgb(34, 39, 48)',
    text: 'rgb(238, 240, 244)',
    muted: 'rgb(154, 160, 166)',
    accent: 'rgb(138, 180, 248)',
    dim: 'rgb(122, 128, 138)',
  },
  {
    id: 5,
    name: 'Branco e preto',
    bg: 'rgb(246, 247, 249)',
    panel: 'rgb(234, 236, 240)',
    elevated: 'rgb(220, 223, 229)',
    text: 'rgb(18, 20, 24)',
    muted: 'rgb(68, 74, 84)',
    accent: 'rgb(20, 24, 30)',
    dim: 'rgb(96, 102, 114)',
    isLight: true,
  },
  {
    id: 6,
    name: 'Preto e dourado',
    bg: 'rgb(15, 13, 10)',
    panel: 'rgb(25, 21, 15)',
    elevated: 'rgb(39, 33, 22)',
    text: 'rgb(255, 250, 235)',
    muted: 'rgb(198, 186, 156)',
    accent: 'rgb(245, 183, 49)',
    dim: 'rgb(148, 136, 108)',
  },
  {
    id: 7,
    name: 'Oceano Profundo',
    bg: 'rgb(7, 19, 32)',
    panel: 'rgb(12, 31, 52)',
    elevated: 'rgb(20, 46, 74)',
    text: 'rgb(240, 249, 255)',
    muted: 'rgb(158, 192, 220)',
    accent: 'rgb(56, 189, 248)',
    dim: 'rgb(114, 150, 180)',
  },
];
