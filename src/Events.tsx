import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarDays, GraduationCap, MapPin } from 'lucide-react'

type EventItem = { day: string; month: string; year: string; type: string; title: string; person: string; place: string; upcoming: boolean; image: string; blurb: string }

export const events: EventItem[] = [
  { day: '12', month: 'Dec', year: '2026', type: 'Upcoming PhD defence', title: 'Language use in multilingual primary classrooms in Uganda', person: 'PhD candidate supervised by Dr. Medadi Ssentanda', place: 'Makerere University, Kampala', upcoming: true, image: 'meeting', blurb: 'How teachers move between Luganda, English and other local languages to help young learners understand.' },
  { day: '28', month: 'Jan', year: '2027', type: 'Upcoming MA defence', title: 'Translating health messages into Luganda for rural communities', person: 'MA candidate supervised by Dr. Deo Kawalya', place: 'Makerere University, Kampala', upcoming: true, image: 'document', blurb: 'Making sure vital health information is clear, accurate and culturally right for every listener.' },
  { day: '06', month: 'Oct', year: '2026', type: 'Completed defence', title: 'Terminology development in Ugandan local languages', person: 'MA graduate supervised by Dr. Deo Kawalya', place: 'Makerere University, Kampala', upcoming: false, image: 'kampala', blurb: 'Building new words for science and technology so local languages keep growing with the world.' },
]

const DELAY = 6500

function EventCopy({ event, page = false }: { event: EventItem; page?: boolean }) {
  return <div className={page ? 'ev-content ev-page-story' : 'ev-content'}>
    <div className="ev-tags"><span className={event.upcoming ? 'ev-pill' : 'ev-pill is-past'}><GraduationCap size={14} /> {event.type}</span></div>
    <h3>{event.title}</h3>
    <p className="ev-blurb">{event.blurb}</p>
    <div className="ev-meta"><span><CalendarDays size={16} /> {event.day} {event.month} {event.year}</span><span><MapPin size={16} /> {event.place}</span></div>
    <p className="ev-person">{event.person}</p>
  </div>
}

export default function Events({ page = false }: { page?: boolean }) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const touch = useRef<number | null>(null)
  const suppressClick = useRef(false)
  const go = useCallback((n: number) => setIndex((n + events.length) % events.length), [])

  useEffect(() => {
    if (!playing) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const t = window.setTimeout(() => go(index + 1), DELAY)
    return () => window.clearTimeout(t)
  }, [index, playing, go])

  const progress = <div className="ev-progress">
    {events.map((ev, i) => <button key={ev.title} aria-label={`Show event ${i + 1}`} className={i === index ? 'is-active' : i < index ? 'is-done' : ''} onClick={() => go(i)}><span style={{ animationDuration: `${DELAY}ms`, animationPlayState: playing ? 'running' : 'paused' }} /></button>)}
  </div>

  return (
    <section id={page ? 'event-showcase' : 'events'} className={page ? 'section ev-section ev-page-showcase' : 'section ev-section'}>
      <div className="container">
        <div className="ev-head">
          <div>
            <span className="eyebrow">Events</span>
            {page ? <h1>Language conversations in focus</h1> : <h2>What we're working on</h2>}
            <p>{page ? 'Explore the sample entries below while Dema prepares verified event details.' : 'Upcoming and recent student defences we supervise in the area of languages, plus other news from our work.'}</p>
          </div>
        </div>

        <div className="ev-stage" role="region" tabIndex={0} aria-roledescription="carousel" aria-label={`Event slideshow, ${index + 1} of ${events.length}. Tap for next event, swipe or use arrow keys to change events. Press Space to ${playing ? 'pause' : 'resume'}.`} aria-live={page ? undefined : 'polite'}
          onMouseEnter={() => setPlaying(false)} onMouseLeave={() => setPlaying(true)} onFocus={() => setPlaying(false)} onBlur={() => setPlaying(true)}
          onClick={e => { if ((e.target as HTMLElement).closest('button')) return; if (suppressClick.current) { suppressClick.current = false; return }; go(index + 1) }}
          onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1) } else if (e.key === ' ') { e.preventDefault(); setPlaying(value => !value) } }}
          onTouchStart={e => { touch.current = e.touches[0]?.clientX ?? null }}
          onTouchEnd={e => { if (touch.current == null) return; const dx = (e.changedTouches[0]?.clientX ?? touch.current) - touch.current; if (Math.abs(dx) > 40) { suppressClick.current = true; window.setTimeout(() => { suppressClick.current = false }, 500); go(index + (dx < 0 ? 1 : -1)) }; touch.current = null }}>
          {events.map((ev, i) => (
            <article key={ev.title} className={`ev-slide${i === index ? ' is-active' : ''}`} aria-hidden={i !== index} aria-label={`${i + 1} of ${events.length}`}>
              <img src={`/assets/${ev.image}-1440.webp`} srcSet={`/assets/${ev.image}-720.webp 720w, /assets/${ev.image}-1440.webp 1440w`} sizes="(max-width: 900px) 100vw, 1220px" alt="" loading={i === 0 ? 'eager' : 'lazy'} />
              <div className="ev-shade" />
              {!page && <EventCopy event={ev} />}
              <div className="ev-date"><strong>{ev.day}</strong><span>{ev.month}</span><em>{ev.year}</em></div>
            </article>
          ))}
          {!page && progress}
        </div>

        {page && <div className="ev-page-live" aria-live="polite"><EventCopy event={events[index]} page /></div>}
        {page && progress}
        <div className="ev-thumbs">
          {events.map((ev, i) => (
            <button key={ev.title} className={`ev-thumb${i === index ? ' is-active' : ''}`} onClick={() => go(i)} onMouseEnter={() => go(i)}>
              <span className="ev-thumb-date"><strong>{ev.day}</strong>{ev.month}</span>
              <span className="ev-thumb-text"><small>{ev.type}</small>{ev.title}</span>
            </button>
          ))}
        </div>
        <p className="clients-note">Sample entries for the demo. Real events will be added here.</p>
      </div>
    </section>
  )
}
