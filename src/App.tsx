import { useMemo, useState } from "react";

import Ground from "./components/Ground";
import useReveal from "./hooks/useReveal";
import {
  SKILL_CATEGORIES,
  contact,
  education,
  experiences,
  projects,
  skills,
} from "./data";

export default function App() {
  useReveal();

  // One skill is selected at a time. "null" is the resting state.
  // Picking a skill anywhere on the page highlights it everywhere it
  // appears, so the answer to "where have I used this" is one click.
  const [selected, setSelected] = useState<string | null>(null);

  const toggle = (name: string) =>
    setSelected((cur) => (cur === name ? null : name));

  // Everything the selected skill appears in, and where.
  const usage = useMemo(() => {
    if (!selected) return null;
    return {
      roles: experiences.filter((e) => e.skills.includes(selected)),
      projects: projects.filter((p) => p.tech.includes(selected)),
    };
  }, [selected]);

  return (
    <>
      <Ground />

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
            <p className="hero__meta">Lucerne, Switzerland</p>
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
                          className={`tag${
                            selected === s ? " tag--on" : ""
                          }`}
                          onClick={() => toggle(s)}
                          aria-pressed={selected === s}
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
                <div className="plate__body">
                  <p className="plate__desc">{p.desc}</p>
                  <ul className="taglist taglist--spaced">
                    {p.tech.map((t) => (
                      <li key={t}>
                        <button
                          type="button"
                          className={`tag${selected === t ? " tag--on" : ""}`}
                          onClick={() => toggle(t)}
                          aria-pressed={selected === t}
                        >
                          {t}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="plate__foot">
                    <a
                      className="plate__link"
                      href={p.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Visit <span aria-hidden="true">↗</span>
                      <span className="sr-only">{p.title}</span>
                    </a>
                  </div>
                </div>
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

          <div className="stack">
            {SKILL_CATEGORIES.map((cat) => {
              const items = skills.filter((s) => s.category === cat.key);
              return (
                <div className="stack__group" key={cat.key}>
                  <div className="stack__head">
                    <h3 className="stack__label">{cat.label}</h3>
                    <p className="stack__note">{cat.note}</p>
                  </div>
                  <ul className="stack__items">
                    {items.map((s) => (
                      <li key={s.name}>
                        <button
                          type="button"
                          className={`chip${
                            selected === s.name ? " chip--on" : ""
                          }`}
                          onClick={() => toggle(s.name)}
                          aria-pressed={selected === s.name}
                        >
                          {s.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <div className="stack__result" role="status">
            {selected && usage ? (
              <>
                <p className="stack__result-line">
                  <b>{selected}</b> appears in{" "}
                  {usage.roles.length === 0 && usage.projects.length === 0
                    ? "no role or project listed here"
                    : [
                        usage.roles.length
                          ? `${usage.roles.length} ${
                              usage.roles.length === 1 ? "role" : "roles"
                            }`
                          : null,
                        usage.projects.length
                          ? `${usage.projects.length} ${
                              usage.projects.length === 1 ? "project" : "projects"
                            }`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" and ")}
                  .
                </p>
                <button
                  type="button"
                  className="plate__link plate__link--button"
                  onClick={() => setSelected(null)}
                >
                  Clear selection
                </button>
              </>
            ) : (
              <p className="stack__result-line">
                Pick a tool to see where you have used it.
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
        </section>
      </main>
    </>
  );
}
