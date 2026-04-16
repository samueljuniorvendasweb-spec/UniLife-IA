'use client';

import { DiaryPageClient } from '@/components/dashboard/diary-page-client';
import { careerLogForm } from '@/lib/forms';

export default function CareerLogPage() {
  return <DiaryPageClient config={careerLogForm} />;
}
