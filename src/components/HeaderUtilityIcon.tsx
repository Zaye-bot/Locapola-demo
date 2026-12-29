type HeaderUtilityIconName = 'bag' | 'menu' | 'moon' | 'search' | 'sun' | 'user';

export function HeaderUtilityIcon({ name }: { name: HeaderUtilityIconName }) {
  return (
    <svg
      aria-hidden="true"
      className="header-utility-icon"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      {name === 'search' && (
        <>
          <circle cx="10.75" cy="10.75" r="6.1" />
          <path d="m15.25 15.25 4.1 4.1" />
        </>
      )}
      {name === 'bag' && (
        <>
          <path d="M5.1 8.4h13.8l.9 11.2H4.2l.9-11.2Z" />
          <path d="M8.4 8.1V6.5a3.6 3.6 0 0 1 7.2 0v1.6" />
        </>
      )}
      {name === 'menu' && (
        <>
          <path d="M4 8h16" />
          <path d="M7 16h13" />
        </>
      )}
      {name === 'moon' && <path d="M19.1 15.1A8 8 0 0 1 8.9 4.9 8.1 8.1 0 1 0 19.1 15.1Z" />}
      {name === 'sun' && (
        <>
          <circle cx="12" cy="12" r="3.7" />
          <path d="M12 2.8v1.7m0 15v1.7M4.7 4.7l1.2 1.2m10.2 10.2 1.2 1.2M2.8 12h1.7m15 0h1.7M4.7 19.3l1.2-1.2M18.1 5.9l1.2-1.2" />
        </>
      )}
      {name === 'user' && (
        <>
          <circle cx="12" cy="8" r="3.2" />
          <path d="M5.5 19a6.5 6.5 0 0 1 13 0" />
        </>
      )}
    </svg>
  );
}
