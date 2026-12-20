import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../lib/api.js';
import { suggestEmail } from '../lib/emailTypos.js';
import { petReact } from '../lib/pet.js';

const INITIAL = { name: '', email: '', subject: '', message: '', company_website: '' };

// Anti-bot timing: humans need at least this long to fill four fields.
const MIN_FILL_MS = 2500;
// One message per 30 seconds per browser.
const COOLDOWN_MS = 30_000;
const COOLDOWN_KEY = 'contact:lastSentAt';

// The mail server sleeps when idle (Render's free tier) and can take most of a minute to answer the first request.
const SEND_TIMEOUT_MS = 70_000;
const SLOW_MS = 6000;

let warmed = false;
/** Wake the server before the visitor presses send. Failures are ignored; the next call tries again. */
export function warmUpServer() {
  if (warmed) return;
  warmed = true;
  api.get('/api/health', { timeout: SEND_TIMEOUT_MS }).catch(() => {
    warmed = false;
  });
}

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

export const SUBJECTS = ['Internship opportunity', 'Full-time role', 'Freelance project', 'Collaboration', 'Just saying hi'];
export const CHECKS = [
  ['name', 'Name given'],
  ['email', 'Reply email valid'],
  ['subject', 'Subject given'],
  ['message', 'Message written (10+ characters)'],
];

/**
 * The contact form's state and behaviour: values, validation, anti-spam
 * (honeypot, minimum fill time, per-browser cooldown), sending, the typo suggestion and the subject typer.
 * The Contact section (sections/contact/ContactType.jsx) draws the typewriter around it.
 */
export function useContactForm() {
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
  const inFlight = useRef(false); // state updates too late to stop a second Enter in the same tick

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
    if (inFlight.current) return;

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

    inFlight.current = true;
    setIsSubmitting(true);
    setStatus({ type: 'sending' });
    const toastId = toast.loading('Sending your message…');
    const slow = setTimeout(() => setStatus({ type: 'sending', slow: true }), SLOW_MS);
    try {
      await api.post('/api/contact', clean, { timeout: SEND_TIMEOUT_MS });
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
      clearTimeout(slow);
      inFlight.current = false;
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

  const field = (id, className) => ({
    id,
    name: id,
    value: values[id],
    onChange,
    required: true,
    'aria-invalid': errors[id] ? 'true' : 'false',
    'aria-describedby': errors[id] ? `${id}-error` : id === 'email' && suggestion ? 'email-hint' : undefined,
    className,
  });
  const locked = isSubmitting || cooldownLeft > 0;

  return {
    values,
    errors,
    okMap,
    okCount,
    suggestion,
    applySuggestion,
    onEmailBlur,
    onChange,
    onSubmit,
    pickSubject,
    field,
    status,
    cooldownLeft,
    isSubmitting,
    locked,
    signName,
    setSignName,
  };
}

/** Honeypot: zero layout footprint (absolute, 1×1, off-screen), untabbable, hidden from assistive tech. Bots fill it, humans never see it. */
export function Honeypot({ value, onChange }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', top: 0, width: 1, height: 1, overflow: 'hidden', margin: 0, padding: 0 }}>
      <label htmlFor="company_website">Company website</label>
      <input id="company_website" name="company_website" type="text" tabIndex={-1} autoComplete="off" value={value} onChange={onChange} />
    </div>
  );
}
