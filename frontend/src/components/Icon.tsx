// 16x16 icons, drawn inline so we don't need an external icon library.
const ICON_PATHS = {
  search: (
    <>
      <circle cx="7" cy="7" r="4.8" />
      <path d="M10.7 10.7L14 14" />
    </>
  ),
  close: <path d="M3 3l10 10M13 3L3 13" />,
  chevDown: <path d="M3.5 6l4.5 4.5L12.5 6" />,
  chevRight: <path d="M6 3.5l4.5 4.5L6 12.5" />,
  chevLeft: <path d="M10 3.5L5.5 8l4.5 4.5" />,
  caret: <path d="M4.5 6l3.5 4 3.5-4Z" fill="currentColor" stroke="none" />,
  sortTriangle: <path d="M4.5 5.5h7L8 10.5Z" />,
  gear: (
    <>
      <circle cx="8" cy="8" r="2" />
      <path d="M6.68 3.7L6.92 1.89H9.08L9.32 3.7L11.07 4.71L12.75 4.01L13.83 5.88L12.38 6.99V9.01L13.83 10.12L12.75 11.99L11.07 11.29L9.32 12.3L9.08 14.11H6.92L6.68 12.3L4.93 11.29L3.25 11.99L2.17 10.12L3.62 9.01V6.99L2.17 5.88L3.25 4.01L4.93 4.71Z" />
    </>
  ),
  bell: <path d="M3.5 12h9l-1.3-2V7a3.2 3.2 0 00-6.4 0v3L3.5 12zM6.5 14h3" />,
  help: (
    <>
      <circle cx="8" cy="8" r="6.2" />
      <path d="M6.1 6.3a2 2 0 112.9 1.7c-.7.4-1 .8-1 1.4M8 11.7v.3" />
    </>
  ),
  grid9: (
    <>
      <rect x="2.2" y="2.2" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="6.7" y="2.2" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="11.2" y="2.2" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="2.2" y="6.7" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="6.7" y="6.7" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="11.2" y="6.7" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="2.2" y="11.2" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="6.7" y="11.2" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="11.2" y="11.2" width="2.6" height="2.6" fill="currentColor" stroke="none" />
    </>
  ),
  sparkle: (
    <>
      <path d="M7.5 1.8l1.2 3.8 3.8 1.2-3.8 1.2-1.2 3.8-1.2-3.8-3.8-1.2 3.8-1.2z" />
      <path d="M12.8 10.5l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z" />
    </>
  ),
  terminal: (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <path d="M4.5 6.2L7 8 4.5 9.8M8 10.2h3.2" />
    </>
  ),
  sidebar: (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <path d="M6 2.5v11" />
    </>
  ),
  panelRight: (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <path d="M10 2.5v11" />
    </>
  ),
  feedbackPanel: (
    <>
      <path d="M2.5 3.5h8.5v5.5H8.5M5.5 10.5L2.5 8l3-2.5M10.5 12.5h3" />
    </>
  ),
  refresh: (
    <>
      <path d="M13 8a5 5 0 11-1.5-3.5L13 6M13 2.8V6H9.8" />
    </>
  ),
  external: (
    <>
      <path d="M10 2.5h3.5V6M13.5 2.5L7.5 8.5M12 8.5v4.5a1 1 0 01-1 1H3.5a1 1 0 01-1-1V5.5a1 1 0 011-1H8" />
    </>
  ),
  toolkit: (
    <>
      <rect x="2.2" y="3" width="11.6" height="10" rx="1.5" />
      <path d="M2.2 6.5h11.6M6 4.8h.4M8 4.8h.4" />
    </>
  ),
  mobile: (
    <>
      <rect x="4.5" y="1.8" width="7" height="12.4" rx="1.2" />
      <path d="M7.5 12h1" />
    </>
  ),
  notProtected: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M4.2 4.2l7.6 7.6" />
    </>
  ),
  success: (
    <>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M5 8.2l2 2L11 6" />
    </>
  ),
  error: (
    <>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 4.5v4M8 10.8v.5" />
    </>
  ),
  info: (
    <>
      <circle cx="8" cy="8" r="6.2" />
      <path d="M8 7.2v4M8 4.8v.4" />
    </>
  ),
  warning: <path d="M8 2l6.5 11.5h-13L8 2zM8 6.5v3M8 11.3v.4" />,
};

export type IconName = keyof typeof ICON_PATHS;

export default function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}
