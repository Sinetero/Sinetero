import { getStoreContact } from '@/lib/storeContactServer'
import ColourDot from '@/components/ColourDot'

// Print-only receipt: hidden on screen, shown (and the rest of the page hidden)
// when the customer uses "Print Receipt" / Save as PDF.
export default async function PrintReceipt({ order, items, address }) {
  const site = await getStoreContact()
  const placedOn = new Date(order.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="hidden print:block text-black p-10">
      {/* Letterhead */}
      <div className="flex items-start justify-between pb-6 border-b-2 border-black">
        <div className="flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/brand/logo.png"
            alt={site.name}
            width={92}
            height={96}
            className="h-24 w-auto object-contain shrink-0"
            style={{
              // Some browsers fade images in print output unless told to render as shown.
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact',
              colorAdjust: 'exact',
            }}
          />
          <div>
            <p className="text-[11px] mt-3 leading-relaxed max-w-xs">{site.address}</p>
            <p className="text-[11px] mt-1">
              {[site.phone, site.email].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold uppercase tracking-widest">Order Receipt</h2>
          <p className="text-[11px] mt-2">
            Receipt Date:{' '}
            {new Date().toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
      </div>

      {/* Order & customer info */}
      <div className="grid grid-cols-2 gap-8 py-6 border-b border-black/20">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-black/50 mb-1.5">
            Order Details
          </p>
          <p className="text-sm">
            <span className="font-semibold">Order #:</span> {order.order_number}
          </p>
          <p className="text-sm mt-0.5">
            <span className="font-semibold">Placed On:</span> {placedOn}
          </p>
          <p className="text-sm mt-0.5">
            <span className="font-semibold">Payment Method:</span>{' '}
            {order.payment_method || 'Cash on Delivery'}
          </p>
          <p className="text-sm mt-0.5">
            <span className="font-semibold">Payment Status:</span>{' '}
            <span className="capitalize">{order.payment_status || 'Pending'}</span>
          </p>
        </div>
        {address && (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-black/50 mb-1.5">
              Billed &amp; Shipped To
            </p>
            <p className="text-sm font-semibold">{address.full_name}</p>
            <p className="text-sm mt-0.5">{address.phone}</p>
            <p className="text-sm mt-0.5">{address.address_line_1}</p>
            {address.address_line_2 && <p className="text-sm">{address.address_line_2}</p>}
            <p className="text-sm">
              {address.city}, {address.state} {address.postal_code}
            </p>
          </div>
        )}
      </div>

      {/* Items */}
      <table className="w-full mt-6 text-sm border-collapse">
        <thead>
          <tr className="border-b-2 border-black">
            <th className="text-left font-bold uppercase text-[10px] tracking-wider py-2">Item</th>
            <th className="text-left font-bold uppercase text-[10px] tracking-wider py-2">
              Variant
            </th>
            <th className="text-center font-bold uppercase text-[10px] tracking-wider py-2">Qty</th>
            <th className="text-right font-bold uppercase text-[10px] tracking-wider py-2">
              Price
            </th>
            <th className="text-right font-bold uppercase text-[10px] tracking-wider py-2">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={item.id || idx} className="border-b border-black/15">
              <td className="py-2.5 pr-2">{item.product_name}</td>
              <td className="py-2.5 pr-2 text-black/70">
                <ColourDot productId={item.product_id} variant={item.variant_name} />
                {item.variant_name && item.variant_name !== 'Default' ? item.variant_name : '—'}
              </td>
              <td className="py-2.5 text-center">{item.quantity}</td>
              <td className="py-2.5 text-right">
                ₹{Number(item.price_at_purchase).toLocaleString('en-IN')}
              </td>
              <td className="py-2.5 text-right font-semibold">
                ₹
                {Number(item.line_total ?? item.price_at_purchase * item.quantity).toLocaleString(
                  'en-IN'
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mt-4">
        <div className="w-64 text-sm space-y-1.5">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{Number(order.subtotal).toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>
              {Number(order.shipping_cost) === 0
                ? 'FREE'
                : `₹${Number(order.shipping_cost).toLocaleString('en-IN')}`}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t-2 border-black text-base font-bold">
            <span>Total</span>
            <span>₹{Number(order.total_amount).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 pt-4 border-t border-black/20 text-center">
        <p className="text-sm font-semibold">Thank you for shopping with {site.name}!</p>
        <p className="text-[11px] text-black/60 mt-1">
          For any queries regarding this order, contact us at {[site.phone, site.email].filter(Boolean).join(' or ')}
        </p>
        <p className="text-[10px] text-black/40 mt-4">
          This is a computer-generated receipt and does not require a signature.
        </p>
      </div>
    </div>
  )
}
