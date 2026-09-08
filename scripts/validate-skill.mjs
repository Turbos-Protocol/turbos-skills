#!/usr/bin/env node

import { readFile, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

async function exists(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

const skillText = await readFile(join(root, 'SKILL.md'), 'utf8');
const frontmatterMatch = skillText.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
check(frontmatterMatch, 'SKILL.md must contain YAML frontmatter followed by a Markdown body');

if (frontmatterMatch) {
  const [, frontmatter, body] = frontmatterMatch;
  const name = frontmatter.match(/^name:\s*([^\n]+)$/m)?.[1]?.trim();
  const description = frontmatter.match(/^description:\s*([^\n]+)$/m)?.[1]?.trim();
  const version = frontmatter.match(/^\s{2}version:\s*"([^"]+)"$/m)?.[1];

  check(Boolean(name), 'frontmatter.name is required');
  check(Boolean(description), 'frontmatter.description is required');
  check(name === 'turbos-skills', 'frontmatter.name must match the skill directory name');
  check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name ?? ''), 'frontmatter.name has an invalid format');
  check((name?.length ?? 0) <= 64, 'frontmatter.name must not exceed 64 characters');
  check((description?.length ?? 0) <= 1024, 'frontmatter.description must not exceed 1024 characters');
  check(!/[<>]/.test(description ?? ''), 'frontmatter.description must not contain XML tags');
  check(body.split('\n').length < 500, 'SKILL.md body must stay below 500 lines');

  const meta = JSON.parse(await readFile(join(root, '_meta.json'), 'utf8'));
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  check(version === meta.version, 'SKILL.md metadata.version and _meta.json version must match');
  check(version === pkg.version, 'SKILL.md metadata.version and package.json version must match');
  check(meta.slug === 'turbos', '_meta.json must retain the ClawHub slug "turbos"');
}

const markdownFiles = [
  'SKILL.md',
  'README.md',
  'references/setup-and-migration.md',
  'references/pools-and-liquidity.md',
  'references/trading.md',
  'references/positions.md',
  'references/utilities.md',
  'references/vaults.md',
];

for (const relativeFile of markdownFiles) {
  const absoluteFile = join(root, relativeFile);
  check(await exists(absoluteFile), `${relativeFile} is missing`);
  if (!(await exists(absoluteFile))) continue;

  const text = await readFile(absoluteFile, 'utf8');
  for (const match of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const target = match[1];
    if (/^(?:https?:|#)/.test(target)) continue;
    const path = resolve(dirname(absoluteFile), target.split('#')[0]);
    check(await exists(path), `${relativeFile} links to missing file: ${target}`);
  }
}

const openaiYaml = await readFile(join(root, 'agents/openai.yaml'), 'utf8');
check(openaiYaml.includes('$turbos-skills'), 'agents/openai.yaml default_prompt must mention $turbos-skills');

const evals = JSON.parse(await readFile(join(root, 'evals/evals.json'), 'utf8'));
check(evals.skill === 'turbos-skills', 'evals/evals.json must target turbos-skills');
check(Array.isArray(evals.cases) && evals.cases.length >= 3, 'at least three evaluation cases are required');
check(evals.cases?.every((item) => item.prompt && item.expectations?.length), 'every evaluation needs a prompt and expectations');

if (errors.length) {
  console.error(`Skill validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Skill validation passed (${markdownFiles.length} Markdown files, ${evals.cases.length} evals).`);
}
