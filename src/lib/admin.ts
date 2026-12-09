import { auth } from './firebase';

export type AdminOverview = {
  totalStudents: number;
  activeStudentsLast7Days: number;
  coursesCreatedInLatest100: number;
  examsInLatest100: number;
  listLimit: number;
  students: { id: string; name: string; email: string; xp: number; streak: number; courseCount: number; examCount: number; lastActive: string | null }[];
};

export async function checkAdminAccess(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  try {
    const response = await fetch('/api/admin?check=1', { headers: { Authorization: `Bearer ${await user.getIdToken()}` } });
    return response.ok;
  } catch { return false; }
}

export async function loadAdminOverview(): Promise<AdminOverview> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to continue.');
  const response = await fetch('/api/admin', { headers: { Authorization: `Bearer ${await user.getIdToken()}` } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Could not load academy analytics.');
  return data as AdminOverview;
}
