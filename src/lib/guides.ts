import { mkdir, writeFile } from 'node:fs/promises';
import { candidates, common, employers } from './copy';
import { email, employerLanguages, phone, workerLanguages } from './site';

export async function writeGuides(dir: URL, origin: string, jobs: boolean) {
  const pages = jobs
    ? workerLanguages.map(locale => ({ ...locale, copy: candidates[locale.lang] }))
    : employerLanguages.map(locale => ({ ...locale, copy: employers[locale.lang] }));
  const index = [
    jobs ? '# Gastronom Jobs' : '# Gastronom Connect',
    jobs
      ? '> Hospitality jobs in Slovenia for job seekers. Applications are free. Current openings are shared in the official Viber group, not listed on this site.'
      : '> Hospitality recruitment for employers in Slovenia. Contact Vedran to discuss staffing needs and recruitment terms.',
    '## Guides by language',
  ];
  await mkdir(new URL('guides/', dir), { recursive: true });

  const links = [];
  for (const { lang, label, path, copy } of pages) {
    const source = new URL(path, origin);
    const file = `guides/${lang}.md`;
    const t = common[lang];
    const sections = [
      `# [${copy.title}](${source})`,
      copy.description,
      ...('roles' in copy ? [
        `## ${copy.rolesTitle}`, copy.roles.join(', '),
        `## ${copy.termsLabel}`, ...copy.terms,
        `## ${copy.processTitle}`, copy.processText,
      ] : [
        copy.highlights.join(' · '),
        `## [${copy.groupTitle}](${source}#viber)`, copy.groupText,
        `## ${copy.warningTitle}`, copy.warningText,
        `## ${t.processNav}`,
      ]),
      ...copy.steps.map(([step, detail], i) => `### ${i + 1}. ${step}\n\n${detail}`),
      `## ${t.faqTitle}`,
      ...copy.faq.map(([question, answer]) => `### ${question}\n\n${answer}`),
      `## [${t.official}](${source}#kontakt)`,
      `Vedran Gabrić, ${phone}, [${email}](mailto:${email})`,
    ];
    await writeFile(new URL(file, dir), sections.join('\n\n') + '\n');
    links.push(`- [${label}](${new URL(file, origin)}): [${copy.title}](${source})`);
  }
  await writeFile(new URL('llms.txt', dir), [...index, links.join('\n')].join('\n\n') + '\n');
}
