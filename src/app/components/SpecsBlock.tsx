import type { ReactNode } from 'react'

import { finishes, phoneLook } from '@/lib/phone-art'
import type { PhoneSpecs } from '@/queries/phones'
import { PhoneBack, PhoneFront, PhoneThumb, ThumbSprite } from './PhoneArt'

/**
 * Specs from GSMArena, credited with a link to the page they came from
 * (permission by email, 2026-10-25; its licence asks for attribution). With no
 * confident match there is only a link to GSMArena's search, so nobody reads a
 * spec we guessed.
 *
 * One tile a spec. A missing one drops its tile and the rest share the row.
 */

const SPAN: Record<string, string> = {
  camera: 'lg:col-span-7',
  display: 'lg:col-span-5 lg:row-span-2',
  colours: 'lg:col-span-5',
  network: 'lg:col-span-2',
}

function Tile({ id, label, all, tone, art, children }: { id: string; label: string; all: boolean; tone: string; art?: ReactNode; children: ReactNode }) {
  return (
    <div className={`relative flex flex-col overflow-hidden rounded-[28px] p-6 sm:rounded-[36px] sm:p-9 ${tone} ${all ? SPAN[id] : 'min-h-[180px] lg:min-h-[260px]'}`}>
      {art}
      <dt className={`relative text-[16px] font-semibold ${id === 'network' ? 'text-feature-2' : 'text-ink-2'}`}>{label}</dt>
      <dd className="relative m-0 mt-2 flex flex-1 flex-col">{children}</dd>
    </div>
  )
}

const BIG = 'text-[44px] font-bold leading-none tracking-[-0.045em] sm:text-[52px]'

export function SpecsBlock({ brand, model, specs }: { brand: string; model: string; specs: PhoneSpecs | null }) {
  const search = `https://www.gsmarena.com/results.php3?sQuickSearch=yes&sName=${encodeURIComponent(`${brand} ${model}`)}`
  const count = specs ? [specs.mainCamera, specs.display, specs.network, specs.colours].filter((v) => v !== null).length : 0

  if (!specs || count === 0) {
    return (
      <p className="m-0 pt-10 text-[16px]">
        <a href={specs?.gsmarenaUrl ?? search} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-semibold text-link underline-offset-4 hover:underline">
          {specs ? 'Specs: GSMArena.com →' : 'Full specs on GSMArena →'}
        </a>
      </p>
    )
  }

  const all = count === 4
  const look = phoneLook(brand, model)
  const sold = finishes(model, specs.colours)
  const second = sold[sold.length - 1].base
  // "6.9-inch Dynamic LTPO AMOLED 2X, 120Hz": the size large, the panel under it.
  const [, size, panel] = specs.display?.match(/^([\d.]+-inch)\s*(.*)$/) ?? [null, null, specs.display]

  return (
    <section aria-labelledby="specs" className="pt-[60px] sm:pt-[104px]">
      <h2 id="specs" className="m-0 mb-5 text-[31px] font-bold leading-[1.1] tracking-[-0.025em] sm:mb-7 sm:text-[40px]">
        Specs
      </h2>
      <dl className={`m-0 grid gap-3 sm:gap-4 ${all ? 'lg:grid-cols-12 lg:grid-rows-[300px_260px]' : 'sm:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]'}`}>
        {specs.mainCamera !== null && (
          <Tile
            id="camera"
            label="Main camera"
            all={all}
            tone="bg-blush min-h-[210px]"
            art={
              // A plain slab has no camera to show.
              all && look.back !== 'plain' && look.back !== 'fold' ? (
                <div aria-hidden className="absolute left-[54%] top-8 w-[430px] lg:left-[46%] lg:-top-[60px] lg:w-[560px]">
                  <PhoneBack back={look.back} label={look.label} base={second} />
                </div>
              ) : undefined
            }
          >
            <span className={BIG}>{specs.mainCamera}</span>
          </Tile>
        )}
        {specs.display !== null && (
          <Tile
            id="display"
            label="Display"
            all={all}
            tone={`bg-sky ${all ? 'min-h-[290px]' : ''}`}
            art={
              all ? (
                <div aria-hidden className="absolute left-1/2 top-[172px] w-[300px] -translate-x-1/2 lg:top-[210px] lg:w-[380px]">
                  <PhoneFront front={look.front} base="#aecbdf" />
                </div>
              ) : undefined
            }
          >
            {size && <span className={BIG}>{size}</span>}
            {panel && <span className={size ? 'mt-2.5 text-[16px]' : 'text-[20px] font-bold leading-snug'}>{panel}</span>}
          </Tile>
        )}
        {specs.colours !== null && (
          <Tile id="colours" label="Colours" all={all} tone="bg-silver">
            <span className="text-[16px] font-semibold leading-[1.45]">{specs.colours}</span>
            {all && sold[0].name !== null && (
              <span aria-hidden className="-mb-6 mt-6 flex h-[74px] gap-3 sm:-mb-9 lg:mt-auto lg:h-[92px]">
                <ThumbSprite backs={[look.back]} />
                {sold.map((f) => (
                  <PhoneThumb key={f.base} art={{ back: look.back, label: look.label, base: f.base }} className="h-auto w-[42px] self-start sm:w-[48px]" />
                ))}
              </span>
            )}
          </Tile>
        )}
        {specs.network !== null && (
          <Tile id="network" label="Network" all={all} tone="bg-feature text-white">
            <span className={`${BIG} mt-auto`}>{specs.network}</span>
          </Tile>
        )}
      </dl>
      <a href={specs.gsmarenaUrl} target="_blank" rel="noopener" className="mt-2 inline-flex min-h-11 items-center text-[14px] font-semibold text-link underline-offset-4 hover:underline">
        Specs: GSMArena.com →
      </a>
    </section>
  )
}
