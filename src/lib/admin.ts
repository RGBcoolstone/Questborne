export type AdminOverview = {
  totalStudents: number;
  activeStudentsLast7Days: number;
  coursesCreatedInLatest100: number;
  examsInLatest100: number;
  listLimit: number;
  students: { id: string; name: string; email: string; xp: number; streak: number; courseCount: number; examCount: number; lastActive: string | null }[];
};

export async function checkAdminAccess(): Promise<boolean> {
  try {
    const response = await fetch('/api/admin?check=1', { credentials: 'same-origin', cache: 'no-store' });
    return response.ok;
  } catch { return false; }
}

export async function loadAdminOverview(): Promise<AdminOverview> {
  const response = await fetch('/api/admin', { credentials: 'same-origin', cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Could not load academy analytics.');
  return data as AdminOverview;
}
