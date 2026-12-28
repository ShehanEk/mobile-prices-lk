import { isCompany, rupees, type PhoneSummary } from '@/lib/prices'
import { OutIcon } from './icons'

/**
 * What company warranty costs on this phone, from the offers in stock, and why
 * the two kinds of price differ.
 */
export function WarrantyTile({ phone }: { phone: Pick<PhoneSummary, 'brand' | 'overall' | 'offers'> }) {
  const { overall } = phone
  const cover = phone.brand === 'Apple' ? 'Apple warranty' : 'company warranty'
  const inStock = phone.offers.find((o) => isCompany(o.warranty) && o.inStock && !o.stale) ?? null
  const extra = inStock && overall?.inStock ? inStock.priceLkr - overall.priceLkr : null
  const cheapest = overall?.inStock && isCompany(overall.warranty)

  const [label, figure] = cheapest
    ? [`With ${cover}`, 'Cheapest']
    : extra !== null
      ? [`For ${cover}`, extra === 0 ? 'Same price' : `+ ${rupees(extra)}`]
      : [`With ${cover}`, 'None in stock']

  return (
    <section
      aria-label="What company warranty costs"
      className="flex min-w-0 flex-col justify-between gap-6 rounded-[28px] bg-linear-to-br from-[#45406f] to-[#2c284d] p-6 text-white sm:rounded-[36px] sm:p-9"
    >
      <div>
        <h2 className="m-0 text-[17px] font-semibold text-feature-2">{label}</h2>
        <p className="m-0 mt-2.5 text-[40px] font-bold leading-none tracking-[-0.045em] sm:text-[44px]">{figure}</p>
      </div>
      <div>
        <p className="m-0 text-[17px] leading-[1.45]">
          {phone.brand === 'Apple'
            ? 'Apple warranty is Apple’s own. Shop warranty is the shop’s own, often 6 months hardware and 1 year software.'
            : `Company warranty comes from ${phone.brand}’s official agent. Shop warranty is the shop’s own, often 6 months hardware and 1 year software.`}
        </p>
        {inStock && !cheapest && (
          <a
            href={inStock.url}
            target="_blank"
            rel="noopener nofollow"
            className="mt-5 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-white px-6 font-bold text-[#1b1c28] hover:bg-[#e9ebf0]"
          >
            {rupees(inStock.priceLkr)} at {inStock.shop} <OutIcon />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
    </section>
  )
}
