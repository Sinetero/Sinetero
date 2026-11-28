import { getLookbookImages } from '@/actions/admin/lookbook'
import { LookbookManager } from './_components/LookbookManager'

export const metadata = {
  title: 'Instagram Feed | SINETERO Admin',
}

export default async function AdminLookbookPage() {
  const images = await getLookbookImages()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="sr-only">Instagram Feed</h1>
        <p className="text-sm text-ink/60 mt-1">
          The Instagram photos on the home page, with an optional link for each.
        </p>
      </div>

      <LookbookManager initialImages={images} />
    </div>
  )
}
