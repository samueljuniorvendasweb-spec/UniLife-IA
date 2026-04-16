'use client';

import { DiaryPageClient } from '@/components/dashboard/diary-page-client';
import { wellnessDiaryForm } from '@/lib/forms';

export default function WellnessDiaryPage() {
  return <DiaryPageClient config={wellnessDiaryForm} />;
}
