interface AwsLogoProps {
  width?: number;
  /** Colour of the "aws" lettering. The orange smile is always the same. */
  textColor?: string;
}

const VIEWBOX_WIDTH = 44;
const VIEWBOX_HEIGHT = 26;

export default function AwsLogo({ width = VIEWBOX_WIDTH, textColor = "#fff" }: AwsLogoProps) {
  const height = Math.round((width * VIEWBOX_HEIGHT) / VIEWBOX_WIDTH);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`} aria-label="AWS">
      <text x="2" y="15" fill={textColor} fontFamily="Arial, sans-serif" fontWeight="700" fontSize="17">
        aws
      </text>
      <path d="M3 19c10 5 24 4 33-2" stroke="#ff9900" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path
        d="M33 14l4 3-5 1.5"
        stroke="#ff9900"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
