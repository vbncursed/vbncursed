import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is missing. Keeping any existing data; the renderer can use sample data.');
  process.exit(0);
}

const { username } = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
const output = new URL('./data/github.json', import.meta.url);
const temporary = new URL(`./data/github.${process.pid}.tmp`, import.meta.url);

const query = `
  query ProfileCards($login: String!, $after: String, $withActivity: Boolean!) {
    user(login: $login) {
      followers @include(if: $withActivity) { totalCount }
      contributionsCollection @include(if: $withActivity) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays { date weekday contributionCount contributionLevel }
          }
        }
      }
      repositories(first: 30, after: $after, ownerAffiliations: [OWNER], privacy: PUBLIC, isFork: false) {
        totalCount
        pageInfo { hasNextPage endCursor }
        nodes {
          stargazerCount
          languages(first: 100) { edges { size node { name color } } }
        }
      }
    }
  }
`;

async function getPage(after, withActivity) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards',
    },
    body: JSON.stringify({ query, variables: { login: username, after, withActivity } }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GitHub GraphQL returned HTTP ${response.status}`);
  const payload = await response.json();
  if (payload.errors?.length) throw new Error(payload.errors.map(({ message }) => message).join('\n'));
  if (!payload.data?.user) throw new Error(`GitHub user not found: ${username}`);
  return payload.data.user;
}

const first = await getPage(null, true);
const activity = first.contributionsCollection;
const languages = new Map();
let stars = 0;
let repositories = first.repositories;
while (true) {
  for (const repository of repositories.nodes) {
    stars += repository.stargazerCount;
    for (const { size, node: { name, color } } of repository.languages?.edges ?? []) {
      const bytes = (languages.get(name)?.bytes ?? 0) + size;
      languages.set(name, { name, color, bytes });
    }
  }
  if (!repositories.pageInfo.hasNextPage) break;
  const cursor = repositories.pageInfo.endCursor;
  if (!cursor) throw new Error('GitHub returned a repository page without a cursor.');
  repositories = (await getPage(cursor, false)).repositories;
}

const data = {
  username,
  stats: {
    commits: activity.totalCommitContributions,
    prs: activity.totalPullRequestContributions,
    issues: activity.totalIssueContributions,
    stars,
    repos: first.repositories.totalCount,
    followers: first.followers.totalCount,
  },
  calendar: activity.contributionCalendar,
  languages: [...languages.values()].sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name, 'en')),
};

await mkdir(new URL('./data/', import.meta.url), { recursive: true });
await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`);
await rename(temporary, output);
console.log(`Fetched GitHub data for @${username}.`);
