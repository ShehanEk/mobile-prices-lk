import Form from 'next/form'

import { SearchIcon } from './icons'

/**
 * Phone search. A plain GET to /search, so it works before JavaScript loads;
 * `next/form` makes the submit a client-side navigation once it has.
 *
 * `large` is the home and search pages' box with its Compare button. The
 * header's compact box submits on Enter.
 */
export function SearchBox({ large = false, defaultValue }: { large?: boolean; defaultValue?: string }) {
  const id = large ? 'search-hero' : 'search-header'
  return (
    <Form action="/search" role="search" className={large ? 'w-full max-w-[600px]' : 'w-full'}>
      <label htmlFor={id} className="sr-only">
        {large ? 'Which phone?' : 'Search phones'}
      </label>
      <div
        className={`flex items-center rounded-full focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus ${
          large ? 'h-[68px] gap-2 bg-card pl-[18px] pr-2 shadow-[0_12px_28px_-16px_rgb(27_28_40/28%)] sm:gap-2.5 sm:pl-[22px]' : 'h-[46px] gap-2.5 bg-panel px-4'
        }`}
      >
        <SearchIcon size={large ? 22 : 20} />
        <input
          id={id}
          name="q"
          type="search"
          defaultValue={defaultValue}
          placeholder={large ? 'Galaxy S26 Ultra' : 'Search phones'}
          autoComplete="off"
          enterKeyHint="search"
          className={`min-w-0 flex-1 self-stretch bg-transparent font-medium text-ink outline-none ${large ? 'text-[16px] sm:text-[18px]' : 'text-[16px]'}`}
        />
        {large && (
          <button type="submit" className="btn h-[52px] flex-none cursor-pointer rounded-full px-4 text-[16px] font-bold sm:px-6">
            Compare
          </button>
        )}
      </div>
    </Form>
  )
}
