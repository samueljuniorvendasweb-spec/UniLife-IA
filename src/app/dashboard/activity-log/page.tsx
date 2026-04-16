'use client';

import { DiaryPageClient } from '@/components/dashboard/diary-page-client';
import { activityLogForm } from '@/lib/forms';

export default function ActivityLogPage() {
  return <DiaryPageClient config={activityLogForm} />;
}
