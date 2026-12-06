// Ícones simples de traço (24x24). Um lugar só, usados no menu, abas e botões.
const PATHS = {
  dashboard: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 9.5v4l2.5 1.5M9.5 2.8h5" />
    </>
  ),
  book: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2.2" />
      <path d="M9 17h6" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  note: (
    <>
      <path d="M6 3.5h8l4 4v13H6z" />
      <path d="M9 12h6M9 16h6" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.2" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20.5h7M10 17h4" />
    </>
  ),
  flag: <path d="M6 21V4M6 4.5h11l-2.2 3.7L17 12H6" />,
  sliders: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M13 4.5v5M7 14.5v5" />,
  menu: <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="M9 5.5l6.5 6.5L9 18.5" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  playfill: <path d="M8 5v14l11-7z" fill="currentColor" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth="3.4" />,
  skip: (
    <>
      <path d="M6.5 6v12l8-6z" fill="currentColor" />
      <path d="M17.5 6v12" strokeWidth="2.4" />
    </>
  ),
  reset: <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  minus: <path d="M6 12h12" />,
  edit: <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17zM14.5 7.5l3 3" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5" />,
  flame: <path d="M12 3.5c.6 3-1.2 4.4-2.6 6C8 11.1 7 12.6 7 14.6A5 5 0 0 0 12 19.5a5 5 0 0 0 5-5c0-2.3-1.2-3.7-2.2-4.9-.4 1.2-1.1 1.8-1.8 2C13.4 8.2 13.3 5.5 12 3.5z" />,
  bolt: <path d="M13 3.5L6 13.5h5l-1 7 7-10h-5z" />,
  moon: <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" />,
  back: <path d="M15 5.5L8.5 12l6.5 6.5" />,
}

export default function Icon({ name, size = 22, className, ...rest }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  )
}
