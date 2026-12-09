import { ArrowRight, Facebook, Linkedin, Mail, MapPin, Phone, Twitter } from 'lucide-react'
import { FloatingContact, Header } from './App'
import EnquiryForm from './EnquiryForm'
import LanguageDirectory from './LanguageDirectory'

export type Page = 'services' | 'languages' | 'about' | 'contact' | 'privacy'
const enquiry = (service: string) => `/contact/?service=${encodeURIComponent(service)}#quote-form`

const serviceDetails = [
  { id: 'translation', name: 'Translation', summary: 'Written material for readers in another language.', detail: 'Dema translates documents and other written material. Its published examples include contracts, reports, research materials, certificates, training materials and website interfaces.', prompt: 'Share the source and target languages, subject, audience and approximate document length.' },
  { id: 'interpretation', name: 'Interpretation', summary: 'Language support for live conversations.', detail: 'Dema describes in-person interpreting for conferences, meetings, legal proceedings and medical appointments. Ask the team about the languages and format for your event.', prompt: 'Share the languages, date, location, format and expected duration.' },
  { id: 'transcription', name: 'Transcription', summary: 'Written text from audio or video.', detail: 'Dema provides audio and video transcription and can discuss translation of recordings when the spoken language differs from the language needed for the written version.', prompt: 'Share the recording language, approximate duration and format you need.' },
  { id: 'localization', name: 'Localization', summary: 'Websites and apps adapted for a new audience.', detail: 'Dema describes website and app localization as translation and adaptation of digital content for the people who use it.', prompt: 'Tell us about the site or app, target audience, languages and content scope.' },
  { id: 'editing', name: 'Editing & Proofreading', summary: 'A careful review before publication or submission.', detail: 'Dema describes editing and proofreading for reports, theses, dissertations and other documents, including English and selected Ugandan languages.', prompt: 'Share the language, document type, approximate length and level of review needed.' },
  { id: 'teaching', name: 'Language Teaching', summary: 'Learning support for adults and young people.', detail: 'Dema lists language teaching for beginners and advanced learners. Contact the team to discuss the language, learner level and format that fits your needs.', prompt: 'Tell us the language, learner level, number of learners and learning goal.' },
]

function PageIntro({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return <div className="inner-intro"><div className="container"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{copy}</p></div></div>
}

function ServicesPage() {
  return <><PageIntro eyebrow="What we do" title="Language services shaped around your message" copy="Explore Dema’s translation, interpretation and related services, then tell us what you need to communicate." />
    <nav className="container inner-jump" aria-label="Services on this page">{serviceDetails.map(service => <a key={service.id} href={`#${service.id}`}>{service.name}</a>)}</nav>
    <section className="section inner-services container" aria-label="Our services">{serviceDetails.map((service, index) => <article className="inner-service" id={service.id} key={service.id}><div className="inner-service-number">{String(index + 1).padStart(2, '0')}</div><div><h2>{service.name}</h2><p className="inner-service-summary">{service.summary}</p><p>{service.detail}</p><p className="inner-service-prompt">For an enquiry: {service.prompt}</p><a className="text-link" href={enquiry(service.name)}>Ask about {service.name.toLowerCase()} <ArrowRight size={18} /></a></div></article>)}</section>
    <div className="inner-cta"><div className="container"><h2>Not sure which service fits?</h2><p>Describe the project and Dema can discuss the right approach with you.</p><a className="button button-red" href="/contact/#quote-form">Start an enquiry <ArrowRight size={18} /></a></div></div></>
}

function LanguagesPage() {
  return <><PageIntro eyebrow="Language expertise" title="Find the language context for your project" copy="Explore Dema’s published district / place and language list, then contact the team to confirm the requirements for your audience." />
    <section className="section inner-language container"><div className="inner-language-art"><div className="atlas-panel"><img className="atlas-map" src="/assets/uganda-outline.svg" alt="Outline map of Uganda" width="320" height="360" /><div className="atlas-examples"><p>Examples from Dema’s list</p><ul>{['Luganda', 'Runyankore', 'Acholi', 'Lusoga'].map(name => <li key={name}>{name}</li>)}</ul></div></div><figure className="atlas-photo"><img src="/assets/kampala-1440.webp" srcSet="/assets/kampala-720.webp 720w, /assets/kampala-1440.webp 1440w" sizes="(max-width: 780px) 100vw, 50vw" alt="View across Kampala, Uganda" loading="lazy" /><figcaption><strong>Kampala, Uganda</strong><span>Photo: <a href="https://commons.wikimedia.org/wiki/File:View_of_Kampala_city_1.jpg" target="_blank" rel="noopener noreferrer">Dr. S-mon</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></span></figcaption></figure></div><LanguageDirectory /><p className="inner-language-next"><a className="button button-red" href="/contact/#quote-form">Ask about your language <ArrowRight size={18} /></a></p></section></>
}

function AboutPage() {
  const team = [
    { name: 'Dr. Kawalya Deo', image: 'kawalya' },
    { name: 'Dr. Medadi Ssentanda', image: 'medadi' },
  ]
  return <><PageIntro eyebrow="About Dema" title="People and language at the centre" copy="Dema Language Solutions is a Uganda-based language consultancy serving people and organisations who need to communicate across languages." />
    <section className="section container inner-about"><div className="inner-about-copy"><h2>Work with a language team that listens first</h2><p>Dema’s published services cover written translation, live interpretation, audio and video transcription, editing and proofreading, website and app localization, and language teaching.</p><p>Every request has its own audience, subject and format. Share those details with the team to discuss an appropriate service and scope.</p><a className="button button-red" href="/contact/#quote-form">Talk to Dema <ArrowRight size={18} /></a></div><div className="inner-about-photo"><img src="/assets/document-1440.webp" srcSet="/assets/document-720.webp 720w, /assets/document-1440.webp 1440w" sizes="(max-width: 780px) 100vw, 50vw" alt="Illustrative scene of a document being reviewed" loading="lazy" /></div></section>
    <section className="section inner-team"><div className="container"><span className="eyebrow">Our team</span><h2>Meet the people behind Dema</h2><div className="team-grid">{team.map(person => <article className="team-card" key={person.name}><div className="portrait"><img src={`/assets/${person.image}-1440.webp`} alt={`Portrait of ${person.name}`} loading="lazy" /></div><div className="team-card-body"><h3>{person.name}</h3></div></article>)}</div></div></section></>
}

function ContactPage() {
  return <><PageIntro eyebrow="Contact Dema" title="Let’s talk about your project" copy="Tell us what you need and the languages involved. Dema can discuss the scope and prepare a quote." />
    <section className="section container inner-contact"><div className="contact-details"><h2>Get in touch</h2><p>Use the enquiry form or reach Dema directly.</p><a href="mailto:info@demalanguages.com"><Mail size={20} /> info@demalanguages.com</a><a href="tel:+256702442470"><Phone size={20} /> +256 702 442 470</a><a href="tel:+256782374210"><Phone size={20} /> +256 782 374 210</a><a href="https://wa.me/256702442470" target="_blank" rel="noopener noreferrer">WhatsApp Dema <ArrowRight size={18} /></a><p className="contact-address"><MapPin size={20} /> Sir Apollo Kaggwa Road, opposite Stabex, Kampala, Uganda</p></div><EnquiryForm /></section></>
}

function PrivacyPage() {
  // TODO: placeholder — owner and legal reviewer must confirm retention period, hosting location, and PDPO registration details before publication.
  return <><PageIntro eyebrow="Privacy" title="How enquiries are handled" copy="This notice describes the information submitted through this website’s enquiry form." />
    <section className="section container privacy-content"><h2>Information you provide</h2><p>When you use the form, we receive the name, contact details and project information you choose to enter. Please do not submit sensitive documents through this form.</p><h2>Why we use it</h2><p>Dema uses enquiry details to respond to your request, discuss the work and prepare a quote. The form sends your submission through a website server endpoint to Make, which passes the enquiry to Dema’s email inbox.</p><h2>Who receives it</h2><p>Dema and the service providers needed to host the website, process the form and deliver the email may handle this information for the enquiry. The form does not accept file uploads.</p><h2>Your choices</h2><p>You can contact Dema at <a href="mailto:info@demalanguages.com">info@demalanguages.com</a> to ask about your enquiry details or request that they be corrected or deleted, subject to applicable obligations.</p></section></>
}

function InnerFooter() {
  return <footer className="footer inner-footer"><div className="container inner-footer-grid"><div><a className="inner-footer-brand" href="/"><img src="/assets/logo.png" alt="" width="54" height="56" /> <strong>Dema Language Solutions</strong></a><p>Language services rooted in Uganda.</p><nav className="inner-social" aria-label="Dema on social media"><a href="https://www.facebook.com/profile.php?id=100067927387260" target="_blank" rel="noopener noreferrer" aria-label="Dema on Facebook"><Facebook size={18} aria-hidden="true" /></a><a href="https://x.com/dema_solutions" target="_blank" rel="noopener noreferrer" aria-label="Dema on X (Twitter)"><Twitter size={18} aria-hidden="true" /></a><a href="https://www.linkedin.com/in/dema-langauge-solutions-22447427b" target="_blank" rel="noopener noreferrer" aria-label="Dema on LinkedIn"><Linkedin size={18} aria-hidden="true" /></a><a href="mailto:info@demalanguages.com" aria-label="Email Dema"><Mail size={18} aria-hidden="true" /></a></nav></div><nav aria-label="Footer navigation"><a href="/">Home</a><a href="/services/">Services</a><a href="/languages/">Languages</a><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy/">Privacy</a></nav><div><a href="mailto:info@demalanguages.com">info@demalanguages.com</a><a href="tel:+256702442470">+256 702 442 470</a><p>Sir Apollo Kaggwa Road, opposite Stabex, Kampala</p></div></div><div className="container inner-footer-bottom">© {new Date().getFullYear()} Dema Language Solutions</div></footer>
}

export default function ProductionSite({ page }: { page: Page }) {
  const content = { services: <ServicesPage />, languages: <LanguagesPage />, about: <AboutPage />, contact: <ContactPage />, privacy: <PrivacyPage /> }[page]
  return <><a className="skip-link" href="#main">Skip to content</a><Header inner /><main id="main" className="inner-main">{content}</main><InnerFooter /><FloatingContact /></>
}
