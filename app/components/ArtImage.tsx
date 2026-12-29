import { useId } from "react";
import { artCells, artColors, artSize, type Art } from "~/lib/art";

interface Props {
  art: Art;
  /** Fill the box and crop, like a photo. */ cover?: boolean;
}

/** A decorative mosaic. The event's name is always written next to it. */
export function ArtImage({ art, cover = true }: Props) {
  const { width, height } = artSize(art);
  const clip = useId();
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height="100%"
      preserveAspectRatio={cover ? "xMidYMid slice" : "xMidYMid meet"}
      aria-hidden="true"
      style={{ display: "block", background: artColors[art.bg] }}
    >
      <clipPath id={clip}>
        <rect width={width} height={height} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {artCells(art).map((c) => (
          <path key={`${c.x}-${c.y}`} transform={`translate(${c.x} ${c.y})`} d={c.d} fill={c.fill} stroke={c.fill} strokeWidth={2.5} fillRule="evenodd" />
        ))}
      </g>
    </svg>
  );
}
