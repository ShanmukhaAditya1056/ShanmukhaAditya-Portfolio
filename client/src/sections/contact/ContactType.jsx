import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { ArrowUp, Bell, CornerDownLeft, RotateCw, UserPlus } from 'lucide-react';
import CopyButton from '../../components/CopyButton.jsx';
import { CHECKS, Honeypot, SUBJECTS, useContactForm, warmUpServer } from '../../components/ContactForm.jsx';
import { profile } from '../../data/profile.js';
import { saveContact } from '../../lib/vcard.js';
import { ContactHead, FieldNote, FormStatus, LineValue, ResumeActions, SubmitLabel, emailHint, fine, reduced, useDirectLines, useIstClock } from './contactShared.jsx';
import './ContactType.css';

gsap.registerPlugin(Draggable);

/*
 * Contact: a typewriter. The fields are typed onto the sheet in the platen; the carriage creeps left as you type,
 * a typebar strikes for every character, and the bell rings on each new line (field). The subject chips are tab
 * keys, the four lamps are the checklist, and RETURN sends: the sheet is pulled out into the OUT tray, where it
 * gets the RECEIVED stamp and keeps a carbon copy you can lift out and read. Direct lines live on a rolodex.
 * Tactile extras, each with a button or keyboard path:
 *   - the carriage return lever moves to the next line (click it, or flick it with a mouse)
 *   - with a mouse, the sheet can be pulled up out of the platen by its tab to send it
 *   - the rolodex knob spins to the next card; arrow keys move between its tabs
 */
const FIRST = profile.name.split(' ')[0];
const LAMP = { name: 'From', email: 'Email', subject: 'Re', message: 'Body' };
const LINES = Object.keys(LAMP);
const BARS = 9;

function Rolodex() {
  const lines = useDirectLines();
  const clock = useIstClock();
  const tabs = useRef(null);
  const cards = [
    ...lines.map((l) => ({ ...l, kind: 'line' })),
    { k: 'resume', label: 'Résumé', kind: 'resume' },
    { k: 'vcard', label: 'Contact card', kind: 'vcard' },
  ];
  const [pick, setPick] = useState(0);
  const [spins, setSpins] = useState(0);
  const card = cards[pick] ?? cards[0];

  const go = (i, focus) => {
    const n = (i + cards.length) % cards.length;
    setPick(n);
    if (focus) tabs.current?.querySelectorAll('button')[n]?.focus();
  };
  const onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(pick + 1, true);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(pick - 1, true);
    else return;
    e.preventDefault();
  };

  return (
    <div className="cy__dex">
      <div ref={tabs} className="cy__tabs" role="group" aria-label="Rolodex cards (arrow keys flip)" onKeyDown={onKey}>
        {cards.map((c, i) => (
          <button key={c.k} type="button" className="cy__tab" aria-pressed={i === pick} onClick={() => go(i)}>
            {c.label}
          </button>
        ))}
      </div>
      <div key={card.k} className="cy__card">
        <span className="cy__card-k">{card.label}</span>
        {card.kind === 'line' ? (
          <div className="cy__card-row">
            <LineValue line={card} className="cy__card-v" />
            <CopyButton value={card.copy} label={card.label} className="cs__copy" />
          </div>
        ) : card.kind === 'vcard' ? (
          <div className="cy__card-row cy__card-row--cv">
            <button type="button" className="cs__btn" onClick={saveContact}>
              <UserPlus aria-hidden="true" /> Save to contacts<span className="sr-only"> (downloads a .vcf file)</span>
            </button>
          </div>
        ) : (
          <div className="cy__card-row cy__card-row--cv">
            <ResumeActions />
          </div>
        )}
      </div>
      <div className="cy__drum">
        <button
          type="button"
          className="cy__spin"
          onClick={() => {
            go(pick + 1);
            setSpins((n) => n + 1);
          }}
        >
          <RotateCw aria-hidden="true" style={{ rotate: `${spins * 120}deg` }} />
          Next card
        </button>
      </div>
      <p className="cy__time">
        <span>
          My time · <b>{clock.time}</b> IST
        </span>
        <span className={clock.awake ? 'is-on' : ''}>{clock.awake ? '● Online hours' : '○ Off hours · reply tomorrow'}</span>
        <span>Turnaround · 1–2 working days</span>
      </p>
    </div>
  );
}

/** The OUT tray: the last sheet sent, stamped, with its carbon copy to lift out and read. */
function OutTray({ copy }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [copy]);
  return (
    <div className="cy__tray">
      <span className="cy__tray-k">Out</span>
      <div className="cy__tray-in">
        {copy ? (
          <>
            <button key={copy.ref} type="button" className={`cy__done ${open ? 'is-open' : ''}`} aria-expanded={open} aria-controls="cy-carbon" onClick={() => setOpen((o) => !o)}>
              <i aria-hidden="true" />
              <i aria-hidden="true" />
              <i aria-hidden="true" />
              <span className="cy__stamp" aria-hidden="true">
                RECEIVED
                <small>{copy.ref}</small>
              </span>
              <span className="cy__lift">{open ? 'Put the copy back' : 'Read your carbon copy'}</span>
            </button>
            <div id="cy-carbon" className="cy__carbon" hidden={!open}>
              <p>
                <b>From:</b> {copy.name}
              </p>
              <p>
                <b>Email:</b> {copy.email}
              </p>
              <p>
                <b>Re:</b> {copy.subject}
              </p>
              <p className="cy__carbon-msg">{copy.message}</p>
            </div>
          </>
        ) : (
          <span className="cy__tray-empty">Nothing out yet</span>
        )}
      </div>
    </div>
  );
}

export default function ContactType() {
  const form = useContactForm();
  const { values, errors, okMap, okCount, status, field } = form;
  const formEl = useRef(null);
  const paper = useRef(null);
  const grip = useRef(null);
  const lever = useRef(null);
  const sendKey = useRef(null);
  const sent = useRef(null);
  const justDragged = useRef(false);
  const [focused, setFocused] = useState(null);
  const [ding, setDing] = useState(0);
  const [strike, setStrike] = useState({ n: 0, bar: 0 });
  const [throws, setThrows] = useState(0);
  const [copy, setCopy] = useState(null);
  const [canDrag, setCanDrag] = useState(false);

  // carriage: the sheet creeps left with each character on the current line, and returns on a new field
  const len = focused ? (values[focused] ?? '').length : 0;
  const shift = reduced() ? 0 : -Math.min(len % 48, 48) * 0.45;

  const onFocus = (e) => {
    const id = e.target.id;
    if (!(id in LAMP) || id === focused) return;
    setFocused(id);
    setDing((n) => n + 1);
  };
  // a typebar strikes the paper for each character typed
  const onInput = (e) => {
    const ch = e.nativeEvent.data;
    if (!(e.target.id in LAMP) || !ch) return;
    setStrike((s) => ({ n: s.n + 1, bar: ch.charCodeAt(0) % BARS }));
  };

  /** Carriage return: on to the next line, or to the send key after the last one. */
  const carriageReturn = () => {
    setThrows((n) => n + 1);
    const next = LINES[LINES.indexOf(focused) + 1];
    if (next) document.getElementById(next)?.focus();
    else {
      setDing((n) => n + 1);
      sendKey.current?.focus();
    }
  };
  const returnRef = useRef(carriageReturn);
  returnRef.current = carriageReturn;

  const onSubmit = (e) => {
    sent.current = { ...values };
    form.onSubmit(e);
  };

  // wake the mail server while the visitor is still a screen or two away
  useEffect(() => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        warmUpServer();
        io.disconnect();
      },
      { rootMargin: '800px' }
    );
    io.observe(formEl.current);
    return () => io.disconnect();
  }, []);

  // with a mouse: flick the lever to return the carriage, pull the sheet up by its tab to send it
  useEffect(() => {
    if (reduced() || !fine()) return undefined;
    setCanDrag(true);
    return () => setCanDrag(false);
  }, []);
  useEffect(() => {
    if (!canDrag) return undefined;
    // held here: React empties the refs before an unmounting component's effect cleanup runs
    const leverEl = lever.current;
    const paperEl = paper.current;
    const [lv] = Draggable.create(leverEl, {
      type: 'rotation',
      bounds: { minRotation: 0, maxRotation: 50 },
      dragClickables: true,
      onRelease() {
        if (this.rotation > 30) {
          justDragged.current = true;
          setTimeout(() => (justDragged.current = false), 0);
          returnRef.current();
        }
        gsap.to(leverEl, { rotation: 0, duration: 0.35, ease: 'back.out(3)' });
      },
    });
    const [sheet] = Draggable.create(paperEl, {
      type: 'y',
      trigger: grip.current,
      bounds: { minY: -120, maxY: 0 },
      onRelease() {
        if (this.y < -70) formEl.current?.requestSubmit();
        gsap.to(paperEl, { y: 0, duration: 0.45, ease: 'back.out(2)' });
      },
    });
    return () => {
      lv.kill();
      sheet.kill();
      gsap.killTweensOf([leverEl, paperEl]);
      gsap.set([leverEl, paperEl], { clearProps: 'transform' });
    };
  }, [canDrag]);

  // RETURN: the sheet is pulled out of the platen into the tray, and a fresh one rolls in
  useEffect(() => {
    if (status.type !== 'success') return undefined;
    setCopy({ ...sent.current, ref: status.ref });
    if (reduced()) return undefined;
    const paperEl = paper.current;
    const tl = gsap
      .timeline()
      .to(paperEl, { yPercent: -60, opacity: 0, duration: 0.55, ease: 'power2.in' })
      .set(paperEl, { yPercent: 40 })
      .to(paperEl, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out', clearProps: 'opacity' });
    return () => {
      tl.kill();
      gsap.set(paperEl, { yPercent: 0, opacity: 1, clearProps: 'opacity' });
    };
  }, [status]);

  return (
    <section id="contact" aria-labelledby="contact-title" className="cs cy">
      <div className="cs__wrap">
        <ContactHead title="Type me a note." lead={`It's already in the machine. Type your note, press return, and it lands in ${FIRST}'s inbox. He replies within 1–2 working days.`} />

        <div className="cy__desk">
          <form ref={formEl} onSubmit={onSubmit} onFocus={onFocus} onInput={onInput} noValidate aria-label="Contact form" className="cy__form" data-tour="contact">
            <div className="cy__machine">
              <div className="cy__feed">
                <div ref={paper} className={`cy__paper ${status.type === 'sending' ? 'is-sending' : ''}`} style={{ translate: `${shift}px 0` }}>
                  {canDrag && (
                    <span ref={grip} className="cy__grip" aria-hidden="true">
                      <ArrowUp /> Pull to send
                    </span>
                  )}
                  <p className="cy__memo">
                    MEMO <span>To: {profile.name}</span>
                  </p>
                  <div className="cy__line">
                    <label htmlFor="name">From:</label>
                    <input {...field('name', 'cy__in')} autoComplete="name" placeholder="your name" maxLength={80} onBlur={() => form.setSignName(values.name.trim())} />
                  </div>
                  <FieldNote id="name" error={errors.name} className="cy__note" />
                  <div className="cy__line">
                    <label htmlFor="email">Email:</label>
                    <input {...field('email', 'cy__in')} type="email" autoComplete="email" inputMode="email" placeholder="you@company.com" maxLength={100} onBlur={form.onEmailBlur} />
                  </div>
                  <FieldNote id="email" error={errors.email} hint={emailHint(form, 'cy__suggest')} className="cy__note" />
                  <div className="cy__line">
                    <label htmlFor="subject">Re:</label>
                    <input {...field('subject', 'cy__in')} placeholder="what about?" maxLength={120} />
                  </div>
                  <FieldNote id="subject" error={errors.subject} className="cy__note" />
                  <label htmlFor="message" className="sr-only">
                    Message
                  </label>
                  <textarea {...field('message', 'cy__in cy__body')} rows={7} placeholder="Tell me about your project, role, or idea…" maxLength={2000} />
                  <FieldNote id="message" error={errors.message} className="cy__note" />
                  <p className="cy__sign" aria-hidden="true">
                    — {form.signName || '________'}
                    <i className="cy__caret" />
                  </p>
                </div>
              </div>

              <div className="cy__platen">
                <button
                  ref={lever}
                  type="button"
                  className="cy__lever"
                  onClick={() => !justDragged.current && carriageReturn()}
                  aria-label={focused === 'message' ? 'Carriage return: to the send key' : 'Carriage return: next line'}
                >
                  <span key={throws} className={`cy__arm ${throws ? 'is-thrown' : ''}`} aria-hidden="true" />
                </button>
                <i className="cy__knob" aria-hidden="true" />
                <span className="cy__roller" aria-hidden="true">
                  <span className="cy__scale">
                    <i style={{ left: `${(values.message.length / 2000) * 100}%` }} />
                  </span>
                </span>
                <i className="cy__knob" aria-hidden="true" />
              </div>

              <div className="cy__body-shell">
                <span className="cy__basket" aria-hidden="true">
                  {Array.from({ length: BARS }, (_, i) => (
                    <i key={i === strike.bar ? `s${strike.n}` : i} className={`cy__bar ${i === strike.bar && strike.n ? 'is-strike' : ''}`} style={{ '--a': `${(i - (BARS - 1) / 2) * 13}deg` }} />
                  ))}
                </span>
                <div className="cy__top">
                  <span key={ding} className={`cy__bell ${ding ? 'is-ding' : ''}`} aria-hidden="true">
                    <Bell />
                  </span>
                  <span className="cy__count" aria-hidden="true">
                    {values.message.length} / 2000
                  </span>
                  <div className="cy__lamps">
                    {CHECKS.map(([k, label]) => (
                      <button key={k} type="button" className={`cy__lamp ${okMap[k] ? 'is-ok' : ''}`} onClick={() => document.getElementById(k)?.focus()}>
                        <i aria-hidden="true" />
                        {LAMP[k]}
                        <span className="sr-only">
                          : {label} {okMap[k] ? '(done)' : '(to do)'}
                        </span>
                      </button>
                    ))}
                    <span className="cy__lamps-n">{okCount}/4</span>
                  </div>
                </div>
                <div className="cy__keys" role="group" aria-label="Quick subjects">
                  {SUBJECTS.map((t) => (
                    <button key={t} type="button" className="cy__key" aria-pressed={values.subject === t} onClick={() => form.pickSubject(t)}>
                      {t}
                    </button>
                  ))}
                </div>
                <div className="cy__bottom">
                  <span className="cy__brand" aria-hidden="true">
                    SA · Portable
                  </span>
                  <button ref={sendKey} type="submit" disabled={form.locked} aria-busy={form.isSubmitting} className="cy__return">
                    <SubmitLabel
                      form={form}
                      ready={
                        <>
                          Return to send <CornerDownLeft aria-hidden="true" />
                        </>
                      }
                      busy="Sending…"
                      done="Sent"
                    />
                  </button>
                </div>
              </div>
            </div>

            <Honeypot value={values.company_website} onChange={form.onChange} />
            <FormStatus status={status} className="cy__status" />
          </form>

          <div className="cy__side">
            <OutTray copy={copy} />
            <Rolodex />
          </div>
        </div>
      </div>
    </section>
  );
}
