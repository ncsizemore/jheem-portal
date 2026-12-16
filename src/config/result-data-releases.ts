import releases from './result-data-releases.json';
import previews from './preview-result-releases.json';
import type { ResultReleaseBinding } from '@/types/result-data';

// Unpublished studies on an unlisted branch preview. Their files are public on the CDN
// at an unadvertised path; the presenter approved this for the SHIELD preview (2026-12-15).
const preview: Record<string, ResultReleaseBinding> = previews;

// Results on one machine only. scripts/prepare-shield-local.ts writes this to the
// git-ignored .env.local; never set it in a hosted environment.
const local: Record<string, ResultReleaseBinding> = JSON.parse(
  process.env.NEXT_PUBLIC_LOCAL_RESULT_RELEASES || '{}',
);

// Deliberately pinned at release time. Publishing new files alone does not
// change the scientific results seen by an already deployed portal.
// A pinned public release always wins, then a local binding, then a preview.
export const resultDataReleases: Record<string, ResultReleaseBinding> = {
  ...preview,
  ...local,
  ...releases,
};
