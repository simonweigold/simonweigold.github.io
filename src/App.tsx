import Ground from "./components/Ground";
import Figure from "./components/Figure";
import useReveal from "./hooks/useReveal";
import {
  SKILL_CATEGORIES,
  contact,
  education,
  experiences,
  projects,
  skillCategory,
  skills,
} from "./data";

export default function App() {
  useReveal();

  return (
    <>
      <Ground />

      <main className="page" id="top">
        <Figure />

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
                        <span className={`tag tag--${skillCategory(s)}`}>
                          {s}
                        </span>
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
              Seven projects that show what I do.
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
                        <span className={`tag tag--${skillCategory(t)}`}>
                          {t}
                        </span>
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
              Fifty-nine tools, sorted by what they are.
            </h2>
          </div>

          <div className="stack">
            <ul className="stack__legend">
              {SKILL_CATEGORIES.map((c) => (
                <li key={c.key}>
                  <i aria-hidden="true" />
                  {c.label}
                </li>
              ))}
            </ul>

            <ul className="stack__items">
              {skills.map((s) => (
                <li key={s.name}>
                  <span className={`tag tag--${s.category}`}>{s.name}</span>
                </li>
              ))}
            </ul>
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
