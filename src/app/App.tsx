import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { lazy, Suspense, useEffect, useState } from 'react'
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
import { LandingScreen } from '../features/landing/LandingScreen'
import { ShowcaseBar } from '../features/showcase/ShowcaseBar'
import { NOVA_LINES } from '../domain/cosmetics'
import { equipped } from '../domain/items'
import { useToday } from '../hooks/useToday'
import { useUiStore } from '../store/useUiStore'

// everything past the first two tabs loads on demand; the service worker precaches all of it for offline use
const SkillsScreen = lazy(() => import('../features/skills/SkillsScreen').then((m) => ({ default: m.SkillsScreen })))
const SkillDetail = lazy(() => import('../features/skills/SkillDetail').then((m) => ({ default: m.SkillDetail })))
const ActivityScreen = lazy(() => import('../features/activity/ActivityScreen').then((m) => ({ default: m.ActivityScreen })))
const ProfileScreen = lazy(() => import('../features/profile/ProfileScreen').then((m) => ({ default: m.ProfileScreen })))
const OnboardingScreen = lazy(() => import('../features/onboarding/OnboardingScreen').then((m) => ({ default: m.OnboardingScreen })))
const DiscoverScreen = lazy(() => import('../features/discover/DiscoverScreen').then((m) => ({ default: m.DiscoverScreen })))
const CampaignsScreen = lazy(() => import('../features/campaigns/CampaignsScreen').then((m) => ({ default: m.CampaignsScreen })))
const CampaignDetail = lazy(() => import('../features/campaigns/CampaignDetail').then((m) => ({ default: m.CampaignDetail })))
const BossesScreen = lazy(() => import('../features/bosses/BossesScreen').then((m) => ({ default: m.BossesScreen })))
const ArenaScreen = lazy(() => import('../features/bosses/ArenaScreen').then((m) => ({ default: m.ArenaScreen })))
const ChallengesScreen = lazy(() => import('../features/challenges/ChallengesScreen').then((m) => ({ default: m.ChallengesScreen })))
const ChallengeLink = lazy(() => import('../features/challenges/ChallengeLink').then((m) => ({ default: m.ChallengeLink })))
const GalaxyScreen = lazy(() => import('../features/galaxy/GalaxyScreen').then((m) => ({ default: m.GalaxyScreen })))
const PlaceScreen = lazy(() => import('../features/galaxy/PlaceScreen').then((m) => ({ default: m.PlaceScreen })))
const HangarScreen = lazy(() => import('../features/hangar/HangarScreen').then((m) => ({ default: m.HangarScreen })))
const SettingsScreen = lazy(() => import('../features/profile/SettingsScreen').then((m) => ({ default: m.SettingsScreen })))
const WardrobeScreen = lazy(() => import('../features/nova/WardrobeScreen').then((m) => ({ default: m.WardrobeScreen })))
const StudioScreen = lazy(() => import('../features/nova/StudioScreen').then((m) => ({ default: m.StudioScreen })))
const InventoryScreen = lazy(() => import('../features/nova/InventoryScreen').then((m) => ({ default: m.InventoryScreen })))
const ShopScreen = lazy(() => import('../features/nova/ShopScreen').then((m) => ({ default: m.ShopScreen })))
const PlusScreen = lazy(() => import('../features/plus/PlusScreen').then((m) => ({ default: m.PlusScreen })))
const Loading = () => <div className="flex-1" aria-busy="true" />

export function App() {
  const hasProfile = useGameStore((s) => !!s.profile)
  const [started, setStarted] = useState(false)
  const theme = useGameStore((s) => equipped(s, 'theme'))
  const showcase = useGameStore((s) => s.mode === 'showcase')
  const today = useToday()
  const reduced = useReducedMotion()
  const sys = useSystemReduced()
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduced)
    document.documentElement.classList.toggle('motion-system', !reduced && sys)
    // ask the browser not to evict our data
    navigator.storage?.persist?.().catch(() => {})
  }, [reduced, sys])

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  // open the day: missed days become rest days and the mission board is dealt
  useEffect(() => {
    if (!hasProfile) return
    if (useGameStore.getState().refreshDay(today) > 0) setTimeout(() => useUiStore.getState().novaReact('love', NOVA_LINES.back[0], 7000), 700)
  }, [hasProfile, today, showcase])

  if (!hasProfile) return started ? <Suspense fallback={<Loading />}><OnboardingScreen /></Suspense> : <LandingScreen onStart={() => setStarted(true)} />
  return (
    <HashRouter>
      <div className="fixed inset-0 mx-auto flex max-w-[560px] flex-col">
        <ShowcaseBar />
        <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/quests" element={<QuestsScreen />} />
          <Route path="/bosses" element={<BossesScreen />} />
          <Route path="/bosses/:id" element={<ArenaScreen />} />
          <Route path="/discover" element={<DiscoverScreen />} />
          <Route path="/campaigns" element={<CampaignsScreen />} />
          <Route path="/campaigns/:id" element={<CampaignDetail />} />
          <Route path="/map" element={<GalaxyScreen />} />
          <Route path="/map/:key" element={<PlaceScreen />} />
          <Route path="/hangar" element={<HangarScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="/nova" element={<WardrobeScreen />} />
          <Route path="/studio" element={<StudioScreen />} />
          <Route path="/inventory" element={<InventoryScreen />} />
          <Route path="/shop" element={<ShopScreen />} />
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
        </Suspense>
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
