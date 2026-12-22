import { NavLink } from 'react-router-dom'

const TABS = [{ to: '/quests', label: 'Missions' }, { to: '/campaigns', label: 'Campaigns' }, { to: '/bosses', label: 'Bosses' }, { to: '/challenges', label: 'Challenges' }]

/** Sub-navigation shared by Missions, Campaigns, Boss Battles and Challenges. */
export function QuestHub() {
  return (
    <nav aria-label="Missions section" className="mb-3 flex gap-1 rounded-[14px] bg-s2 p-1">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} replace className={({ isActive }) =>
          `press flex min-h-11 flex-1 items-center justify-center rounded-[10px] text-[0.78125rem] font-semibold ${isActive ? 'bg-s3 text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]' : 'text-ink3'}`}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}
