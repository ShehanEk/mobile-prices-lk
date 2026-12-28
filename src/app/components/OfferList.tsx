'use client'

import { useState } from 'react'

import { WARRANTY_TITLE, dayLabel, isCompany, rupees, type Offer } from '@/lib/prices'
import { OutIcon } from './icons'

/**
 * Every price for one phone, each with its warranty, and the "Company warranty
 * only" switch. Offers arrive in `sortOffers` order, so the first current
 * in-stock one shown is the cheapest: its row takes the page's finish and
 * carries the "Cheapest" pill. The other in-stock rows say how much more.
 *
 * The full list is in the server HTML; the switch only hides rows.
 */

const live = (o: Offer) => o.inStock && !o.stale
const stockText = (o: Offer) => (o.stale ? `Last seen ${dayLabel(o.seenAt)}` : o.inStock ? 'In stock' : 'Out of stock')
const key = (o: Offer) => `${o.shop}|${o.warranty}`
const warrantyLine = (o: Offer) => o.warrantyText ?? 'No warranty on the listing'

const BEST = 'bg-[var(--wall,var(--color-lilac))]'

function Stock({ offer }: { offer: Offer }) {
  return live(offer) ? (
    <span className="whitespace-nowrap text-[15px] font-semibold text-live-ink">
      <span aria-hidden className="mr-2 inline-block h-2 w-2 rounded-full bg-live align-[1px]" />
      In stock
    </span>
  ) : (
    <span className="whitespace-nowrap text-[15px] font-semibold text-ink-3">{stockText(offer)}</span>
  )
}

function Price({ offer, best }: { offer: Offer; best: Offer | null }) {
  const isBest = offer === best
  const more = best && !isBest && live(offer) ? offer.priceLkr - best.priceLkr : 0
  return (
    <>
      <span
        className={`whitespace-nowrap tracking-[-0.03em] ${isBest ? 'text-[26px] lg:text-[34px]' : 'text-[21px] lg:text-[24px]'} ${
          live(offer) ? 'font-bold' : 'text-ink-3'
        }`}
      >
        {rupees(offer.priceLkr)}
      </span>
      {more > 0 && <span className="block text-[14px] text-ink-2">{rupees(more)} more</span>}
    </>
  )
}

function ShopName({ shop, best }: { shop: string; best: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
      {shop}
      {best && <span className="whitespace-nowrap rounded-full bg-ink px-[11px] py-[3px] text-[13px] font-bold tracking-normal text-paper">Cheapest</span>}
    </span>
  )
}

function Visit({ offer, best }: { offer: Offer; best: boolean }) {
  return (
    <a
      href={offer.url}
      target="_blank"
      rel="noopener nofollow"
      className={`${best ? 'btn' : 'btn-quiet'} inline-flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-[18px] text-[15px] font-bold`}
    >
      Visit shop <OutIcon />
      <span className="sr-only"> (opens {offer.shop} in a new tab)</span>
    </a>
  )
}

export function OfferList({ offers, note }: { offers: Offer[]; note?: string }) {
  const [companyOnly, setCompanyOnly] = useState(false)
  const shown = companyOnly ? offers.filter((o) => isCompany(o.warranty)) : offers
  const best = shown.find(live) ?? null

  return (
    <section id="offers" aria-labelledby="every-price" className="pt-[60px] sm:pt-[104px]">
      <div className="mb-4 flex flex-col items-start justify-between gap-3 sm:mb-7 sm:flex-row sm:items-end sm:gap-6">
        <div>
          <h2 id="every-price" className="m-0 text-[31px] font-bold leading-[1.1] tracking-[-0.025em] sm:text-[40px]">
            Every price
          </h2>
          {note && <p className="m-0 mt-2.5 text-[16px] text-ink-3 sm:text-[17px]">{note}</p>}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={companyOnly}
          onClick={() => setCompanyOnly((on) => !on)}
          className="inline-flex min-h-12 cursor-pointer items-center gap-3 whitespace-nowrap rounded-full text-[16px] font-semibold"
        >
          <span aria-hidden className={`relative h-8 w-[52px] flex-none rounded-full transition-colors motion-reduce:transition-none ${companyOnly ? 'bg-accent' : 'bg-line-strong'}`}>
            <span
              className={`absolute left-1 top-1 h-6 w-6 rounded-full transition-transform motion-reduce:transition-none ${companyOnly ? 'translate-x-5 bg-on-accent' : 'bg-white'}`}
            />
          </span>
          Company warranty only
        </button>
      </div>

      <div role="status">
        {companyOnly && !best && (
          <p className="m-0 mb-4 rounded-3xl bg-lilac px-6 py-[18px] text-[16px] leading-normal">
            <strong className="font-bold">No company-warranty phone is in stock.</strong>{' '}
            {shown.length > 0 ? 'The prices below are for reference. ' : 'No shop lists one right now. '}
            Turn this off to see shop-warranty prices.
          </p>
        )}
      </div>

      {shown.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-[36px] bg-card lg:block">
            <table className="w-full border-collapse text-[16px]">
              <thead>
                <tr className="text-left text-[14px] text-ink-3">
                  <th scope="col" className="pb-3.5 pt-[22px] font-semibold pl-8 pr-4">Shop</th>
                  <th scope="col" className="px-4 pb-3.5 pt-[22px] font-semibold">Warranty</th>
                  <th scope="col" className="px-4 pb-3.5 pt-[22px] font-semibold">Stock</th>
                  <th scope="col" className="px-4 pb-3.5 pt-[22px] text-right font-semibold">Price</th>
                  <th scope="col" className="pr-8">
                    <span className="sr-only">Link</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((o) => (
                  <tr key={key(o)} className={`*:py-5 ${o === best ? `${BEST} *:py-7` : 'border-t border-line-soft'}`}>
                    <td className="text-[18px] font-bold tracking-[-0.015em] pl-8 pr-4">
                      <ShopName shop={o.shop} best={o === best} />
                    </td>
                    <td className="px-4">
                      <strong className="block font-bold">{WARRANTY_TITLE[o.warranty]}</strong>
                      <span className="text-[15px] text-ink-2">{warrantyLine(o)}</span>
                    </td>
                    <td className="px-4">
                      <Stock offer={o} />
                    </td>
                    <td className="px-4 text-right">
                      <Price offer={o} best={best} />
                    </td>
                    <td className="pr-8 text-right">
                      <Visit offer={o} best={o === best} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="m-0 list-none overflow-hidden rounded-[28px] bg-card p-0 lg:hidden">
            {shown.map((o, i) => (
              <li
                key={key(o)}
                className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-5 py-4 ${o === best ? BEST : i > 0 && shown[i - 1] !== best ? 'border-t border-line-soft' : ''}`}
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[18px] font-bold tracking-[-0.015em]">
                    <ShopName shop={o.shop} best={o === best} />
                  </span>
                  <strong className="text-[16px] font-bold">{WARRANTY_TITLE[o.warranty]}</strong>
                  <span className="text-[15px] leading-[1.4] text-ink-2">{warrantyLine(o)}</span>
                  <span className="mt-1">
                    <Stock offer={o} />
                  </span>
                </div>
                <div className="flex flex-col items-end justify-between gap-3 text-right">
                  <span>
                    <Price offer={o} best={best} />
                  </span>
                  <Visit offer={o} best={o === best} />
                </div>
              </li>
            ))}
          </ul>

          {shown.some((o) => !live(o)) && (
            <p className="m-0 mt-4 text-[15px] text-ink-3">
              An out-of-stock or last-seen price is shown for reference and never counts as the cheapest.
            </p>
          )}
        </>
      )}
    </section>
  )
}
