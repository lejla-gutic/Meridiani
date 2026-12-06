// Preproste črtne ikone načinov igre (24 × 24), barva pride iz currentColor
const ICON_PATHS = {
  // Kartografski znak za glavno mesto: krog s piko
  capital: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  // Zložen zemljevid
  countries: (
    <>
      <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20Z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </>
  ),
  // Štoparica
  stopwatch: (
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 10v3.5l2.5 2M9.5 3h5M12 3v3" />
    </>
  ),
  // Stavbe
  towns: (
    <>
      <path d="M3 21h18M5 21V9l6-3v15M11 21V11h8v10" />
      <path d="M14 14h2M14 17h2M8 11h.01M8 14h.01M8 17h.01" />
    </>
  ),
  // Otok nad valovi
  island: (
    <>
      <path d="M5 15c1.5-3.5 4.5-5.5 7-5.5s5.5 2 7 5.5" />
      <path d="M3 19c1.5 0 2-1 3.5-1S8.5 19 10 19s2-1 3.5-1 2 1 3.5 1 2-1 3.5-1" />
    </>
  ),
  // Peščena ura za časovni izziv
  hourglass: (
    <>
      <path d="M6 3h12M6 21h12" />
      <path d="M7 3c0 4.5 5 6 5 9s-5 4.5-5 9M17 3c0 4.5-5 6-5 9s5 4.5 5 9" />
    </>
  ),
  // Kaplja vode
  lake: <path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z" />,
};

export type ModeIconName = keyof typeof ICON_PATHS;

const ModeIcon = ({ name }: { name: ModeIconName }) => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
    {ICON_PATHS[name]}
  </svg>
);

export default ModeIcon;
