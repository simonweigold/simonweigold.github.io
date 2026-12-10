export type Experience = {
  id: string;
  role: string;
  company: string;
  date: string;
  desc: string;
  skills: string[];
};

export type Project = {
  id: string;
  title: string;
  desc: string;
  link: string;
  tech: string[];
};

export const experiences: Experience[] = [
  {
    id: "e1",
    role: "Software Engineer",
    company: "Coop Rechtsschutz",
    date: "2025 – Present",
    desc: "Helping legal professionals work more efficiently via modern web stacks and cloud infrastructure.",
    skills: ["Python", "FastAPI", "Google ADK", "JavaScript", "Vue", "PostgreSQL", "Knowledge Graphs", "DevOps", "Git", "Docker", "Terraform", "GCP"],
  },
  {
    id: "e2",
    role: "Data Engineer",
    company: "University of Lucerne",
    date: "2023 – 2025",
    desc: "Building an online platform for legal data ingestion, processing, and distribution.",
    skills: ["Python", "FastAPI", "PostgreSQL", "Airtable", "Azure", "SCRUM"],
  },
  {
    id: "e3",
    role: "NLP Researcher",
    company: "University of Lucerne",
    date: "2024",
    desc: "Applied BERT to research digital payments from a sociological perspective.",
    skills: ["Python", "PyTorch", "Data Science", "NLP", "BERT", "PostgreSQL", "DevOps", "Azure"],
  },
  {
    id: "e4",
    role: "Junior Data Scientist",
    company: "aserto",
    date: "2020 – 2023",
    desc: "Evidence-based business analytics. Rised from intern to junior, delivering insights with R and SPSS.",
    skills: ["R", "SPSS", "VBA", "Data Science", "Statistics", "Data Visualization"],
  },
  {
    id: "e5",
    role: "Market Research Intern",
    company: "Ipsos",
    date: "2021",
    desc: "Quantitative market research delivering insights to FMCG and innovation clients.",
    skills: ["Quantitative Research", "Market Analysis", "Statistics", "Data Visualization"],
  },
];

export const projects: Project[] = [
  {
    id: "p1",
    title: "CLERK",
    desc: "AI system enabling collective production and validation of LLM-based application workflows.",
    link: "https://openclerk.ch",
    tech: ["React", "FastAPI", "Langchain", "Langgraph", "Supabase", "Docker", "Azure"],
  },
  {
    id: "p2",
    title: "Trailventure",
    desc: "Blog website documenting my running journey. Built for mobile publishing on the go.",
    link: "https://trailventure.net",
    tech: ["React", "Express", "Node", "MongoDB", "Docker", "Azure"],
  },
  {
    id: "p3",
    title: "CoLD Case Analyzer",
    desc: "LLMs and AI agents automating analysis of court decisions for legal researchers.",
    link: "https://github.com/choice-of-Law-Dataverse/cold-case-analysis",
    tech: ["Python", "Langchain", "Langgraph", "GPT", "Streamlit"],
  },
  {
    id: "p4",
    title: "Choice of Law Dataverse",
    desc: "Open-access platform for private international law research data and tooling.",
    link: "https://www.choiceoflawdataverse.com/",
    tech: ["PostgreSQL", "Airtable", "Azure", "Python", "FastAPI", "Nuxt.JS"],
  },
  {
    id: "p5",
    title: "Digital Payments NLP",
    desc: "NLP, BERTopic, and GPT analysis of digital payments industry discourse.",
    link: "https://github.com/simonweigold/business-reports-nlp",
    tech: ["Python", "BERTopic", "HuggingFace", "GPT", "PostgreSQL", "Azure"],
  },
  {
    id: "p6",
    title: "Spotify Network Analysis",
    desc: "Examined how artist collaboration networks influence musical success via data mining and SNA.",
    link: "https://github.com/simonweigold/spotify-charts-network",
    tech: ["R", "Python", "SNA", "Regression", "Spotify API"],
  },
  {
    id: "p7",
    title: "Twitter Sentiment Analysis",
    desc: "Public discourse analysis on Elon Musk's Twitter acquisition using roBERTa and VADER.",
    link: "https://github.com/simonweigold/twitter-sentiment-analysis",
    tech: ["Python", "roBERTa", "VADER", "NLTK"],
  },
];

/**
 * The stack, grouped by what each thing actually is.
 *
 * Every entry fits exactly one group. The groups are not visual
 * decoration: they tell the reader what kind of thing they are
 * looking at, which is the information a flat list of 39 names
 * throws away.
 */
export type SkillCategory =
  | "language"
  | "framework"
  | "platform"
  | "discipline";

export const SKILL_CATEGORIES: {
  key: SkillCategory;
  label: string;
}[] = [
  { key: "language", label: "Languages" },
  { key: "framework", label: "Frameworks" },
  { key: "platform", label: "Platforms" },
  { key: "discipline", label: "Practice" },
];

export const skills: { name: string; category: SkillCategory }[] = [
  // Languages
  { name: "Python", category: "language" },
  { name: "R", category: "language" },
  { name: "JavaScript", category: "language" },

  // Frameworks
  { name: "Pandas", category: "framework" },
  { name: "NumPy", category: "framework" },
  { name: "SciPy", category: "framework" },
  { name: "Scikit-learn", category: "framework" },
  { name: "Keras", category: "framework" },
  { name: "PyTorch", category: "framework" },
  { name: "Langchain", category: "framework" },
  { name: "Langgraph", category: "framework" },
  { name: "Google ADK", category: "framework" },
  { name: "FastAPI", category: "framework" },
  { name: "Flask", category: "framework" },
  { name: "Pydantic", category: "framework" },
  { name: "Pytest", category: "framework" },
  { name: "Tidyverse", category: "framework" },
  { name: "Shiny", category: "framework" },
  { name: "React", category: "framework" },
  { name: "Nuxt", category: "framework" },
  { name: "Nuxt.JS", category: "framework" },
  { name: "Vue", category: "framework" },
  { name: "Express", category: "framework" },
  { name: "Node", category: "framework" },
  { name: "Streamlit", category: "framework" },
  { name: "BERT", category: "framework" },
  { name: "BERTopic", category: "framework" },
  { name: "roBERTa", category: "framework" },
  { name: "HuggingFace", category: "framework" },
  { name: "NLTK", category: "framework" },
  { name: "VADER", category: "framework" },
  { name: "GPT", category: "framework" },

  // Platforms
  { name: "PostgreSQL", category: "platform" },
  { name: "SQL Server", category: "platform" },
  { name: "MongoDB", category: "platform" },
  { name: "Airtable", category: "platform" },
  { name: "Supabase", category: "platform" },
  { name: "Spotify API", category: "platform" },
  { name: "Terraform", category: "platform" },
  { name: "Git", category: "platform" },
  { name: "Docker", category: "platform" },
  { name: "Kubernetes", category: "platform" },
  { name: "Azure", category: "platform" },
  { name: "GCP", category: "platform" },
  { name: "Cloudflare", category: "platform" },

  // Practice
  { name: "DevOps", category: "discipline" },
  { name: "Data Science", category: "discipline" },
  { name: "NLP", category: "discipline" },
  { name: "Network Analysis", category: "discipline" },
  { name: "Statistics", category: "discipline" },
  { name: "Regression", category: "discipline" },
  { name: "SNA", category: "discipline" },
  { name: "Knowledge Graphs", category: "discipline" },
  { name: "Data Visualization", category: "discipline" },
  { name: "Quantitative Research", category: "discipline" },
  { name: "Market Analysis", category: "discipline" },
  { name: "SPSS", category: "discipline" },
  { name: "VBA", category: "discipline" },
  { name: "SCRUM", category: "discipline" },
];

export const skillNames: string[] = skills.map((s) => s.name);

/** The category of a tool. Anything not in the list is a practice,
    which is the safest default for a name that is not a tool. */
export const skillCategory = (s: string): SkillCategory =>
  skills.find((x) => x.name === s)?.category ?? "discipline";

export const education = [
  {
    degree: "MA Computational Social Sciences",
    school: "University of Lucerne",
    date: "2022 – 2024",
  },
  {
    degree: "BA Media Management",
    school: "HMTM Hannover",
    date: "2019 – 2022",
  },
];

export const contact = [
  { label: "GitHub", href: "https://github.com/simonweigold" },
  { label: "LinkedIn", href: "https://linkedin.com/in/simonweigold" },
  { label: "Trailventure", href: "https://trailventure.net" },
];
