import './expShared.css';

/** The section heading every Experience version shares (same pattern as Skills and About). */
export default function ExpHead({ title, lead }) {
  return (
    <header className="xh">
      <p className="xh__eyebrow">Experience</p>
      <h2 id="experience-title" className="xh__title">
        {title}
      </h2>
      <p className="xh__lead">{lead}</p>
    </header>
  );
}
