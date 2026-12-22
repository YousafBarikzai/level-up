import { NavLink, useLocation } from 'react-router-dom'
import { Activity, Hexagon, House, Swords, User } from 'lucide-react'
import { motion } from 'motion/react'
import { useQuestViews } from '../../hooks/useQuestViews'
import { useReducedMotion } from '../../hooks/useReducedMotion'

const TABS = [
  { to: '/', label: 'Home', Icon: House },
  { to: '/quests', label: 'Quests', Icon: Swords },
  { to: '/skills', label: 'Skills', Icon: Hexagon },
  { to: '/activity', label: 'Activity', Icon: Activity },
  { to: '/profile', label: 'Profile', Icon: User },
]

export function BottomNav() {
  const reduced = useReducedMotion()
  const { pathname } = useLocation()
  const at = (...p: string[]) => p.some((x) => pathname.startsWith(x))
  // screens without a tab of their own light up the tab they belong to
  const home = at('/map')
  const hub = at('/bosses', '/challenges', '/campaigns', '/discover')
  const mine = at('/nova', '/studio', '/shop', '/inventory', '/plus')
  const available = useQuestViews().filter((v) => v.status === 'available').length
  return (
    <nav aria-label="Main" className="relative z-20 shrink-0 border-t border-line bg-s1" style={{ paddingBottom: 'var(--sab)' }}>
      <ul className="flex h-16">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} end={to === '/'} aria-label={to === '/quests' && available > 0 ? `Quests, ${available} available` : label} className="press relative flex h-full flex-col items-center justify-center gap-0.5">
              {({ isActive: a }) => {
                const isActive = a || (to === '/' && home) || (to === '/quests' && hub) || (to === '/profile' && mine)
                return (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="navpill" className="absolute top-0 h-[3px] w-6 rounded-full bg-violet"
                      transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 36 }}
                    />
                  )}
                  <span className={`relative ${isActive ? 'text-violet-soft' : 'text-ink3'}`}>
                    <Icon size={24} strokeWidth={isActive ? 2.25 : 1.9} aria-hidden="true" />
                    {to === '/quests' && available > 0 && (
                      <span className="num absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald px-1 text-[0.625rem] font-bold text-bg" aria-hidden="true">
                        {available > 9 ? '9+' : available}
                      </span>
                    )}
                  </span>
                  <span className={`text-[0.6875rem] font-semibold ${isActive ? 'text-ink' : 'text-ink3'}`}>{label}</span>
                </>
              )}}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
