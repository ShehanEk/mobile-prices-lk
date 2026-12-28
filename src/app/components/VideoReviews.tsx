import type { PhoneReview } from '@/queries/phones'

import { ReviewPlayer } from './ReviewPlayer'

/** Up to three YouTube reviews of this model; the section disappears when there are none. */
export function VideoReviews({ reviews }: { reviews: PhoneReview[] }) {
  if (reviews.length === 0) return null

  return (
    <section aria-labelledby="reviews" className="pt-[60px] sm:pt-[104px]">
      <h2 id="reviews" className="m-0 mb-5 text-[31px] font-bold leading-[1.1] tracking-[-0.025em] sm:mb-7 sm:text-[40px]">
        Video reviews
      </h2>
      <div className="grid gap-6 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] sm:gap-4">
        {reviews.map((r) => (
          <div key={r.videoId} className="flex min-w-0 flex-col">
            <ReviewPlayer videoId={r.videoId} title={r.title} />
            <h3 className="m-0 mt-4 text-[17px] font-bold leading-[1.35] tracking-[-0.01em]">{r.title}</h3>
            <p className="m-0 mt-1 text-[15px] text-ink-3">{r.channel}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
