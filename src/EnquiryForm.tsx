import { useEffect, useState, type FormEvent } from 'react'

const services = ['Translation', 'Interpretation', 'Transcription', 'Localization', 'Editing & Proofreading', 'Language Teaching', 'Other']
type FormState = 'idle' | 'sending' | 'sent' | 'error'

export default function EnquiryForm() {
  const [service, setService] = useState('')
  const [state, setState] = useState<FormState>('idle')
  const [message, setMessage] = useState('')
  const [startedAt] = useState(() => Date.now())
  useEffect(() => { setService(new URLSearchParams(window.location.search).get('service') || '') }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state === 'sending') return
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const values = Object.fromEntries(new FormData(form).entries())
    if (!String(values.email || '').trim() && !String(values.phone || '').trim()) {
      setState('error')
      setMessage('Please provide an email address or phone number so Dema can reply.')
      form.querySelector<HTMLInputElement>('[name="email"]')?.focus()
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 20000)
    setState('sending')
    setMessage('')
    try {
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, startedAt }),
        signal: controller.signal,
      })
      const result = await response.json().catch(() => ({})) as { delivered?: boolean; error?: string }
      if (!response.ok || result.delivered !== true) throw new Error(result.error || 'We could not confirm delivery. Please try again or email us directly.')
      setState('sent')
      form.reset()
      setService('')
      setMessage('Your enquiry has been sent to Dema. We will reply using the contact details you provided.')
    } catch (error) {
      setState('error')
      setMessage(error instanceof Error && error.name !== 'AbortError' ? error.message : 'The request timed out. Please try again or email Dema directly.')
    } finally {
      window.clearTimeout(timer)
    }
  }

  return <form id="quote-form" className="enquiry-form" onSubmit={submit} aria-label="Request a language service quote">
    <div className="form-intro"><span className="eyebrow">Start an enquiry</span><h2>Tell us what you need</h2><p>Share the essentials. Dema can discuss the scope with you before preparing a quote.</p></div>
    <div className="form-grid">
      <label><span>Full name <b aria-hidden="true">*</b></span><input name="name" autoComplete="name" required maxLength={100} /></label>
      <label>Organisation <input name="organisation" autoComplete="organization" maxLength={120} /></label>
      <label>Email address <input name="email" type="email" autoComplete="email" maxLength={180} /></label>
      <label>Phone number <input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
      <p className="form-hint">Provide at least an email address or phone number so we can reply.</p>
      <label><span>Service <b aria-hidden="true">*</b></span><select name="service" value={service} onChange={event => setService(event.target.value)} required><option value="">Select a service</option>{services.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>When do you need it? <input name="timing" placeholder="A date or an approximate timeframe" maxLength={120} /></label>
      <label>Source language <input name="sourceLanguage" placeholder="If known" maxLength={100} /></label>
      <label>Target language <input name="targetLanguage" placeholder="If known" maxLength={100} /></label>
      {service === 'Interpretation' && <label>Event format and location <input name="eventFormat" placeholder="In person or remote; where and when?" maxLength={160} /></label>}
      {service === 'Transcription' && <label>Recording length <input name="recordingLength" placeholder="Approximate minutes or hours" maxLength={100} /></label>}
      {service === 'Localization' && <label>Website or app <input name="platform" placeholder="Link or platform, if available" maxLength={200} /></label>}
      {service === 'Language Teaching' && <label>Learning goal <input name="learningGoal" placeholder="Language, level and audience" maxLength={160} /></label>}
      <label className="form-wide"><span>Project details <b aria-hidden="true">*</b></span><textarea name="details" rows={6} required minLength={15} maxLength={3000} placeholder="What needs to be translated, interpreted, transcribed, edited, localized or taught? Include the audience and approximate size or duration if you know it." /></label>
    </div>
    <div className="form-honeypot" aria-hidden="true"><label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <p className="form-privacy">We use these details to respond to your enquiry. Please do not include sensitive documents here. Read our <a href="/privacy/">privacy notice</a>.</p>
    <button className="button button-red" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send enquiry'}</button>
    {message && <p className={state === 'sent' ? 'form-feedback is-success' : 'form-feedback is-error'} role={state === 'error' ? 'alert' : 'status'}>{message}</p>}
    <p className="form-fallback">You can also <a href="mailto:info@demalanguages.com?subject=Language%20services%20enquiry">email Dema directly</a> or call <a href="tel:+256702442470">+256 702 442 470</a>.</p>
  </form>
}
