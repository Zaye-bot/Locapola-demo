import { SOCIAL_LINKS } from '../data/catalog';

interface SocialLinksProps {
  variant?: 'inline' | 'list';
  className?: string;
}

export function SocialLinks({ variant = 'inline', className = '' }: SocialLinksProps) {
  const layoutClass =
    variant === 'list'
      ? 'flex flex-col gap-1.5'
      : 'flex flex-wrap items-center gap-x-5 gap-y-1';

  return (
    <ul className={`${layoutClass} ${className}`.trim()}>
      {SOCIAL_LINKS.map((link) => {
        const displayText = link.detail ?? link.label;
        const ariaLabel = link.detail
          ? `Chat ${link.label} LOCAPOLA di ${link.detail} (membuka tab baru)`
          : `${link.label} LOCAPOLA (membuka tab baru)`;

        return (
          <li key={link.id}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={ariaLabel}
              className="social-link"
            >
              <img
                src={link.icon}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="social-link-icon"
              />
              <span className="social-link-label">{displayText}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
