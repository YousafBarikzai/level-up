import {
  BookOpen, BookMarked, Languages, Goal, Dumbbell, ChefHat, Mic, ListChecks, GraduationCap, Brain, Pen, Music,
  Palette, Code, Heart, Moon, Sun, Droplets, Bike, Footprints, Camera, Gamepad2, Briefcase, Wallet, Leaf, Coffee,
  Sparkles, Shield, Rocket, Flame, Star, Target, Sword, Crown, Zap, Ghost, CheckCheck, Medal, Trophy, HelpCircle, Map as MapPin, Backpack, Store, Shirt, Compass, Route, Users, Activity, Hexagon, Swords, Check, ChevronRight, Radar, Orbit, Coins, Settings, UserRoundCog, ChartNoAxesColumn, Radio,
  type LucideIcon,
} from 'lucide-react'

const MAP: Record<string, LucideIcon> = {
  BookOpen, BookMarked, Languages, Goal, Dumbbell, ChefHat, Mic, ListChecks, GraduationCap, Brain, Pen, Music,
  Palette, Code, Heart, Moon, Sun, Droplets, Bike, Footprints, Camera, Gamepad2, Briefcase, Wallet, Leaf, Coffee,
  Sparkles, Shield, Rocket, Flame, Star, Target, Sword, Crown, Zap, Ghost, CheckCheck, Medal, Trophy, Map: MapPin, Backpack, Store, Shirt, Compass, Route, Users, Activity, Hexagon, Swords, Check, ChevronRight, Radar, Orbit, Coins, Settings, UserRoundCog, ChartNoAxesColumn, Radio,
}

export function Icon({ name, size = 20, className, strokeWidth = 2, ...rest }: {
  name: string; size?: number; className?: string; strokeWidth?: number; style?: React.CSSProperties
}) {
  const C = MAP[name] ?? HelpCircle
  return <C size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" {...rest} />
}
