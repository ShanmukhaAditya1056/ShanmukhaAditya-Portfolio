import { useEffect, useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import SuccessCheck from '../../components/SuccessCheck.jsx';
import { profile } from '../../data/profile.js';
import { onResumeLinkClick } from '../../lib/resume.js';
import { useContactEmail } from '../../lib/contactEmail.js';
import './contactShared.css';

/* Contact section pieces: the heading, direct lines, résumé, IST clock and the form's small parts. */
export { reduced, fine } from '../projects/projShared.jsx';

export const stripProtocol = (url) => url.replace(/^https?:\/\/(www\.)?/, '');

/** My local time (IST) and whether it's a sensible hour to expect a reply. */
export function useIstClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
  const h = ist.getHours();
  return { time: ist.toTimeString().slice(0, 5), h, m: ist.getMinutes(), awake: h >= 9 && h < 22 };
}

/** Email (assembled client-side after mount, never in the page source), GitHub, LinkedIn and location. */
export function useDirectLines() {
  const email = useContactEmail();
  return [
    { k: 'email', label: 'Email', value: email, href: email ? `mailto:${email}` : undefined, copy: email },
    { k: 'github', label: 'GitHub', value: stripProtocol(profile.github), href: profile.github, copy: profile.github, external: true },
    { k: 'linkedin', label: 'LinkedIn', value: stripProtocol(profile.linkedin), href: profile.linkedin, copy: profile.linkedin, external: true },
    { k: 'location', label: 'Location', value: profile.location, copy: profile.location },
  ].filter((c) => c.k === 'email' || c.value); // email renders (blank until mounted); others only when set
}

/** Soft line breaks before "@" and after "/", so a long address wraps there on a phone instead of mid-word. */
const breakable = (v) =>
  typeof v === 'string'
    ? v.split(/(?=@)|(?<=\/)/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]))
    : v;

/** A direct line's value, as a link when it has one. */
export function LineValue({ line, className }) {
  if (!line.href) return <span className={className}>{breakable(line.value)}</span>;
  return (
    <a href={line.href} className={className} {...(line.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {breakable(line.value)}
      {line.external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}

/** Résumé: View opens the viewer, Download saves the PDF. */
export function ResumeActions({ className = 'cs__btn' }) {
  return (
    <>
      <a href={profile.resume} className={className} onClick={onResumeLinkClick}>
        <FileText aria-hidden="true" /> View<span className="sr-only"> résumé</span>
      </a>
      <a href={profile.resume} download={profile.resumeFileName} className={className}>
        <Download aria-hidden="true" /> Download<span className="sr-only"> résumé</span>
      </a>
    </>
  );
}

/** The section heading (same pattern as Projects and Experience). */
export function ContactHead({ title, lead }) {
  return (
    <header className="ch">
      <p className="ch__eyebrow">Contact</p>
      <h2 id="contact-title" className="ch__title">
        {title}
      </h2>
      <p className="ch__lead">{lead}</p>
    </header>
  );
}

/** A field's error (after a submit attempt) or hint, wired to the input's aria-describedby. */
export function FieldNote({ id, error, hint, className }) {
  if (error)
    return (
      <p id={`${id}-error`} role="alert" className={`${className} is-bad`}>
        {error}
      </p>
    );
  if (hint)
    return (
      <p id={`${id}-hint`} className={className}>
        {hint}
      </p>
    );
  return null;
}

/** "Did you mean @gmail.com?" after the email field loses focus with a likely typo. */
export function emailHint(form, className) {
  if (!form.suggestion) return null;
  return (
    <>
      Did you mean{' '}
      <button type="button" onClick={form.applySuggestion} className={className}>
        @{form.suggestion.split('@')[1]}
      </button>
      ?
    </>
  );
}

/** The submit button's label: busy, cooling down with a countdown, or ready. */
export function SubmitLabel({ form, ready, busy, done }) {
  if (form.isSubmitting)
    return (
      <>
        <Loader2 className="animate-spin" aria-hidden="true" /> {busy}
      </>
    );
  if (form.cooldownLeft > 0)
    return (
      <>
        {done} <span className="cs__cd">· {Math.ceil(form.cooldownLeft / 1000)}s</span>
      </>
    );
  return ready;
}

/** The inline status under the form: the success note (Lottie check and request number) or the error. */
export function FormStatus({ status, className }) {
  return (
    <div aria-live="polite">
      {status.type === 'sending' && status.slow && (
        <p className={className}>The mail server was asleep and is waking up. This can take up to a minute; your message is safe.</p>
      )}
      {status.type === 'success' && (
        <div role="status" className={`${className} is-ok`}>
          <SuccessCheck size={44} />
          <p>
            <strong>Request {status.ref} received.</strong> Thanks for reaching out. I&apos;ll reply to the email you gave within 1–2 working days.
          </p>
        </div>
      )}
      {status.type === 'error' && (
        <div className={`${className} is-bad`}>
          <p role="alert">{status.message} What you typed is still here.</p>
          <button type="submit" className="cs__btn">
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
