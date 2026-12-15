import releases from './result-data-releases.json';
import type { ResultReleaseBinding } from '@/types/result-data';

// Unpublished results for work on one machine. scripts/prepare-shield-local.ts
// writes this to the git-ignored .env.local; never set it in a hosted
// environment. A pinned public release always wins over a local one.
const local: Record<string, ResultReleaseBinding> = JSON.parse(
  process.env.NEXT_PUBLIC_LOCAL_RESULT_RELEASES || '{}',
);

// Deliberately pinned at release time. Publishing new files alone does not
// change the scientific results seen by an already deployed portal.
export const resultDataReleases: Record<string, ResultReleaseBinding> = {
  ...local,
  ...releases,
};
