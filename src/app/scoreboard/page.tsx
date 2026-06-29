import { AccountabilityScoreboard } from '@/components/dashboard/AccountabilityScoreboard'

export default function ScoreboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Close Scoreboard</h1>
        <p className="text-sm text-[#888]">Daily accountability for the 30K-50K sprint.</p>
      </div>
      <AccountabilityScoreboard />
    </div>
  )
}
