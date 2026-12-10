import { useEffect, useState } from "react";

import Ground from "./components/Ground";
import FieldTrace from "./components/FieldTrace";
import useReveal from "./hooks/useReveal";
import {
  contact,
  education,
  experiences,
  projects,
  skillCategory,
  skills,
} from "./data";

const SECTIONS = [
  { id: "work", label: "Work" },
  { id: "projects", label: "Projects" },
  { id: "stack", label: "Stack" },
  { id: "elsewhere", label: "Elsewhere" },
];

export default function App() {
  useReveal();

  // The skills field filters by the experience or project you pick.
  // "All" is the resting state.
  const [filter, setFilter] = useState<string | null>(null);

  // Keep the filter valid if the picked item scrolls away.
  useEffect(() => {
    if (!filter) return;
    const stillThere =
      experiences.some((e) => e.skills.includes(filter)) ||
      projects.some((p) => p.tech.includes(filter));
    if (!stillThere) setFilter(null);
  }, [filter]);

  const activeSet =
    filter === null
      ? null
      : new Set(
          experiences.find((e) => e.skills.includes(filter))?.skills ??
            projects.find((p) => p.tech.includes(filter))?.tech ??
            [],
        );

  return (
    <>
      <Ground />

      <header className="folio">
        <a className="folio__mark" href="#top">
          Simon Weigold<span>/</span>Portfolio
        </a>
        <nav className="folio__nav" aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#projects">Projects</a>
          <a href="#stack">Stack</a>
          <a href="#elsewhere">Contact</a>
        </nav>
      </header>

      <main className="page" id="top">
        {/* ─── Hero ─── */}
        <section className="hero wrap">
          <h1 className="hero__title">
            <span className="line">
              <span>Simon</span>
            </span>
            <span className="line">
              <span>Weigold</span>
            </span>
          </h1>

          <p className="hero__role">
            <span className="hero__role-accent">Software Engineer</span>
            <span className="hero__role-rest">
              &amp; Computational Social Scientist
            </span>
          </p>

          <div className="hero__foot">
            <p className="body">
              Building tools at the intersection of law, language, and machine
              learning. Away from the screen,{" "}
              <a
                className="link-plain"
                href="https://trailventure.net"
                target="_blank"
                rel="noopener noreferrer"
              >
                Trailventure
              </a>
              .
            </p>
            <p className="hero__meta">
              Lucerne, Switzerland
              <br />
              Available for work
            </p>
          </div>
        </section>

        {/* ─── Experience ─── */}
        <section className="section wrap" id="work">
          <div className="head">
            <p className="label">Work</p>
            <h2 className="display display--lg">
              Five years moving between data, law and the web.
            </h2>
          </div>

          <div className="field">
            {experiences.map((exp) => (
              <article className="field__row" key={exp.id}>
                <div className="reveal">
                  <p className="field__when nums">{exp.date}</p>
                  <p className="field__org">{exp.company}</p>
                </div>
                <div>
                  <h3 className="field__role reveal reveal--d1">{exp.role}</h3>
                  <p className="field__desc reveal reveal--d2">{exp.desc}</p>
                  <ul className="taglist reveal reveal--d3">
                    {exp.skills.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          className="tag"
                          onClick={() => setFilter(s)}
                        >
                          {s}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ─── Projects ─── */}
        <section className="section wrap" id="projects">
          <div className="head">
            <p className="label">Projects</p>
            <h2 className="display display--lg">
              Things built to answer a question.
            </h2>
          </div>

          <div className="plates">
            {projects.map((p) => (
              <article className="plate reveal" key={p.id}>
                <h3 className="plate__title">{p.title}</h3>
                <p className="plate__desc">{p.desc}</p>
                <ul className="taglist taglist--spaced">
                  {p.tech.map((t) => (
                    <li key={t}>
                      <span className="tag">{t}</span>
                    </li>
                  ))}
                </ul>
                <a
                  className="plate__link"
                  href={p.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Visit <span aria-hidden="true">↗</span>
                  <span className="sr-only">{p.title}</span>
                </a>
              </article>
            ))}
          </div>
        </section>

        {/* ─── Stack ─── */}
        <section className="section wrap" id="stack">
          <div className="head">
            <p className="label">Stack</p>
            <h2 className="display display--lg">
              The tools, and where they came from.
            </h2>
          </div>

          <div className="reveal">
            <ul className="skills">
              {skills.map((s) => {
                const cat = skillCategory(s);
                const muted = activeSet !== null && !activeSet.has(s);
                return (
                  <li
                    key={s}
                    className={`skills__item skills__item--${cat}${
                      muted ? " skills__item--muted" : ""
                    }`}
                  >
                    {s}
                  </li>
                );
              })}
            </ul>
            <p className="skills__note" role="status">
              {filter
                ? `Highlighting what ${filter} appears in.`
                : "Pick any tool above to see where it shows up."}
            </p>
            {filter && (
              <p>
                <button
                  type="button"
                  className="plate__link plate__link--button"
                  onClick={() => setFilter(null)}
                >
                  Clear filter
                </button>
              </p>
            )}
          </div>
        </section>

        {/* ─── Elsewhere + Close ─── */}
        <section className="section wrap" id="elsewhere">
          <div className="split">
            <div>
              <p className="label reveal">Education</p>
              {education.map((e) => (
                <div className="degree reveal" key={e.degree}>
                  <p className="degree__name">{e.degree}</p>
                  <p className="degree__school">{e.school}</p>
                  <p className="degree__date nums">{e.date}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="label reveal">Elsewhere</p>
              <ul className="links reveal">
                {contact.map((c) => (
                  <li key={c.label}>
                    <a href={c.href} target="_blank" rel="noopener noreferrer">
                      {c.label}
                      <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="close">
            <p className="label reveal">Get in touch</p>
            <h2 className="close__line reveal">
              Let&apos;s build something worth reading.
            </h2>
            <a className="close__mail reveal" href="mailto:simonw750@gmail.com">
              simonw750@gmail.com
            </a>
            <p className="close__colophon">
              Simon Weigold &middot; Lucerne &middot; Grain and type
            </p>
          </div>
        </section>
      </main>

      <FieldTrace sections={SECTIONS} />
    </>
  );
}
