// Small inline icons (no icon package needed).

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };

export function CopyIcon() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" {...stroke}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" {...stroke} strokeWidth="2.5">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function DownloadIcon() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" {...stroke}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </svg>
  );
}

export function ChevronIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" {...stroke} strokeWidth="2.4">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

// File icon with a coloured label, e.g. "W" for Word.
function FileBadge({ color, label }) {
  return (
    <svg aria-hidden="true" width="22" height="24" viewBox="0 0 22 24">
      <path d="M4 1h9l6 6v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z" fill="#fff" stroke="#c9cdd4" />
      <path d="M13 1v6h6" fill="none" stroke="#c9cdd4" />
      <rect x="0" y="11" width={label.length > 2 ? 17 : 14} height="9" rx="2" fill={color} />
      <text x={label.length > 2 ? 8.5 : 7} y="17.9" textAnchor="middle" fontSize={label.length > 2 ? 6 : 6.8} fontWeight="700" fill="#fff" fontFamily="-apple-system, Helvetica, Arial, sans-serif">{label}</text>
    </svg>
  );
}

export const FORMAT_ICONS = {
  md: () => <FileBadge color="#4b5563" label="MD" />,
  docx: () => <FileBadge color="#2b5fb4" label="W" />,
  xlsx: () => <FileBadge color="#1d7a46" label="X" />,
  pdf: () => <FileBadge color="#c8372d" label="PDF" />
};
