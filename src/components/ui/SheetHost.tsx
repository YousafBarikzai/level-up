import { useUiStore } from '../../store/useUiStore'
import { QuestFormSheet } from '../../features/quests/QuestForm'
import { TalkSheet } from '../../features/command/TalkSheet'
import { SkillFormSheet } from '../../features/skills/SkillForm'

export function SheetHost() {
  const sheet = useUiStore((s) => s.sheet)
  const close = useUiStore((s) => s.closeSheet)
  const openSkill = useUiStore((s) => s.openSkill)
  if (!sheet) return null
  if (sheet.type === 'quest')
    return <QuestFormSheet key={sheet.questId ?? sheet.templateId ?? 'new'} questId={sheet.questId} skillId={sheet.skillId} templateId={sheet.templateId} onClose={close} onSwitchToSkill={() => openSkill()} />
  if (sheet.type === 'talk') return <TalkSheet topic={sheet.topic} onClose={close} />
  return <SkillFormSheet key={sheet.skillId ?? 'new'} skillId={sheet.skillId} onClose={close} />
}
