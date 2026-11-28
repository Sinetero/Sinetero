'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw } from 'lucide-react'
import { syncAllShiprocketOrders } from '@/actions/admin/shiprocket'
import { useToast } from '@/context/ToastContext'

export function SyncAllShiprocketButton() {
  const router = useRouter()
  const { showToast } = useToast()
  const [pending, startTransition] = useTransition()

  const sync = () => {
    startTransition(async () => {
      try {
        const result = await syncAllShiprocketOrders()
        if (result.success === false) {
          showToast(result.error || 'Could not sync the orders.', 'error')
          return
        }
        let text = `Synced ${result.synced} ${result.synced === 1 ? 'order' : 'orders'}`
        if (result.failed > 0) text += `, ${result.failed} failed`
        if (result.remaining > 0) text += '. More are left, press Sync again'
        showToast(`${text}.`, 'success')
        router.refresh()
      } catch {
        showToast('Could not sync the orders.', 'error')
      }
    })
  }

  return (
    <button
      type="button"
      onClick={sync}
      disabled={pending}
      title="Get the latest delivery status of every order on its way"
      className="flex h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright disabled:opacity-60"
    >
      <RefreshCw className={`h-4 w-4 ${pending ? 'animate-spin' : ''}`} />
      {pending ? 'Syncing...' : 'Sync Shiprocket'}
    </button>
  )
}
