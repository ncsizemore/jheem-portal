import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { shieldLocations } from '@/config/shield';

export const metadata: Metadata = {
  title: 'SHIELD | JHEEM Portal',
  robots: { index: false, follow: false },
};

/** SHIELD pages exist only where a release of its results is bound. */
export default function ShieldLayout({ children }: { children: ReactNode }) {
  if (!shieldLocations.length) notFound();
  return children;
}
