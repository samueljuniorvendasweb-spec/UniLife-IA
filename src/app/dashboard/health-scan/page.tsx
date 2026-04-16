'use client';

import { DiaryPageClient } from '@/components/dashboard/diary-page-client';
import { healthScanForm } from '@/lib/forms';

export default function HealthScanPage() {
  return <DiaryPageClient config={healthScanForm} />;
}
