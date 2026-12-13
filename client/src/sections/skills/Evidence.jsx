import { ArrowUpRight } from 'lucide-react';
import { OPEN_ARCHITECTURE_EVENT } from '../../components/CommandPalette.jsx';
import { Link } from '../../lib/router.jsx';

/**
 * One "where it's used" link: a page (`to`), a section on the home page (`href`), or a project's architecture
 * dialog (`arch`).
 */
export default function EvidenceLink({ item, className, showSkill = true }) {
  const text = (
    <>
      {showSkill && <b>{item.skill}</b>}
      <span>
        {showSkill ? ' → ' : ''}
        {item.where}
      </span>
      <ArrowUpRight aria-hidden="true" />
    </>
  );
  if (item.to)
    return (
      <Link to={item.to} className={className}>
        {text}
      </Link>
    );
  if (item.href)
    return (
      <a href={item.href} className={className}>
        {text}
      </a>
    );
  return (
    <button type="button" aria-haspopup="dialog" className={className} onClick={() => window.dispatchEvent(new CustomEvent(OPEN_ARCHITECTURE_EVENT, { detail: { id: item.arch } }))}>
      {text}
      <span className="sr-only"> (opens the architecture dialog)</span>
    </button>
  );
}
