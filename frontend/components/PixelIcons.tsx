import type { SVGProps } from "react";

/**
 * Ikon pixel-art.
 *
 * Tiap ikon digambar sebagai peta karakter pada grid kecil — "#" berarti
 * piksel menyala. Renderer mengubah tiap sel jadi satu <rect> sehingga
 * bentuknya benar-benar piksel, bukan vektor yang dihaluskan.
 *
 * Semua ikon dekoratif: aria-hidden, tidak bisa difokus, tidak menangkap klik.
 * Makna tetap disampaikan lewat teks di sebelahnya.
 */

export const ICON = {
  bean: [
    "...####...",
    "..######..",
    ".########.",
    "###.##.###",
    "###.##.###",
    "###.##.###",
    "###.##.###",
    ".########.",
    "..######..",
    "...####...",
  ],
  cup: [
    "....#..#....",
    "...#.#..#...",
    "..#..#..#...",
    "............",
    ".##########.",
    ".#........#.",
    ".#........#.",
    ".#........#.",
    "..########..",
    "...######...",
  ],
  droplet: [
    "...##...",
    "..####..",
    ".######.",
    "########",
    "########",
    "########",
    ".######.",
    "..####..",
  ],
  smoke: [
    "............",
    "...#....#...",
    "....#....#..",
    "...#....#...",
    "............",
    ".#########..",
    ".#########..",
    ".####...##..",
    ".####...##..",
    ".#########..",
  ],
  laptop: [
    "............",
    "..########..",
    "..#......#..",
    "..#......#..",
    "..#......#..",
    "..########..",
    "############",
    ".##########.",
    "..########..",
  ],
  moon: [
    "..####....",
    ".###...#..",
    "##....##..",
    "##....##..",
    "##........",
    "##........",
    ".###......",
    "..####....",
  ],
  pin: [
    "...####...",
    "..######..",
    ".###..###.",
    ".###..###.",
    "..######..",
    "...####...",
    "....##....",
    "....##....",
    "....##....",
    "....##....",
  ],
  arrowRight: [
    "..........",
    "......##..",
    "........##",
    "##########",
    "##########",
    "........##",
    "......##..",
    "..........",
  ],
  arrowUpRight: [
    "......####",
    "......####",
    "....##..##",
    "..##....##",
    "##......##",
    "##........",
  ],
  best: [
    "....##....",
    "...####...",
    "..######..",
    ".########.",
    "##########",
    ".########.",
    "..######..",
    "...####...",
    "....##....",
  ],
  plus: [
    "....##....",
    "....##....",
    "....##....",
    "##########",
    "##########",
    "....##....",
    "....##....",
    "....##....",
  ],
  sparkle: [
    "...##...",
    "...##...",
    ".#.##.#.",
    "########",
    "########",
    ".#.##.#.",
    "...##...",
    "...##...",
  ],
  instagram: [
    "############",
    "#..........#",
    "#..######..#",
    "#.##....##.#",
    "#.##....##.#",
    "#.##....##.#",
    "#..######..#",
    "#..........#",
    "############",
  ],
  bag: [
    "....####....",
    "...#....#...",
    "...#....#...",
    "..########..",
    ".##......##.",
    ".##......##.",
    ".##......##.",
    ".##########.",
    ".##########.",
    "..########..",
  ],
  leaf: [
    "......##..",
    "....####..",
    "..######..",
    ".########.",
    "..######..",
    "...####...",
    "....##....",
    "....##....",
  ],
} as const;

export type IconName = keyof typeof ICON;

type PixelArtProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  rows: readonly string[];
};

/** Mengubah peta karakter jadi piksel sungguhan. */
export function PixelArt({ rows, ...rest }: PixelArtProps) {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 1);
  const height = rows.length;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {rows.flatMap((row, y) =>
        Array.from(row).map((cell, x) =>
          cell === "#" ? (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
          ) : null,
        ),
      )}
    </svg>
  );
}

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  name: IconName;
};

export function PixelIcon({ name, ...rest }: IconProps) {
  return <PixelArt rows={ICON[name]} {...rest} />;
}
