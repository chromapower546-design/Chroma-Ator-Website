/**
 * Job posting helpers.
 *
 * Older job documents stored the full description, responsibilities and
 * qualifications inside the single `requirements` text field with headings
 * such as "Job Description" / "Key Responsibilities". These helpers split that
 * legacy shape on read so the public careers page and the admin editor can
 * work with dedicated fields without rewriting existing documents.
 */

const SECTION_PATTERNS = [
  { key: 'description', pattern: /^(job description|about the role|role overview|position overview)$/i },
  { key: 'responsibilities', pattern: /^(key responsibilities|responsibilities|key duties|duties)$/i },
  {
    key: 'requirements',
    pattern: /^(required qualifications?(?:\s*(?:&|and)\s*skills)?|qualifications?(?:\s*(?:&|and)\s*skills)?|preferred skills|requirements|desired skills|key skills|skills)$/i,
  },
];

function headingKey(line) {
  const cleaned = String(line || '')
    .replace(/^[\s#*_]+/, '')
    .replace(/[:\s*_]+$/, '')
    .trim();
  if (!cleaned || cleaned.length > 70) return null;
  for (const { key, pattern } of SECTION_PATTERNS) {
    if (pattern.test(cleaned)) return key;
  }
  return null;
}

function collapseBlankLines(lines) {
  const out = [];
  let blank = false;
  for (const line of lines) {
    if (line.trim()) {
      out.push(line.replace(/\s+$/, ''));
      blank = false;
    } else if (!blank) {
      out.push('');
      blank = true;
    }
  }
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.join('\n');
}

function parseLegacyRequirements(raw) {
  const lines = String(raw || '').replace(/\r\n?/g, '\n').split('\n');
  const sections = { preamble: [], description: [], responsibilities: [], requirements: [] };
  let current = 'preamble';
  let sawHeading = false;

  for (const line of lines) {
    const key = headingKey(line);
    if (key) {
      sawHeading = true;
      if (key === 'requirements' && sections.requirements.some((l) => l.trim())) {
        sections.requirements.push('', line.trim());
      }
      current = key;
      continue;
    }
    sections[current].push(line);
  }

  if (!sawHeading) return null;

  const description = collapseBlankLines(sections.description);
  const responsibilities = sections.responsibilities
    .map((line) => line.replace(/^[\s\-*•–—]+/, '').trim())
    .filter(Boolean);
  const requirementLines = [...sections.preamble];
  if (requirementLines.some((l) => l.trim()) && sections.requirements.some((l) => l.trim())) {
    requirementLines.push('');
  }
  requirementLines.push(...sections.requirements);
  const requirements = collapseBlankLines(requirementLines);

  if (!description && !responsibilities.length) return null;
  return { description, responsibilities, requirements };
}

function normalizeJobForClient(doc) {
  if (!doc) return doc;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const hasDescription = typeof plain.description === 'string' && plain.description.trim().length > 0;
  const hasResponsibilities = Array.isArray(plain.responsibilities) && plain.responsibilities.length > 0;
  if (hasDescription || hasResponsibilities) return plain;

  const parsed = parseLegacyRequirements(plain.requirements);
  if (!parsed) return plain;
  return { ...plain, ...parsed };
}

module.exports = {
  normalizeJobForClient,
  parseLegacyRequirements,
};
