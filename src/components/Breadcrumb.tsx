import type { BreadcrumbItem } from '../lib/seo';

interface BreadcrumbProps {
  items: ReadonlyArray<BreadcrumbItem>;
  onNavigate?: (path: string) => void;
}

export function Breadcrumb({ items, onNavigate }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="shell-container px-5 pt-6 sm:px-8">
      <ol className="flex flex-wrap items-center gap-2 text-xs text-muted">
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1;
          return (
            <li key={`${item.path}-${item.name}`} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true">/</span>}
              {isCurrent ? (
                <span aria-current="page" className="text-ink">
                  {item.name}
                </span>
              ) : (
                <a
                  href={item.path}
                  onClick={(event) => {
                    if (!onNavigate) return;
                    event.preventDefault();
                    onNavigate(item.path);
                  }}
                  className="transition-colors hover:text-ink hover:underline"
                >
                  {item.name}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
