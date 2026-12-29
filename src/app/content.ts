/** Everything the page says, in one place. Edit here; the components only lay it out. */

export const profile = {
  name: 'Jawad Altaf',
  email: 'jawadaltaf665@gmail.com',
  phone: '+92 301 5155665',
  phoneHref: 'tel:+923015155665',
  whatsapp: 'https://wa.me/923015155665',
  linkedin: 'https://www.linkedin.com/in/jawad-altaf',
  github: 'https://github.com/jawadaltaf665',
  cv: 'Jawad-Altaf-Software-Engineer.pdf',
};

export interface LayerStep {
  name: string;
  text: string;
  tools: string[];
}

/** The four layers of the 3D stack, top to bottom. */
export const layers: LayerStep[] = [
  {
    name: 'Interface',
    text: 'It starts with a click. I build the screens people work in all day: hiring boards, leave requests, stock lists and dashboards.',
    tools: ['Angular', 'TypeScript', 'React', 'SCSS', 'Bootstrap'],
  },
  {
    name: 'API',
    text: 'The request reaches a REST endpoint, where it is validated, authorised and matched to the right tenant.',
    tools: ['ASP.NET Core Web API', 'ASP.NET Zero', 'C#', 'Multi-tenancy'],
  },
  {
    name: 'Domain and data access',
    text: 'Business rules live here, kept apart from the framework so they stay easy to read, test and change.',
    tools: ['Entity Framework Core', 'Clean Architecture', 'SOLID'],
  },
  {
    name: 'Database',
    text: 'Then the query runs. I write the SQL and stored procedures, and find out why when one is slow.',
    tools: ['SQL Server', 'PostgreSQL', 'Stored procedures', 'Query optimisation'],
  },
];

export interface Stage {
  name: string;
  text: string;
}

export const hiringStages: Stage[] = [
  { name: 'Applied', text: 'A candidate enters the pipeline against a job posting.' },
  { name: 'Screening', text: 'The profile is reviewed before anyone books time.' },
  { name: 'Interview', text: 'Interviews are scheduled and feedback is recorded.' },
  { name: 'Offer', text: 'The chosen candidate moves to an offer.' },
  { name: 'Hired', text: 'The record transfers into the people system as an employee.' },
];

export interface Link {
  label: string;
  href: string;
}

export interface Project {
  id: string;
  name: string;
  text: string;
  tools: string[];
  links: Link[];
}

export const ats: Project = {
  id: 'ats',
  name: 'Hiring system',
  text: 'An applicant tracking system inside Solvefy’s multi-tenant people platform. I built the full module: entities, application services and Angular screens. It is live, and Solvefy uses it for its own hiring.',
  tools: ['ASP.NET Zero', 'Angular', 'EF Core', 'SQL Server'],
  links: [],
};

export const invomir: Project = {
  id: 'invomir',
  name: 'InvoMir',
  text: 'Invoicing for freelancers and small teams. One .NET API serves an Angular web app and an Expo mobile app, with Stripe payments, PDF invoices and background jobs that send reminders and flag overdue bills.',
  tools: ['.NET 10', 'Angular', 'PostgreSQL', 'React Native', 'Stripe', 'Hangfire'],
  links: [
    { label: 'Landing site', href: 'https://invomir.vercel.app' },
    { label: 'Code', href: 'https://github.com/JawadAltaf665/invomir' },
  ],
};

export const interviewmate: Project = {
  id: 'interviewmate',
  name: 'InterviewMate',
  text: 'A Windows app for practising job interviews out loud. An AI interviewer reads your CV, asks follow-up questions by voice, then scores the transcript. No account and no server: your data stays on your computer.',
  tools: ['Angular', 'Electron', 'TypeScript', 'Gemini Live API'],
  links: [
    { label: 'Download', href: 'https://github.com/JawadAltaf665/interviewmate/releases/latest' },
    { label: 'Code', href: 'https://github.com/JawadAltaf665/interviewmate' },
  ],
};

export const ielts: Project = {
  id: 'ielts',
  name: 'IELTS LMS AI',
  text: 'A multi-tenant learning platform for IELTS preparation, designed as a modular monolith with CQRS and domain-driven design. AI agents tutor, examine and plan lessons. The backend phases are complete and the frontend is in progress.',
  tools: ['.NET 10', 'PostgreSQL', 'Redis', 'MediatR', 'Hangfire'],
  links: [{ label: 'Code', href: 'https://github.com/JawadAltaf665/ielts-lms-ai' }],
};

/** Source files per module in IELTSLms.Domain, counted from the repository. */
export const ieltsModules = [
  { name: 'Billing', files: 37 },
  { name: 'Identity', files: 32 },
  { name: 'AI', files: 19 },
  { name: 'Tenancy', files: 14 },
  { name: 'Grammar', files: 9 },
  { name: 'Writing', files: 8 },
  { name: 'Speaking', files: 8 },
  { name: 'Reading', files: 8 },
  { name: 'Learning', files: 8 },
  { name: 'Listening', files: 7 },
  { name: 'Assessment', files: 7 },
  { name: 'Vocabulary', files: 6 },
];

export interface Job {
  company: string;
  role: string;
  dates: string;
  points: string[];
}

export const jobs: Job[] = [
  {
    company: 'Solvefy',
    role: 'Junior Software Engineer',
    dates: 'Aug 2025 – Present',
    points: [
      'Built the hiring system end to end, from entities to Angular screens.',
      'Built the backend of Planner, a Jira-style project tool, with the team: APIs, data model and business logic.',
      'Ship features and fixes across the people management system, and contributed to its UI revamp.',
      'Write and tune SQL queries and stored procedures, and trace production errors to their cause.',
    ],
  },
  {
    company: 'Xameer Software Technology',
    role: 'Associate Software Engineer',
    dates: 'Feb 2024 – Jul 2025',
    points: [
      'Worked on leave management for a workforce system: applications, balances, approvals and history.',
      'Worked on product and stock management for an inventory system.',
      'Built and maintained REST endpoints with ASP.NET Core and Entity Framework Core.',
    ],
  },
];

export const education = {
  degree: 'BS Computer Science',
  school: 'University of Gujrat',
  dates: '2019 – 2023',
};
