import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { useReducedMotion, useSystemReduced } from '../hooks/useReducedMotion'
import { BottomNav } from '../components/ui/BottomNav'
import { Fab } from '../components/ui/Fab'
import { SheetHost } from '../components/ui/SheetHost'
import { ToastHost } from '../components/ui/ToastHost'
import { LiveRegion } from '../components/ui/LiveRegion'
import { FxHost } from '../components/fx/FxHost'
import { CelebrationHost } from '../components/fx/CelebrationHost'
import { HomeScreen } from '../features/dashboard/HomeScreen'
import { QuestsScreen } from '../features/quests/QuestsScreen'
import { SkillsScreen } from '../features/skills/SkillsScreen'
import { SkillDetail } from '../features/skills/SkillDetail'
import { ActivityScreen } from '../features/activity/ActivityScreen'
import { ProfileScreen } from '../features/profile/ProfileScreen'
import { OnboardingScreen } from '../features/onboarding/OnboardingScreen'
import { LandingScreen } from '../features/landing/LandingScreen'
import { BossesScreen } from '../features/bosses/BossesScreen'
import { ChallengesScreen } from '../features/challenges/ChallengesScreen'
import { ChallengeLink } from '../features/challenges/ChallengeLink'
import { PlusScreen } from '../features/plus/PlusScreen'
import { ShowcaseBar } from '../features/showcase/ShowcaseBar'
import { COSMETIC_SETS, isUnlocked } from '../domain/cosmetics'
import { totalXp } from '../domain/progress'
import { levelFromXp } from '../domain/levels'
import { longestStreak } from '../domain/streaks'

export function App() {
  const hasProfile = useGameStore((s) => !!s.profile)
  const [started, setStarted] = useState(false)
  const theme = useGameStore((s) => s.cosmetics.theme)
  const themeOk = useGameStore((s) => {
    const set = COSMETIC_SETS.find((c) => c.key === s.cosmetics.theme)
    return !!set && isUnlocked(set, { level: levelFromXp(totalXp(s)).level, bestStreak: longestStreak(s.completions), plusDemo: s.plusDemo })
  })
  const reduced = useReducedMotion()
  const sys = useSystemReduced()
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduced)
    document.documentElement.classList.toggle('motion-system', !reduced && sys)
    // ask the browser not to evict our data
    navigator.storage?.persist?.().catch(() => {})
  }, [reduced, sys])

  useEffect(() => { document.documentElement.dataset.theme = themeOk ? theme : 'aurora' }, [theme, themeOk])

  if (!hasProfile) return started ? <OnboardingScreen /> : <LandingScreen onStart={() => setStarted(true)} />
  return (
    <HashRouter>
      <div className="fixed inset-0 mx-auto flex max-w-[560px] flex-col">
        <ShowcaseBar />
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/quests" element={<QuestsScreen />} />
          <Route path="/bosses" element={<BossesScreen />} />
          <Route path="/challenges" element={<ChallengesScreen />} />
          <Route path="/c/:code" element={<ChallengeLink kind="c" />} />
          <Route path="/r/:code" element={<ChallengeLink kind="r" />} />
          <Route path="/plus" element={<PlusScreen />} />
          <Route path="/skills" element={<SkillsScreen />} />
          <Route path="/skills/:id" element={<SkillDetail />} />
          <Route path="/activity" element={<ActivityScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Fab />
        <BottomNav />
        <SheetHost />
        <ToastHost />
        <FxHost />
        <CelebrationHost />
        <LiveRegion />
      </div>
    </HashRouter>
  )
}
