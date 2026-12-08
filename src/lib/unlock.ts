/** Progressive disclosure: features appear as the player earns them. */
export type Tab = 'setup' | 'dashboard' | 'adventure' | 'quests' | 'tutor' | 'explain' | 'review' | 'saved' | 'squad' | 'portfolio' | 'training' | 'armory' | 'classes';
export const TAB_ORDER: Tab[] = ['setup', 'dashboard', 'adventure', 'quests', 'tutor', 'explain', 'review', 'saved', 'squad', 'portfolio', 'training', 'armory', 'classes'];
export const TAB_LABEL: Record<Tab, string> = {
  setup: 'Learn', dashboard: 'Progress', adventure: 'Adventure Map', quests: 'Quests', tutor: 'AI Tutor', explain: 'Explain it back', review: 'Review', saved: 'Saved', squad: 'Squad', portfolio: 'Portfolio', training: 'Training Grounds', armory: 'Armory', classes: 'Class Hall',
};
export const UNLOCK_HINT: Record<Tab, string> = {
  setup: '', dashboard: '', adventure: '', quests: '', tutor: '', explain: 'Build your first course', review: 'Beat your first boss exam',
  saved: 'Build your first course', squad: 'Reach level 2', portfolio: 'Beat your first boss exam', training: 'Build your first course', armory: 'Reach level 2', classes: '',
};

export function unlockedTabs(a: { hasCourse: boolean; exams: number; level: number }): Record<Tab, boolean> {
  return {
    setup: true,
    dashboard: true,
    adventure: true,
    quests: true,
    tutor: true,
    explain: a.hasCourse,
    saved: a.hasCourse,
    review: a.exams > 0,
    portfolio: a.exams > 0,
    training: a.hasCourse,
    armory: a.level >= 2,
    classes: true,
    squad: a.level >= 2,
  };
}
