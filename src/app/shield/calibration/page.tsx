import { notFound } from 'next/navigation';
import ShieldFitExplorer from '@/components/shield/ShieldFitExplorer';
import { shieldShowsModelFit } from '@/config/shield';

export const metadata = { title: 'Model fit | SHIELD | JHEEM Portal' };

export default function ShieldCalibrationPage() {
  if (!shieldShowsModelFit) notFound();
  return <ShieldFitExplorer />;
}
