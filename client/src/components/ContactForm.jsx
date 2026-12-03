import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eraser, Loader2, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api.js';
import { suggestEmail } from '../lib/emailTypos.js';
import SuccessCheck from './SuccessCheck.jsx';
import { petReact } from '../lib/pet.js';

const INITIAL = { name: '', email: '', subject: '', message: '', company_website: '' };

// Anti-bot timing: humans need at least this long to fill four fields.
const MIN_FILL_MS = 2500;
// One message per 30 seconds per browser.
const COOLDOWN_MS = 30_000;
const COOLDOWN_KEY = 'contact:lastSentAt';

const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const TAG_RE = /<\/?[a-z!?][^>]*>/i;
const CRLF_RE = /[\r\n]/;

const stripCRLF = (s) => s.replace(/[\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim();

/** Mirrors server/utils/contactSchema.js. Returns { clean, errors }. */
function validate(v) {
  const clean = {
    name: stripCRLF(v.name),
    email: v.email.trim(),
    subject: stripCRLF(v.subject),
    message: v.message.replace(/\r\n?/g, '\n').trim(),
    company_website: v.company_website,
  };
  const errors = {};
  if (clean.name.length < 2 || clean.name.length > 80) errors.name = 'Please enter your name (2–80 characters).';
  else if (TAG_RE.test(clean.name)) errors.name = 'Name cannot contain HTML.';

  if (CRLF_RE.test(clean.email)) errors.email = 'Email cannot contain line breaks.';
  else if (clean.email.length > 100 || !EMAIL_RE.test(clean.email) || /\.\./.test(clean.email)) errors.email = 'Please enter a valid email address.';

  if (clean.subject.length < 3 || clean.subject.length > 120) errors.subject = 'Subject must be 3–120 characters.';
  else if (TAG_RE.test(clean.subject)) errors.subject = 'Subject cannot contain HTML.';

  if (clean.message.length < 10 || clean.message.length > 2000) errors.message = 'Message must be 10–2000 characters.';
  return { clean, errors };
}

const readCooldown = () => {
  try {
    const t = Number(localStorage.getItem(COOLDOWN_KEY));
    return Number.isFinite(t) ? Math.max(0, t + COOLDOWN_MS - Date.now()) : 0;
  } catch {
    return 0;
  }
};
const writeCooldown = () => {
  try {
    localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  } catch {
    /* private mode — cooldown simply won't persist */
  }
};


/** Request number shown on the RECEIVED stamp, e.g. REQ-2612-4F1A. */
const makeRef = () => {
  const d = new Date();
  return `REQ-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
};

const SUBJECTS = ['Internship opportunity', 'Full-time role', 'Freelance project', 'Collaboration', 'Just saying hi'];
const CHECKS = [
  ['name', 'Requestor named'],
  ['email', 'Return address valid'],
  ['subject', 'Subject stated'],
  ['message', 'Request described (10+ chars)'],
];

/** One numbered box of the request sheet. Defined at module level so inputs keep focus across renders. */
function Box({ n, id, label, ok, error, hint, full, children, extra }) {
  return (
    <div className={`ct__box ${full ? 'ct__box--full' : ''} ${ok ? 'is-ok' : ''} ${error ? 'is-bad' : ''}`}>
      <label htmlFor={id} className="ct__label">
        <b aria-hidden="true">{ok ? <Check /> : n}</b>
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="ct__err">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${id}-hint`} className="ct__hint">
          {hint}
        </p>
      )}
      {extra}
    </div>
  );
}

/** Signature strip: draw freehand, or the requestor's typed name is signed for them. Decorative only (not sent). */
function Signature({ name }) {
  const svg = useRef(null);
  const path = useRef(null);
  const d = useRef('');
  const drawing = useRef(false);
  const [drawn, setDrawn] = useState(false);
  const pt = (e) => {
    const r = svg.current.getBoundingClientRect();
    return `${(((e.clientX - r.left) / r.width) * 600).toFixed(1)} ${(((e.clientY - r.top) / r.height) * 90).toFixed(1)}`;
  };
  const down = (e) => {
    drawing.current = true;
    svg.current.setPointerCapture(e.pointerId);
    d.current += ` M${pt(e)}`;
    path.current.setAttribute('d', d.current);
    setDrawn(true);
  };
  const move = (e) => {
    if (!drawing.current) return;
    d.current += ` L${pt(e)}`;
    path.current.setAttribute('d', d.current);
  };
  const clear = () => {
    d.current = '';
    path.current.setAttribute('d', '');
    setDrawn(false);
  };
  return (
    <div className="ct__sig">
      <svg ref={svg} viewBox="0 0 600 90" preserveAspectRatio="none" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={() => (drawing.current = false)}>
        {!drawn && name && (
          <text key={name} x="12" y="66" className="ct__sig-name">
            {name}
          </text>
        )}
        <path ref={path} className="ct__sig-ink" />
      </svg>
      <span className="ct__sig-label">5 · SIGNATURE — DRAW HERE, OR YOUR NAME SIGNS IT</span>
      {drawn && (
        <button type="button" className="ct__sig-clear" onClick={clear} aria-label="Clear signature">
          <Eraser aria-hidden="true" /> Clear
        </button>
      )}
    </div>
  );
}

/**
 * Contact form drawn as engineering request form. `children` (the routing slip) renders in the side column
 * under the live pre-flight checklist. Validation, anti-spam and error handling are unchanged.
 */
export default function ContactForm({ children }) {
  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [suggestion, setSuggestion] = useState(null);
  // Inline form status (besides the toasts): idle | sending | success | error
  const [status, setStatus] = useState({ type: 'idle' });
  const [signName, setSignName] = useState('');
  const mountTimestamp = useRef(Date.now());
  const typer = useRef(0);

  // Cooldown countdown (persisted in localStorage so a reload doesn't reset it).
  useEffect(() => {
    setCooldownLeft(readCooldown());
    const t = setInterval(() => setCooldownLeft(readCooldown()), 1000);
    return () => {
      clearInterval(t);
      clearInterval(typer.current);
    };
  }, []);

  // live pre-flight: which fields would pass right now (errors are only shown after a submit attempt)
  const okMap = useMemo(() => {
    const { errors: e } = validate(values);
    return Object.fromEntries(CHECKS.map(([k]) => [k, !e[k]]));
  }, [values]);
  const okCount = Object.values(okMap).filter(Boolean).length;

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors(({ [name]: _removed, ...rest }) => rest);
    if (name === 'email') setSuggestion(null);
    if (status.type === 'success' || status.type === 'error') setStatus({ type: 'idle' }); // a new request clears the stamp
  };

  const onEmailBlur = () => setSuggestion(suggestEmail(values.email.trim()));

  const applySuggestion = () => {
    setValues((v) => ({ ...v, email: suggestion }));
    setSuggestion(null);
    setErrors(({ email: _e, ...rest }) => rest);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const left = readCooldown();
    if (left > 0) {
      toast.error(`Please wait ${Math.ceil(left / 1000)}s before sending another message.`);
      return;
    }

    // Honeypot: humans never see or fill this field.
    if (values.company_website.trim() !== '') {
      toast.success("Thanks! Your message is on its way — I'll reply soon.");
      setValues(INITIAL);
      return;
    }

    // Time-to-submit guard: four fields in under 2.5s is a bot (or paste-everything autofill — ask once).
    if (Date.now() - mountTimestamp.current < MIN_FILL_MS) {
      toast.error('That was quick — please take a second to review your message and send again.');
      mountTimestamp.current = Date.now() - MIN_FILL_MS; // next attempt goes through
      return;
    }

    const { clean, errors: found } = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error('Please fix the highlighted fields.');
      document.getElementById(Object.keys(found)[0])?.focus();
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: 'sending' });
    const toastId = toast.loading('Sending your message…');
    try {
      await api.post('/api/contact', clean);
      writeCooldown();
      setCooldownLeft(COOLDOWN_MS);
      toast.success("Thanks! Your message is on its way — I'll reply soon.", { id: toastId });
      setValues(INITIAL);
      setErrors({});
      setSuggestion(null);
      setStatus({ type: 'success', ref: makeRef() });
      petReact('celebrate');
    } catch (err) {
      const res = err.response;
      setStatus({
        type: 'error',
        message:
          res?.status === 400
            ? 'Some fields need attention. They are highlighted above.'
            : res?.status === 429
              ? 'Too many messages right now. Please try again later.'
              : !res
                ? 'Network error. Please check your connection and try again.'
                : 'The message could not be sent. Please email me directly.',
      });
      if (res?.status === 400) {
        const fieldErrs = res.data?.errors ?? (res.data?.error ? { email: res.data.error } : {});
        setErrors(fieldErrs);
        toast.error(res.data?.error || 'Please fix the highlighted fields.', { id: toastId });
        document.getElementById(Object.keys(fieldErrs)[0] || 'email')?.focus();
      } else if (res?.status === 429) {
        toast.error(res.data?.error || 'Too many messages — please try again later.', { id: toastId });
      } else if (res?.status === 403) {
        toast.error('This form can only be submitted from the portfolio site.', { id: toastId });
      } else if (!res) {
        toast.error('Network error — please check your connection and try again.', { id: toastId });
      } else {
        toast.error(res.data?.error || 'Could not send right now. Please email me directly.', { id: toastId });
      }
    } finally {
      setIsSubmitting(false);
    }
  };


  /** Quick subject chips type themselves into box 3. */
  const pickSubject = (text) => {
    clearInterval(typer.current);
    if (errors.subject) setErrors(({ subject: _s, ...rest }) => rest);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValues((v) => ({ ...v, subject: text }));
      return;
    }
    let i = 0;
    typer.current = setInterval(() => {
      i += 1;
      setValues((v) => ({ ...v, subject: text.slice(0, i) }));
      if (i >= text.length) clearInterval(typer.current);
    }, 28);
  };

  const field = (id) => ({
    id,
    name: id,
    value: values[id],
    onChange,
    required: true,
    'aria-invalid': errors[id] ? 'true' : 'false',
    'aria-describedby': errors[id] ? `${id}-error` : id === 'email' && suggestion ? 'email-hint' : undefined,
    className: 'ct__input',
  });
  const locked = isSubmitting || cooldownLeft > 0;

  return (
    <div className={`ct__layout ${status.type === 'sending' ? 'is-sending' : ''}`}>
      <form onSubmit={onSubmit} noValidate aria-label="Contact form" className="ct__form">
        <div className="ct__sheet">
          <Box n="1" id="name" label="REQUESTOR" ok={okMap.name} error={errors.name}>
            <input {...field('name')} autoComplete="name" placeholder="Your name" maxLength={80} onBlur={() => setSignName(values.name.trim())} />
          </Box>
          <Box
            n="2"
            id="email"
            label="RETURN ADDRESS"
            ok={okMap.email}
            error={errors.email}
            hint={
              suggestion && (
                <>
                  Did you mean{' '}
                  <button type="button" onClick={applySuggestion} className="ct__suggest">
                    @{suggestion.split('@')[1]}
                  </button>
                  ?
                </>
              )
            }
          >
            <input {...field('email')} type="email" autoComplete="email" inputMode="email" placeholder="you@company.com" maxLength={100} onBlur={onEmailBlur} />
          </Box>
          <Box
            n="3"
            id="subject"
            label="SUBJECT"
            ok={okMap.subject}
            error={errors.subject}
            full
            extra={
              <div className="ct__chips" role="group" aria-label="Quick subjects">
                {SUBJECTS.map((t) => (
                  <button key={t} type="button" className={`ct__chip ${values.subject === t ? 'is-on' : ''}`} onClick={() => pickSubject(t)}>
                    {t}
                  </button>
                ))}
              </div>
            }
          >
            <input {...field('subject')} placeholder="What would you like to discuss?" maxLength={120} />
          </Box>
          <Box
            n="4"
            id="message"
            label="DESCRIPTION OF REQUEST"
            ok={okMap.message}
            error={errors.message}
            full
            extra={
              <span className="ct__gauge" aria-hidden="true">
                <i style={{ width: `${(values.message.length / 2000) * 100}%` }} />
                <em>{values.message.length} / 2000</em>
              </span>
            }
          >
            <textarea {...field('message')} rows={6} placeholder="Tell me about your project, role, or idea…" maxLength={2000} />
          </Box>
          <i className="ct__scan" aria-hidden="true" />
          {status.type === 'success' && (
            <span className="ct__stamp" aria-hidden="true">
              RECEIVED
              <small>{status.ref}</small>
            </span>
          )}
        </div>

        {/* Honeypot — zero layout footprint (absolute, 1×1, off-screen), untabbable, hidden from assistive tech */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', top: 0, width: 1, height: 1, overflow: 'hidden', margin: 0, padding: 0 }}>
          <label htmlFor="company_website">Company website</label>
          <input id="company_website" name="company_website" type="text" tabIndex={-1} autoComplete="off" value={values.company_website} onChange={onChange} />
        </div>

        <div className="ct__foot">
          <Signature name={signName} />
          <button type="submit" disabled={locked} aria-busy={isSubmitting} aria-live="polite" className="ct__file">
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" /> Filing…
              </>
            ) : cooldownLeft > 0 ? (
              <>
                <Check aria-hidden="true" /> Filed<span className="ct__file-cd"> · {Math.ceil(cooldownLeft / 1000)}s</span>
              </>
            ) : (
              <>
                File request <Send aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        <div aria-live="polite">
          {status.type === 'success' && (
            <div role="status" className="ct__status ct__status--ok">
              <SuccessCheck size={48} />
              <p>
                <strong>Request {status.ref} received.</strong> Thanks for reaching out. I&apos;ll reply to the email you gave within 1–2 working days.
              </p>
            </div>
          )}
          {status.type === 'error' && (
            <p role="alert" className="ct__status ct__status--bad">
              {status.message}
            </p>
          )}
        </div>
      </form>

      <aside className="ct__side">
        <div className="ct__pre">
          <div className="ct__pre-head">
            <span className="ab__k">PRE-FLIGHT CHECKS</span>
            <span className="ct__pre-n">{okCount} / 4</span>
          </div>
          <span className="ct__pre-meter" aria-hidden="true">
            <i style={{ width: `${okCount * 25}%` }} />
          </span>
          <ul className="ct__checks">
            {CHECKS.map(([k, label]) => (
              <li key={k} className={okMap[k] ? 'is-ok' : ''}>
                <button type="button" onClick={() => document.getElementById(k)?.focus()}>
                  <i aria-hidden="true">{okMap[k] && <Check />}</i>
                  {label}
                  <span className="sr-only">{okMap[k] ? ' (done)' : ' (to do)'}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className={`ct__clear ${okCount === 4 ? 'is-on' : ''}`}>{okCount === 4 ? '● CLEARED FOR FILING' : '○ COMPLETE THE BOXES TO FILE'}</p>
        </div>
        {children}
      </aside>
    </div>
  );
}
