import { profile } from '../../data/profile.js';
import { onResumeLinkClick } from '../../lib/resume.js';
import { useContactEmail } from '../../lib/contactEmail.js';
import { Link } from '../../lib/router.jsx';
import { sharePortfolio } from '../../lib/share.js';
import { OPEN_SHORTCUTS_EVENT } from '../CommandPalette.jsx';

/*
 * The footer's links and extras as data:
 * `elsewhere` (GitHub, LinkedIn, email, résumé) and `extras` (share, playground, replay intro, keyboard shortcuts).
 * `kbd` marks the keyboard-only item.
 */
export function useFooterItems(onReplayIntro) {
  const email = useContactEmail(); // assembled after mount, never in the page source
  const elsewhere = [
    { k: 'github', label: 'GitHub', href: profile.github, external: true },
    { k: 'linkedin', label: 'LinkedIn', href: profile.linkedin, external: true },
    { k: 'email', label: 'Email', href: email ? `mailto:${email}` : undefined },
    { k: 'resume', label: 'Résumé', href: profile.resume, onClick: onResumeLinkClick },
  ];
  const extras = [
    { k: 'share', label: 'Share this portfolio', onClick: sharePortfolio },
    { k: 'playground', label: 'Playground', to: '/playground' },
    { k: 'intro', label: 'Replay intro', onClick: onReplayIntro },
    { k: 'keys', label: 'Keyboard shortcuts', onClick: () => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT)), kbd: true },
  ];
  return { elsewhere, extras };
}

/** One footer item as the right element: an external or mailto link, an in-app Link, or a button. */
export function FootItem({ item, className, children }) {
  const body = children ?? item.label;
  if (item.to)
    return (
      <Link to={item.to} className={className}>
        {body}
      </Link>
    );
  if ('href' in item)
    return (
      <a href={item.href} onClick={item.onClick} className={className} {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {body}
        {item.external && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    );
  return (
    <button type="button" onClick={item.onClick} className={className}>
      {body}
    </button>
  );
}

export const YEAR = new Date().getFullYear();
