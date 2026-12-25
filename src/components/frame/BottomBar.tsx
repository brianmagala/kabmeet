import { Ellipsis } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import { PageLink } from './PageLink';
import { barPlaces, isOpen } from './places';

/** Five places under the thumb, on phones and tablets. */
export function BottomBar({ menuOpen, onMenu }: { menuOpen: boolean; onMenu: () => void }) {
  const { route, role } = useKabmeet();
  const places = barPlaces(role);
  const current = places.find((p) => isOpen(p, route));

  return (
    <nav aria-label="Main" className="kab-bar fixed inset-x-0 bottom-0 z-40 lg:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {places.map((p) => (
          <PageLink key={p.route} to={p.route} aria-current={p === current ? 'page' : undefined} data-active={p === current && !menuOpen} className="kab-bar-item">
            <p.icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            <span>{p.short ?? p.label}</span>
          </PageLink>
        ))}
        <button type="button" onClick={onMenu} aria-haspopup="dialog" aria-expanded={menuOpen} data-active={menuOpen} className="kab-bar-item">
          <Ellipsis className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}
