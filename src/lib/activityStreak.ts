export interface ActivityItem {
  createdAt: string | null;
  updatedAt: string | null;
}

function toDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Counts consecutive days with activity, ending today. A streak that ended
 * yesterday still counts, so it does not break before today's first activity.
 * Returns 0 when there is no qualifying activity.
 */
export function getDailyStreak(items: ActivityItem[], now: Date = new Date()) {
  const activityDays = new Set(
    items
      .map((item) => toDate(item.createdAt ?? item.updatedAt))
      .filter((date): date is Date => Boolean(date))
      .map((date) => toDateKey(date))
  );

  let streak = 0;
  const cursor = new Date(now);

  for (let i = 0; i < 365; i += 1) {
    if (!activityDays.has(toDateKey(cursor))) {
      // Allow today to not break streak if yesterday was active
      if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
        if (activityDays.has(toDateKey(cursor))) {
          streak += 1;
          cursor.setDate(cursor.getDate() - 1);
          continue;
        }
      }
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
