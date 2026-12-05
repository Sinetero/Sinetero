'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import ColourDot from '@/components/ColourDot'

// The sheet that goes in the parcel. It is hidden on screen and is the only
// thing printed (see .print-slip in globals.css).
export default function PackingSlip({ order, date, collect }) {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  if (!ready) return null

  const address = order.addresses
  const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`

  return createPortal(
    // The padding stands in for the page margin, which is set to 0 below.
    <div className="print-slip bg-white text-sm text-black" style={{ padding: '12mm 14mm' }}>
      {/* No page margin, so the browser has no room to print its date, title
          and link at the top and bottom of the sheet. Only on this page. */}
      <style>{'@media print { @page { margin: 0; } }'}</style>
      <div className="flex justify-between gap-6 border-b-2 border-black pb-4">
        <div className="flex items-center gap-3">
          {/* Plain img: it loads at once, even while the slip is hidden. */}
          <img src="/images/brand/logo-mark.png" alt="" className="h-12 w-auto" />
          <div>
            <p className="font-display text-2xl font-extrabold leading-none">SINETERO</p>
            <p className="mt-1">Packing slip</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-extrabold">{order.order_number}</p>
          <p>{date}</p>
        </div>
      </div>

      <div className="mt-4">
        <p className="font-extrabold uppercase">Ship to</p>
        {address ? (
          <p>
            {address.full_name}
            <br />
            {[address.address_line_1, address.address_line_2].filter(Boolean).join(', ')}
            <br />
            {address.city}, {address.state} {address.postal_code}
            <br />
            Phone: {[address.phone, address.alternate_phone].filter(Boolean).join(', ')}
          </p>
        ) : (
          <p>No address saved.</p>
        )}
      </div>

      <table className="mt-5 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-black">
            <th className="py-2">Item</th>
            <th className="py-2">Size</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.order_items.map((item) => (
            <tr key={item.id} className="border-b border-black/20">
              <td className="py-2 pr-3">{item.product_name}</td>
              <td className="py-2 pr-3">
                <ColourDot productId={item.product_id} variant={item.variant_name} />
                {item.variant_name}
              </td>
              <td className="py-2 text-right">{item.quantity}</td>
              <td className="py-2 text-right">{money(item.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-4 text-right text-base font-extrabold">
        Order total: {money(order.total_amount)}
      </p>
      <p className="mt-4 border-2 border-black p-3 text-center text-lg font-extrabold">
        {collect ? `Cash on Delivery: collect ${money(order.total_amount)}` : 'Do not collect cash'}
      </p>
    </div>,
    document.body
  )
}
