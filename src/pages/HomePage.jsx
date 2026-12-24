import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, CheckCircle2, Loader2, Send, MessageCircle, X, ExternalLink, Mail, Phone } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useCurrency } from '../context/CurrencyContext';
import { getServiceDisplayPrice } from '../lib/formDefaults';
import { formatDisplayMoney } from '../lib/quotationPdf';
import { useToast } from '../context/ToastContext';
import { supabase, invokeSendEmail } from '../lib/supabase';
import { isValidEmail, isValidName, isValidPhone, sanitizeSafeUrl, sanitizeText } from '../lib/validation';
import { SlidingArrow } from '../components/Navbar';

const DEFAULT_TEAM = [
  {
    name: 'Aarav Sen',
    role: 'Founder & Architect',
    initials: 'AS',
    tag: 'Systems',
    bg: '#1f1a16',
    fg: '#ff8a3d',
  },
  {
    name: 'Maya Kapoor',
    role: 'Head of Design',
    initials: 'MK',
    tag: 'UI / UX',
    bg: '#ff5a00',
    fg: '#140800',
  },
  {
    name: 'Rohan Das',
    role: 'Lead Engineer',
    initials: 'RD',
    tag: 'Full-Stack',
    bg: '#1a1613',
    fg: '#ffb37a',
  },
  {
    name: 'Elena Vance',
    role: 'SEO & Growth Lead',
    initials: 'EV',
    tag: 'Growth',
    bg: '#ffb37a',
    fg: '#140800',
  },
];

const DEFAULT_REVIEWS = [
  {
    name: 'Vikram Mehta',
    company: 'Meridian Pay',
    project: 'FinTech SaaS Platform',
    quote:
      'The AI Order Studio gave us a clear estimate in minutes, and watching every milestone ship live made the build effortless.',
    initials: 'VM',
  },
  {
    name: 'Sophia Laurent',
    company: 'Vespera Botanics',
    project: 'Custom E-Commerce Store',
    quote:
      'Our checkout conversion jumped 42% right after launch. Design craft, speed, and communication were leagues ahead of other agencies.',
    initials: 'SL',
  },
  {
    name: 'Daniel Brooks',
    company: 'Northstar Ventures',
    project: 'Brand & Marketing Site',
    quote:
      'Zero fluff, transparent pricing, and 100% clean code ownership on delivery. Every milestone landed right on schedule.',
    initials: 'DB',
  },
];

const TICKER_LOGOS = [
  (
    <svg key="kaia" viewBox="0 0 120 40" className="h-9 w-auto shrink-0 fill-current">
      <path d="M14 2h12v5a4 4 0 0 0 4 4h5v16L20 40H8v-5a4 4 0 0 0-4-4H0V15zm11 21V12h-7l-9 9v11h7z" />
      <text x="44" y="28" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="20">Kaïa</text>
    </svg>
  ),
  (
    <svg key="orb" viewBox="0 0 155 40" className="h-9 w-auto shrink-0 fill-current">
      <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" strokeWidth="4.5" />
      <circle cx="34" cy="8" r="4.5" />
      <text x="46" y="29" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="23">ORBITAL</text>
    </svg>
  ),
  (
    <svg key="lum" viewBox="0 0 135 40" className="h-9 w-auto shrink-0 fill-current">
      <path d="M0 40V22a20 20 0 0 1 40 0v18H30V22a10 10 0 0 0-20 0v18z" />
      <text x="48" y="30" fontFamily="Gloock, serif" fontSize="26">Lumen</text>
    </svg>
  ),
  (
    <svg key="nord" viewBox="0 0 140 40" className="h-9 w-auto shrink-0 fill-current">
      <path d="M0 34 18 6l18 28zm10-6h16L18 15z" />
      <text x="44" y="29" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="500" fontSize="22" letterSpacing="2">NORD</text>
    </svg>
  ),
  (
    <svg key="volt" viewBox="0 0 105 40" className="h-9 w-auto shrink-0 fill-current">
      <path d="M22 2h15L28 20h12L16 38l5-14H10z" />
      <text x="46" y="28" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="20">Volt</text>
    </svg>
  ),
  (
    <svg key="ms" viewBox="0 0 175 40" className="h-9 w-auto shrink-0 fill-current">
      <text x="0" y="30" fontFamily="Gloock, serif" fontSize="30">Maison</text>
      <text x="108" y="30" fontFamily="Bricolage Grotesque, sans-serif" fontSize="14" letterSpacing="3">SABLE</text>
    </svg>
  ),
  (
    <svg key="hal" viewBox="0 0 165 40" className="h-9 w-auto shrink-0 fill-current">
      <path d="M10 6h20M6 13h28M10 20h20M6 27h28M10 34h20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <text x="44" y="29" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="22">HALOGEN</text>
    </svg>
  ),
];

const AVATAR_GRADS = [
  'linear-gradient(135deg,#ffb37a,#ff5a00)',
  'linear-gradient(135deg,#fff3e6,#ff8a3d)',
  'linear-gradient(135deg,#ff8a3d,#c74300)',
  'linear-gradient(135deg,#ffd2b0,#ff5a00)',
];

const PHOTO_TILTS = ['-2deg', '1deg', '4.5deg', '5.5deg'];

function ProcessScene({ index }) {
  const mod = index % 4;

  if (mod === 0) {
    // Describe it — AI prompt input scene
    return (
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <rect width="400" height="300" fill="#15120f" />
        <circle cx="320" cy="60" r="120" fill="#ff5a00" opacity=".12" />
        <rect x="38" y="92" width="324" height="114" rx="22" fill="#1f1a16" stroke="#3a3029" />
        <text x="62" y="132" fontFamily="Bricolage Grotesque, sans-serif" fontSize="16.5" fill="#fff3e6">
          a SaaS web app with Stripe billing,
        </text>
        <text x="62" y="156" fontFamily="Bricolage Grotesque, sans-serif" fontSize="16.5" fill="#fff3e6">
          clean auth &amp; live admin dashboard
        </text>
        <rect x="318" y="142" width="2" height="18" fill="#ff8a3d">
          <animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite" />
        </rect>
        <rect x="242" y="172" width="102" height="22" rx="11" fill="#ff5a00" />
        <text x="293" y="187" textAnchor="middle" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="600" fontSize="11.5" fill="#140800">
          Scope now ✦
        </text>
        <circle cx="70" cy="183" r="10" fill="#2b241e" />
        <rect x="67" y="177" width="6" height="9" rx="3" fill="#ff8a3d" />
        <g fill="#a8998a" fontFamily="Bricolage Grotesque, sans-serif" fontSize="12">
          <text x="40" y="238">Try: “custom e-commerce web store”</text>
          <text x="40" y="258">“multi-tenant SaaS web app”</text>
        </g>
      </svg>
    );
  }

  if (mod === 1) {
    // Architect & wireframe options
    return (
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <rect width="400" height="300" fill="#ff5a00" />
        <rect x="38" y="26" width="152" height="118" rx="14" fill="#140800" />
        <rect x="54" y="46" width="120" height="12" rx="6" fill="#ff8a3d" />
        <rect x="54" y="68" width="84" height="8" rx="4" fill="#fff3e6" opacity=".6" />
        <rect x="54" y="92" width="56" height="36" rx="8" fill="#2b241e" />
        <rect x="118" y="92" width="56" height="36" rx="8" fill="#ff5a00" opacity=".4" />

        <rect x="210" y="26" width="152" height="118" rx="14" fill="#140800" />
        <circle cx="256" cy="84" r="28" fill="#ff8a3d" />
        <circle cx="256" cy="84" r="14" fill="#140800" />
        <rect x="298" y="64" width="46" height="10" rx="5" fill="#fff3e6" />
        <rect x="298" y="84" width="38" height="8" rx="4" fill="#a8998a" />
        <rect x="298" y="102" width="44" height="8" rx="4" fill="#ff5a00" />

        <rect x="38" y="158" width="152" height="116" rx="14" fill="#140800" />
        <path d="M56 232 92 198l26 20 34-36 22 50z" fill="#ff5a00" />
        <circle cx="152" cy="184" r="10" fill="#ffb37a" />

        <rect x="210" y="158" width="152" height="116" rx="14" fill="#140800" stroke="#fff3e6" strokeWidth="3.5" />
        <text x="286" y="218" textAnchor="middle" fontFamily="Gloock, serif" fontSize="24" fill="#ff8a3d">Ship!</text>
        <text x="286" y="242" textAnchor="middle" fontFamily="Bricolage Grotesque, sans-serif" fontSize="11.5" fill="#a8998a">Approved blueprint</text>
        <circle cx="352" cy="168" r="12" fill="#ff5a00" />
        <path d="M346 168l4 4 8-8" stroke="#140800" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (mod === 2) {
    // Customize live — design system sliders
    return (
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <rect width="400" height="300" fill="#15120f" />
        <rect x="24" y="24" width="218" height="252" rx="16" fill="#1f1a16" />
        <g opacity=".12" stroke="#fff3e6">
          <path d="M24 80h218M24 140h218M24 200h218M80 24v252M134 24v252M188 24v252" />
        </g>
        <rect x="58" y="64" width="150" height="168" rx="14" fill="none" stroke="#ff8a3d" strokeDasharray="6 6" />
        <rect x="74" y="82" width="118" height="44" rx="10" fill="#ff5a00" />
        <rect x="74" y="138" width="118" height="14" rx="7" fill="#fff3e6" opacity=".85" />
        <rect x="74" y="162" width="84" height="10" rx="5" fill="#a8998a" opacity=".6" />
        <rect x="74" y="188" width="66" height="26" rx="13" fill="#fff3e6" />
        <g fontFamily="Bricolage Grotesque, sans-serif" fontSize="12" fill="#a8998a">
          <text x="262" y="56">Stack</text>
          <rect x="262" y="66" width="52" height="24" rx="12" fill="#2b241e" />
          <text x="288" y="82" textAnchor="middle" fill="#fff3e6">React</text>
          <rect x="318" y="66" width="60" height="24" rx="12" fill="#ff5a00" />
          <text x="348" y="82" textAnchor="middle" fill="#140800" fontWeight="600">Cloud</text>
          <text x="262" y="128">Timeline</text>
          <rect x="262" y="138" width="114" height="4" rx="2" fill="#2b241e" />
          <rect x="262" y="138" width="76" height="4" rx="2" fill="#ff5a00" />
          <circle cx="338" cy="140" r="8" fill="#fff3e6" />
          <text x="262" y="186">Milestones</text>
          <rect x="262" y="196" width="114" height="4" rx="2" fill="#2b241e" />
          <rect x="262" y="196" width="48" height="4" rx="2" fill="#ff5a00" />
          <circle cx="310" cy="198" r="8" fill="#fff3e6" />
          <rect x="262" y="232" width="114" height="30" rx="15" fill="#fff3e6" />
          <text x="319" y="252" textAnchor="middle" fill="#140800" fontWeight="600">Lock Quote</text>
        </g>
      </svg>
    );
  }

  // Launch & Live Track scene
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <rect width="400" height="300" fill="#ff8a3d" />
      <circle cx="80" cy="60" r="95" fill="#ffb37a" opacity=".55" />
      <rect x="52" y="48" width="296" height="204" rx="22" fill="#140800" />
      <circle cx="82" cy="76" r="6" fill="#ff5a00" />
      <circle cx="102" cy="76" r="6" fill="#ffb37a" opacity=".5" />
      <circle cx="122" cy="76" r="6" fill="#fff3e6" opacity=".25" />
      <text x="74" y="132" fontFamily="Gloock, serif" fontSize="27" fill="#fff3e6">Live in production</text>
      <rect x="74" y="156" width="252" height="12" rx="6" fill="#2b241e" />
      <rect x="74" y="156" width="224" height="12" rx="6" fill="#ff5a00" />
      <text x="74" y="206" fontFamily="Spline Sans Mono, monospace" fontSize="13" fill="#ff8a3d">✓ 100% code ownership</text>
      <text x="74" y="228" fontFamily="Spline Sans Mono, monospace" fontSize="13" fill="#a8998a">✓ Real-time order tracker</text>
    </svg>
  );
}

function SplitText({ text, startDelay = 0.2, className = '' }) {
  return (
    <span className={className}>
      {[...text].map((ch, i) => (
        <span
          key={i}
          className="peelo-ch"
          style={{ animationDelay: `${(startDelay + i * 0.042).toFixed(2)}s` }}
        >
          {ch === ' ' ? '\u00a0' : ch}
        </span>
      ))}
    </span>
  );
}

function WordBlur({ text, startDelay = 0.95 }) {
  const words = (text || '').split(' ').filter(Boolean);
  return (
    <>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          <span
            className="peelo-word"
            style={{ animationDelay: `${(startDelay + i * 0.025).toFixed(2)}s` }}
          >
            {w}
          </span>{' '}
        </React.Fragment>
      ))}
    </>
  );
}

export function HomePage() {
  const { settings, services, getPage, loading, error, refreshConfig } = useSiteConfig();
  const { currency, rate } = useCurrency();
  const notify = useToast();
  const page = getPage('home');
  const content = page?.content_json || {};

  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [selectedMember, setSelectedMember] = useState(null);
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactErr, setContactErr] = useState('');

  // Review slider drag-and-snap state
  const slidesRef = useRef(null);
  const dragRef = useRef({ down: false, startX: 0, startScroll: 0, paused: false });
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    if (page?.seo_title) document.title = page.seo_title;
  }, [page]);

  const handleBump = (e) => {
    const el = e.currentTarget;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  };

  const handleHomeContact = async (e) => {
    e.preventDefault();
    if (!supabase) {
      const msg = 'Supabase is not configured yet.';
      setContactErr(msg);
      notify.error(msg);
      return;
    }
    if (!isValidName(contactForm.name)) {
      const msg = 'Please enter your full name (minimum 2 characters).';
      setContactErr(msg);
      notify.error(msg);
      return;
    }
    if (!isValidEmail(contactForm.email)) {
      const msg = 'Please enter a valid email address.';
      setContactErr(msg);
      notify.error(msg);
      return;
    }
    if (!isValidPhone(contactForm.phone)) {
      const msg = 'Please enter a valid phone / WhatsApp number (7–15 digits).';
      setContactErr(msg);
      notify.error(msg);
      return;
    }
    if (sanitizeText(contactForm.message, 2000).length < 5) {
      const msg = 'Please enter a brief message (minimum 5 characters).';
      setContactErr(msg);
      notify.error(msg);
      return;
    }
    setContactSending(true);
    setContactErr('');
    const tid = notify.loading('Sending your message...');
    try {
      const payload = {
        name: sanitizeText(contactForm.name, 100),
        email: contactForm.email.trim().toLowerCase(),
        phone: sanitizeText(contactForm.phone, 30),
        message: sanitizeText(contactForm.message, 2000),
      };
      const { error: dbErr } = await supabase.from('contact_messages').insert(payload);
      if (dbErr) throw dbErr;
      await invokeSendEmail('contact_submitted', payload);
      setContactSent(true);
      setContactForm({ name: '', email: '', phone: '', message: '' });
      notify.update(tid, 'success', 'Message received! An architect will reply shortly.');
    } catch (err) {
      const msg = err?.message || 'Unable to send message right now.';
      setContactErr(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setContactSending(false);
    }
  };

  const featuredServices = services.filter((s) => s.is_active !== false && s.is_featured !== false);
  const processSteps = Array.isArray(content.process_steps) ? content.process_steps : [];
  const showcaseItems = Array.isArray(content.showcase_items) ? content.showcase_items : [];
  const teamMembers =
    Array.isArray(content.team_members) && content.team_members.length > 0
      ? content.team_members
      : DEFAULT_TEAM;
  const reviews =
    Array.isArray(content.reviews) && content.reviews.length > 0
      ? content.reviews
      : DEFAULT_REVIEWS;
  const faqs = Array.isArray(content.faqs) ? content.faqs : [];
  const ctaBanner = content.cta_banner || {};

  // Build punchy 2-line condensed hero title matching Peelo rhythm
  const rawHeroTitle = (content.hero_title || 'Say it. Ship it.').trim();
  const titleWords = rawHeroTitle.split(/\s+/).filter(Boolean);
  const isShortHero = titleWords.length <= 4;
  const line1 = isShortHero
    ? titleWords.slice(0, Math.ceil(titleWords.length / 2)).join(' ')
    : titleWords.slice(0, Math.ceil(titleWords.length * 0.5)).join(' ');
  const line2 = isShortHero
    ? titleWords.slice(Math.ceil(titleWords.length / 2)).join(' ')
    : titleWords.slice(Math.ceil(titleWords.length * 0.5)).join(' ');

  // Scale hero font nicely so long CMS headlines never overflow on mobile or desktop
  const maxLineLen = Math.max(line1.length, line2.length);
  const heroFontSize =
    maxLineLen > 18
      ? 'clamp(2.2rem, 6.4vw, 5.8rem)'
      : maxLineLen > 12
        ? 'clamp(2.7rem, 8.2vw, 7.8rem)'
        : 'clamp(3.3rem, 11.4vw, 11.2rem)';

  const whatsappClean = (settings?.whatsapp || '').replace(/[^\d]/g, '');

  // Review slider autoplay & helpers
  const goToSlide = (idx) => {
    const sl = slidesRef.current;
    if (!sl) return;
    const child = sl.children[idx];
    if (!child) return;
    sl.scrollTo({ left: child.offsetLeft - sl.offsetLeft, behavior: 'smooth' });
    setActiveSlide(idx);
  };

  const getClosestSlide = () => {
    const sl = slidesRef.current;
    if (!sl) return 0;
    let best = 0;
    let min = Infinity;
    Array.from(sl.children).forEach((ch, i) => {
      const dist = Math.abs(ch.offsetLeft - sl.offsetLeft - sl.scrollLeft);
      if (dist < min) {
        min = dist;
        best = i;
      }
    });
    return best;
  };

  useEffect(() => {
    if (
      reviews.length <= 1 ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return undefined;
    }
    const id = setInterval(() => {
      if (!dragRef.current.paused && !dragRef.current.down) {
        goToSlide((getClosestSlide() + 1) % reviews.length);
      }
    }, 5200);
    return () => clearInterval(id);
  }, [reviews.length]);

  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || !slidesRef.current) return;
    dragRef.current.down = true;
    dragRef.current.startX = e.clientX;
    dragRef.current.startScroll = slidesRef.current.scrollLeft;
    slidesRef.current.classList.add('drag');
  };

  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current.down || !slidesRef.current) return;
      slidesRef.current.scrollLeft = dragRef.current.startScroll - (e.clientX - dragRef.current.startX);
    };
    const onUp = () => {
      if (!dragRef.current.down || !slidesRef.current) return;
      dragRef.current.down = false;
      slidesRef.current.classList.remove('drag');
      goToSlide(getClosestSlide());
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  if (loading && !page) {
    return (
      <div className="peelo-container min-h-screen flex flex-col items-center justify-center gap-6 pt-24">
        <div className="w-48 h-8 rounded-full bg-[var(--card)] border border-[var(--line)] animate-pulse" />
        <div className="w-full max-w-3xl h-32 rounded-3xl bg-[var(--card)] border border-[var(--line)] animate-pulse" />
        <div className="w-2/3 max-w-md h-10 rounded-full bg-[var(--card)] border border-[var(--line)] animate-pulse" />
      </div>
    );
  }

  if (!loading && !page && error) {
    return (
      <div className="peelo-container py-40 text-center flex flex-col items-center gap-4">
        <h2 className="peelo-h2">Unable to load page content</h2>
        <p className="text-[var(--muted)]">{error}</p>
        <button type="button" onClick={refreshConfig} className="p-btn p-btn-primary">
          <span>Retry Connection</span>
        </button>
      </div>
    );
  }

  // Highlight featured service (exact Peelo middle solid-orange card)
  const hotIndex = featuredServices.findIndex((s) => s.slug === 'web-app-saas') !== -1
    ? featuredServices.findIndex((s) => s.slug === 'web-app-saas')
    : Math.min(1, Math.max(0, featuredServices.length - 1));

  return (
    <div className="flex flex-col">
      {/* ================= HERO (Peelo Exact Composition — Upgraded Mobile Layout) ================= */}
      <section
        className="relative min-h-[100svh] flex items-center justify-center pb-[64px] sm:pb-[115px] overflow-hidden"
        style={{ paddingTop: 'calc(clamp(108px, 14vw, 175px) + var(--top-banner-h, 0px))' }}
      >
        <div className="peelo-hero-glow" aria-hidden="true" />

        <div className="peelo-container relative flex flex-col items-center text-center gap-4 sm:gap-6">
          {/* Pulsing pill badge */}
          <Link to="/order" className="peelo-pill hover:border-[var(--line-hover)] transition-colors !text-[12px] sm:!text-[13px] !px-3.5 sm:!px-4 !py-1.5">
            <span className="peelo-dot" />
            <span>{content.hero_badge || settings?.tagline || 'Accepting new builds now'}</span>
          </Link>

          <div className="flex flex-col items-center gap-5 sm:gap-8 w-full">
            <div className="relative flex flex-col items-center gap-3 sm:gap-3.5 max-w-5xl mx-auto px-2 sm:px-4 w-full">
              {/* Mobile Top Stickers — symmetrically framing headline with zero text overlap */}
              <div className="sm:hidden flex items-center justify-center gap-6 mb-1" aria-hidden="false">
                <button
                  type="button"
                  onClick={handleBump}
                  aria-label="Sticker: code bot"
                  className="peelo-sticker !static w-[50px] shrink-0"
                  style={{ animationDelay: '0.55s', '--rot': 'rotate(-10deg)' }}
                >
                  <svg viewBox="0 0 120 120">
                    <rect x="18" y="30" width="84" height="74" rx="22" fill="#fff3e6" />
                    <rect x="24" y="36" width="72" height="62" rx="18" fill="#ff5a00" />
                    <rect x="34" y="50" width="52" height="30" rx="12" fill="#140800" />
                    <text x="60" y="71" textAnchor="middle" fontFamily="Spline Sans Mono, monospace" fontWeight="700" fontSize="16" fill="#ffd2b0">&lt;/&gt;</text>
                    <path d="M52 88q8 5 16 0" stroke="#140800" strokeWidth="4" fill="none" strokeLinecap="round" />
                    <path d="M60 30V14" stroke="#fff3e6" strokeWidth="9" strokeLinecap="round" />
                    <path d="M60 30V16" stroke="#140800" strokeWidth="3" strokeLinecap="round" />
                    <circle cx="60" cy="12" r="8" fill="#fff3e6" />
                    <circle cx="60" cy="12" r="5" fill="#ff8a3d" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={handleBump}
                  aria-label="Sticker: fast launch"
                  className="peelo-sticker !static w-[48px] shrink-0"
                  style={{ animationDelay: '0.68s', '--rot': 'rotate(9deg)' }}
                >
                  <svg viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="54" fill="#fff3e6" />
                    <circle cx="60" cy="60" r="47" fill="#ff8a3d" />
                    <circle cx="60" cy="60" r="47" fill="none" stroke="#140800" strokeWidth="2" strokeDasharray="4 6" />
                    <path d="M66 18 36 66h20l-6 36 34-50H62z" fill="#140800" stroke="#fff3e6" strokeWidth="4" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              <h1
                className="peelo-h1 text-balance"
                style={{ fontSize: heroFontSize }}
              >
                <SplitText text={line1} startDelay={0.18} />
                {line2 && (
                  <>
                    <br />
                    <SplitText text={line2} startDelay={0.48} className="text-[#ff5a00]" />
                  </>
                )}
              </h1>

              <h2 className="peelo-serif-sub font-serif font-normal text-[clamp(1.38rem,4vw,3.45rem)] leading-[1.15] tracking-[-0.02em] text-[var(--text)] text-balance mt-0.5 sm:mt-1 max-w-[340px] sm:max-w-none">
                {content.hero_kicker || settings?.tagline || 'The AI-powered web agency for modern teams'}
              </h2>

              {/* Floating Clickable Agency Stickers (Tablet / Desktop corner composition) */}
              <button
                type="button"
                onClick={handleBump}
                aria-label="Sticker: code bot"
                className="peelo-sticker hidden sm:block w-[76px] md:w-[96px] lg:w-[130px] -top-12 lg:-top-16 -left-2 lg:-left-16"
                style={{ animationDelay: '0.9s', '--rot': 'rotate(-8deg)' }}
              >
                <svg viewBox="0 0 120 120">
                  <rect x="18" y="30" width="84" height="74" rx="22" fill="#fff3e6" />
                  <rect x="24" y="36" width="72" height="62" rx="18" fill="#ff5a00" />
                  <rect x="34" y="50" width="52" height="30" rx="12" fill="#140800" />
                  <text x="60" y="71" textAnchor="middle" fontFamily="Spline Sans Mono, monospace" fontWeight="700" fontSize="16" fill="#ffd2b0">&lt;/&gt;</text>
                  <path d="M52 88q8 5 16 0" stroke="#140800" strokeWidth="4" fill="none" strokeLinecap="round" />
                  <path d="M60 30V14" stroke="#fff3e6" strokeWidth="9" strokeLinecap="round" />
                  <path d="M60 30V16" stroke="#140800" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="60" cy="12" r="8" fill="#fff3e6" />
                  <circle cx="60" cy="12" r="5" fill="#ff8a3d" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleBump}
                aria-label="Sticker: spark flame"
                className="peelo-sticker hidden sm:block w-[74px] md:w-[92px] lg:w-[128px] bottom-10 lg:bottom-12 -left-4 lg:-left-20"
                style={{ animationDelay: '1.0s', '--rot': 'rotate(6deg)' }}
              >
                <svg viewBox="0 0 120 120">
                  <path d="M60 112c-28 0-44-18-44-40 0-20 14-30 20-46 2 12 8 18 14 20 0-16 10-32 26-40-4 18 6 28 14 38s14 18 14 30c0 22-18 38-44 38z" fill="#fff3e6" />
                  <path d="M60 104c-22 0-36-14-36-32 0-14 8-22 14-34 3 10 9 16 16 18 0-14 6-26 18-34-2 16 6 24 12 32s12 16 12 26c0 16-14 24-36 24z" fill="#ff5a00" />
                  <path d="M60 104c-12 0-20-8-20-18 0-8 6-14 10-20 2 6 6 8 10 8 0-8 4-14 10-18 0 10 4 14 8 18s4 8 4 12c0 12-10 18-22 18z" fill="#ffb37a" />
                  <circle cx="52" cy="86" r="3" fill="#140800" />
                  <circle cx="66" cy="86" r="3" fill="#140800" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleBump}
                aria-label="Sticker: ship it"
                className="peelo-sticker hidden sm:block w-[74px] md:w-[92px] lg:w-[126px] bottom-10 lg:bottom-12 -right-4 lg:-right-20"
                style={{ animationDelay: '1.1s', '--rot': 'rotate(-5deg)' }}
              >
                <svg viewBox="0 0 120 120">
                  <path d="M14 22h92q8 0 8 8v52q0 8-8 8H52l-22 20 2-20H14q-8 0-8-8V30q0-8 8-8z" fill="#fff3e6" />
                  <path d="M18 28h84q6 0 6 6v44q0 6-6 6H50l-14 12 1-12H18q-6 0-6-6V34q0-6 6-6z" fill="#140800" />
                  <text x="60" y="65" textAnchor="middle" fontFamily="Gloock, serif" fontSize="24" fill="#ff8a3d">ship!</text>
                </svg>
              </button>

              <button
                type="button"
                onClick={handleBump}
                aria-label="Sticker: fast launch"
                className="peelo-sticker hidden sm:block w-[74px] md:w-[92px] lg:w-[126px] -top-10 lg:-top-14 -right-2 lg:-right-16"
                style={{ animationDelay: '1.2s', '--rot': 'rotate(9deg)' }}
              >
                <svg viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="54" fill="#fff3e6" />
                  <circle cx="60" cy="60" r="47" fill="#ff8a3d" />
                  <circle cx="60" cy="60" r="47" fill="none" stroke="#140800" strokeWidth="2" strokeDasharray="4 6" />
                  <path d="M66 18 36 66h20l-6 36 34-50H62z" fill="#140800" stroke="#fff3e6" strokeWidth="4" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {content.hero_subtitle && (
              <p className="max-w-[580px] text-[15px] sm:text-[18px] text-[var(--muted)] leading-relaxed text-balance px-1 sm:px-0">
                <WordBlur text={content.hero_subtitle} startDelay={0.95} />
              </p>
            )}
          </div>

          <div className="peelo-hero-btns flex flex-col sm:flex-row items-center gap-3 sm:gap-3.5 pt-1 sm:pt-2 w-full sm:w-auto max-w-[340px] sm:max-w-none">
            <Link to="/order" className="p-btn p-btn-primary w-full sm:w-auto px-7 py-3.5">
              <span>{content.hero_cta_primary || 'Start my project'}</span>
            </Link>
            <a href="#how" className="p-btn w-full sm:w-auto px-7 py-3.5">
              <span>See how it works</span>
              <SlidingArrow />
            </a>
          </div>

          {/* Mobile Bottom Stickers & Quick Value Strip */}
          <div className="sm:hidden flex items-center justify-center gap-5 pt-3">
            <button
              type="button"
              onClick={handleBump}
              aria-label="Sticker: spark flame"
              className="peelo-sticker !static w-[46px] shrink-0"
              style={{ animationDelay: '1.2s', '--rot': 'rotate(8deg)' }}
            >
              <svg viewBox="0 0 120 120">
                <path d="M60 112c-28 0-44-18-44-40 0-20 14-30 20-46 2 12 8 18 14 20 0-16 10-32 26-40-4 18 6 28 14 38s14 18 14 30c0 22-18 38-44 38z" fill="#fff3e6" />
                <path d="M60 104c-22 0-36-14-36-32 0-14 8-22 14-34 3 10 9 16 16 18 0-14 6-26 18-34-2 16 6 24 12 32s12 16 12 26c0 16-14 24-36 24z" fill="#ff5a00" />
                <path d="M60 104c-12 0-20-8-20-18 0-8 6-14 10-20 2 6 6 8 10 8 0-8 4-14 10-18 0 10 4 14 8 18s4 8 4 12c0 12-10 18-22 18z" fill="#ffb37a" />
                <circle cx="52" cy="86" r="3" fill="#140800" />
                <circle cx="66" cy="86" r="3" fill="#140800" />
              </svg>
            </button>

            <div className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl bg-[var(--card)]/90 border border-[var(--line)]">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#ff8a3d]">
                2-min Scope · Live Tracker
              </span>
              <span className="text-[11px] text-[var(--muted)]">
                100% Code Ownership
              </span>
            </div>

            <button
              type="button"
              onClick={handleBump}
              aria-label="Sticker: ship it"
              className="peelo-sticker !static w-[46px] shrink-0"
              style={{ animationDelay: '1.3s', '--rot': 'rotate(-7deg)' }}
            >
              <svg viewBox="0 0 120 120">
                <path d="M14 22h92q8 0 8 8v52q0 8-8 8H52l-22 20 2-20H14q-8 0-8-8V30q0-8 8-8z" fill="#fff3e6" />
                <path d="M18 28h84q6 0 6 6v44q0 6-6 6H50l-14 12 1-12H18q-6 0-6-6V34q0-6 6-6z" fill="#140800" />
                <text x="60" y="65" textAnchor="middle" fontFamily="Gloock, serif" fontSize="24" fill="#ff8a3d">ship!</text>
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* ================= PRESS / LOGO TICKER ================= */}
      <section aria-label="Trusted by teams" className="py-4">
        <div className="peelo-container">
          <p className="text-center text-[var(--dim)] text-[14px]">
            Trusted by founders, studios and fast-moving product teams
          </p>
          <div className="peelo-ticker text-[var(--text)]">
            <div className="peelo-track">
              {TICKER_LOGOS}
              <div aria-hidden="true" className="contents">
                {TICKER_LOGOS}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= GALLERY / SELECTED WORK ================= */}
      {showcaseItems.length > 0 && (
        <section id="gallery" className="py-20 sm:py-24">
          <div className="peelo-container">
            <div className="flex flex-col lg:flex-row justify-between items-start gap-6 mb-14 sm:mb-20">
              <div className="flex items-start gap-2.5 max-w-[520px]">
                <h2 className="peelo-h2 !text-[var(--muted)]">
                  {content.showcase_heading || 'Selected Work'}
                </h2>
                <span className="text-[14px] text-[#ff8a3d] pt-2 font-medium">(140+)</span>
              </div>
              <p className="w-full lg:w-[58%] max-w-[600px] text-[20px] sm:text-[26px] font-medium leading-[1.3] lg:text-right text-[var(--text)] text-balance">
                {content.showcase_subheading || 'Real web products shipped for SaaS teams, online stores, and growing brands.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {showcaseItems.map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.02 }}
                  transition={{ duration: 0.5, delay: (idx % 2) * 0.08 }}
                >
                  <Link to="/order" className="peelo-work h-full">
                    <div className="peelo-work-media bg-[var(--bg-elev)]">
                      <div className="peelo-work-overlay">
                        <small>{item.tag || 'Project Brief'}</small>
                        <h6>“{item.subtitle || item.title}”</h6>
                      </div>
                      <img src={item.image} alt={item.title} loading="lazy" />
                    </div>
                    <div className="px-1 flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <h5
                          className="text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[var(--text)] truncate"
                          style={{ fontVariationSettings: '"wdth" 85' }}
                        >
                          {item.title}
                        </h5>
                        <p className="text-[var(--muted)] text-[15px] truncate">{item.subtitle}</p>
                      </div>
                      {item.tag && (
                        <span className="shrink-0 text-[13px] px-3 py-1 rounded-full border border-[var(--line)] text-[var(--muted)] whitespace-nowrap">
                          {item.tag}
                        </span>
                      )}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>

            <div className="flex justify-center mt-12">
              <Link to="/services" className="p-btn px-7">
                <span>Browse all packages</span>
                <SlidingArrow />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ================= HOW IT WORKS (Sticky Stacked Rows!) ================= */}
      {processSteps.length > 0 && (
        <section id="how" className="py-20 sm:py-24">
          <div className="peelo-container">
            <div className="flex flex-col lg:flex-row justify-between items-start gap-6 mb-14 sm:mb-20">
              <div className="flex items-start gap-2.5 max-w-[520px]">
                <h2 className="peelo-h2 !text-[var(--muted)]">
                  {content.process_heading || 'How it works'}
                </h2>
              </div>
              <p className="w-full lg:w-[58%] max-w-[600px] text-[20px] sm:text-[26px] font-medium leading-[1.3] lg:text-right text-[var(--text)] text-balance">
                {content.process_subheading || 'From a quick guided conversation to live production code in days, not months.'}
              </p>
            </div>

            <div className="flex flex-col">
              {processSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="peelo-svc border-t border-[var(--line)] flex-col lg:flex-row items-start lg:items-center"
                >
                  <div className="relative w-full lg:w-[58%] flex flex-col sm:flex-row lg:items-center gap-4 lg:gap-8">
                    <span className="lg:absolute lg:-top-11 lg:left-0 text-[13px] font-semibold text-[#ff5a00]">
                      0{step.step || idx + 1}
                    </span>
                    <h5
                      className="w-full sm:w-[40%] text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] text-[var(--text)]"
                      style={{ fontVariationSettings: '"wdth" 80' }}
                    >
                      {step.title}
                    </h5>
                    <p className="flex-1 text-[var(--muted)] text-[16px] leading-relaxed text-balance">
                      {step.desc}
                    </p>
                  </div>
                  <div className="w-full lg:flex-1 aspect-[1.33] rounded-[14px] overflow-hidden border border-[var(--line)]">
                    <ProcessScene index={idx} />
                  </div>
                </div>
              ))}
              <div className="h-px bg-[var(--line)]" />
            </div>
          </div>
        </section>
      )}

      {/* ================= STUDIO / TEAM CARD (Peelo About Card + Tilted Polaroids) ================= */}
      <section id="team" className="py-20 sm:py-24">
        <div className="peelo-container">
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.02 }}
            transition={{ duration: 0.55 }}
            className="peelo-about-card"
          >
            <div className="peelo-about-glow" aria-hidden="true" />
            <div className="peelo-about-grid" aria-hidden="true" />

            <div className="relative z-[1] flex flex-col items-center gap-6 text-center max-w-2xl">
              <h2 className="peelo-h2">
                {content.team_heading || `Meet ${settings?.site_name || 'STACKYR Web'}`}
              </h2>
              <p className="text-[var(--muted)] text-[17px] leading-relaxed text-balance">
                {content.team_subheading || 'Senior engineers, product designers, and architects behind every launch — shipping clean code you own 100%.'}
              </p>
              <div className="flex flex-wrap gap-2.5 justify-center mb-1">
                {['2-min AI scope', '4h architect quote', 'Live tracker', '100% ownership'].map((spec) => (
                  <span
                    key={spec}
                    className="text-[13.5px] px-3.5 py-1.5 rounded-full bg-[#ff5a00]/10 border border-[#ff5a00]/30 text-[#ff8a3d]"
                  >
                    {spec}
                  </span>
                ))}
              </div>
              <Link to="/order" className="p-btn p-btn-primary px-7">
                <span>Start a project</span>
                <SlidingArrow />
              </Link>
            </div>

            <div className="relative z-[1] flex flex-wrap justify-center gap-x-4 gap-y-12 sm:gap-x-10 lg:gap-x-12 w-full pt-3 pb-4">
              {teamMembers.map((member, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    handleBump(e);
                    setSelectedMember({ ...member, _idx: idx });
                  }}
                  aria-label={`View ${member.name}'s profile`}
                  className="peelo-photo text-left !flex-none w-[calc(50%-0.5rem)] sm:w-[215px] lg:w-[248px] !aspect-[3/4] group focus:outline-none"
                  style={{ '--r': PHOTO_TILTS[idx % PHOTO_TILTS.length] }}
                >
                  <div className="inner bg-[var(--bg-elev)] border border-[var(--line)] relative">
                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex flex-col items-center justify-center p-5 text-center gap-2"
                        style={{
                          background: member.bg || (idx % 2 === 1 ? '#ff5a00' : '#1f1a16'),
                          color: member.fg || (idx % 2 === 1 ? '#140800' : '#fff3e6'),
                        }}
                      >
                        <span
                          className="text-[48px] font-extrabold leading-none tracking-[-0.04em]"
                          style={{ fontVariationSettings: '"wdth" 75' }}
                        >
                          {member.initials || member.name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="font-serif text-[19px] leading-tight mt-1">
                          {member.name}
                        </span>
                        <span className="text-[12px] opacity-80 font-medium">
                          {member.role}
                        </span>
                      </div>
                    )}
                    <span className="pointer-events-none absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[10px] font-medium text-[#fff3e6] opacity-0 group-hover:opacity-100 transition-opacity">
                      View profile
                    </span>
                  </div>
                  <span className="block absolute left-0 right-0 -bottom-8 text-[12.5px] sm:text-[13px] text-[var(--dim)] group-hover:text-[#ff8a3d] text-center truncate transition-colors">
                    {member.name} · {member.tag || member.role}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Team Member Full Profile Modal — Portaled to document.body so it sits strictly ABOVE Navbar & Banners */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedMember && (
              <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSelectedMember(null)}
                  className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                />
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label={selectedMember.name}
                  initial={{ opacity: 0, scale: 0.94, y: 18, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.95, y: 12, filter: 'blur(6px)' }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 w-full max-w-[360px] sm:max-w-2xl max-h-[86dvh] rounded-[24px] sm:rounded-[28px] bg-[var(--card)] border border-[var(--line)] overflow-hidden flex flex-col sm:flex-row shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)]"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    aria-label="Close profile"
                    className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full border border-white/25 bg-black/75 backdrop-blur-md inline-flex items-center justify-center text-white hover:bg-[#ff5a00] hover:text-[#140800] cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* Left / Top Portrait — compact height on mobile */}
                  <div className="sm:w-[44%] shrink-0 bg-[var(--bg-elev)] h-[215px] sm:h-auto sm:min-h-[340px] relative overflow-hidden">
                    {selectedMember.avatar ? (
                      <img
                        src={selectedMember.avatar}
                        alt={selectedMember.name}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
                        style={{
                          background: selectedMember.bg || '#ff5a00',
                          color: selectedMember.fg || '#140800',
                        }}
                      >
                        <span className="text-[64px] sm:text-[72px] font-extrabold leading-none tracking-[-0.04em]">
                          {selectedMember.initials || String(selectedMember.name || 'TM').slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Right / Bottom Details */}
                  <div className="flex-1 min-w-0 p-4 sm:p-7 overflow-y-auto flex flex-col justify-between gap-4 sm:gap-5">
                    <div className="flex flex-col gap-2.5 sm:gap-3">
                      {selectedMember.tag && (
                        <div className="flex flex-wrap items-center gap-2 sm:pr-8">
                          <span className="px-3 py-1 rounded-full bg-[#ff5a00]/15 border border-[#ff5a00]/30 text-[#ff8a3d] text-[11px] sm:text-[11.5px] font-semibold">
                            {selectedMember.tag}
                          </span>
                        </div>
                      )}

                      <div>
                        <h3 className="font-serif text-[25px] sm:text-[32px] leading-[1.1] text-[var(--text)]">
                          {selectedMember.name}
                        </h3>
                        {selectedMember.role && (
                          <p className="text-[14px] sm:text-[14.5px] font-medium text-[#ff8a3d] mt-1">
                            {selectedMember.role}
                          </p>
                        )}
                      </div>

                      {selectedMember.bio ? (
                        <p className="text-[13.5px] sm:text-[14.5px] text-[var(--muted)] leading-relaxed whitespace-pre-wrap pt-0.5">
                          {selectedMember.bio}
                        </p>
                      ) : (
                        <p className="text-[13.5px] text-[var(--dim)] italic pt-0.5">
                          Core member of the {settings?.site_name || 'STACKYR Web'} team.
                        </p>
                      )}

                      {(selectedMember.email || selectedMember.phone || selectedMember.linkedin || selectedMember.github || selectedMember.twitter || selectedMember.website) && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--line)]">
                          {selectedMember.email && (
                            <a
                              href={`mailto:${selectedMember.email}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] text-[12px] text-[var(--text)] hover:border-[#ff5a00]/50"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#ff8a3d]" />
                              <span>{selectedMember.email}</span>
                            </a>
                          )}
                          {selectedMember.phone && (
                            <a
                              href={`tel:${selectedMember.phone}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] text-[12px] text-[var(--text)] hover:border-[#ff5a00]/50"
                            >
                              <Phone className="w-3.5 h-3.5 text-[#ff8a3d]" />
                              <span>{selectedMember.phone}</span>
                            </a>
                          )}
                          {[
                            { key: 'linkedin', label: 'LinkedIn' },
                            { key: 'github', label: 'GitHub' },
                            { key: 'twitter', label: 'X / Twitter' },
                            { key: 'website', label: 'Portfolio' },
                          ].map(({ key, label }) => {
                            const url = selectedMember[key] ? sanitizeSafeUrl(selectedMember[key]) : '';
                            if (!url) return null;
                            return (
                              <a
                                key={key}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] text-[12px] text-[var(--text)] hover:border-[#ff5a00]/50"
                              >
                                <span>{label}</span>
                                <ExternalLink className="w-3 h-3 text-[#ff8a3d]" />
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <Link
                      to="/order"
                      onClick={() => setSelectedMember(null)}
                      className="p-btn p-btn-primary w-full py-2.5"
                    >
                      <span>Start a project with us</span>
                      <SlidingArrow />
                    </Link>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* ================= PLANS / SERVICES (With Solid Orange Highlight Card!) ================= */}
      {featuredServices.length > 0 && (
        <section id="services" className="py-20 sm:py-24">
          <div className="peelo-container">
            <div className="flex flex-col lg:flex-row justify-between items-start gap-6 mb-14 sm:mb-20">
              <div className="flex items-start gap-2.5 max-w-[520px]">
                <h2 className="peelo-h2 !text-[var(--muted)]">
                  {content.services_heading || 'Packages'}
                </h2>
              </div>
              <p className="w-full lg:w-[58%] max-w-[600px] text-[20px] sm:text-[26px] font-medium leading-[1.3] lg:text-right text-[var(--text)] text-balance">
                {content.services_subheading || 'Transparent starting scopes. Pick a package and customize features inside our AI Order Studio.'}
              </p>
            </div>

            <div
              className={`grid grid-cols-1 gap-6 ${
                featuredServices.length >= 4
                  ? 'md:grid-cols-2 xl:grid-cols-4'
                  : 'lg:grid-cols-3'
              }`}
            >
              {featuredServices.map((srv, idx) => {
                const isHot = idx === hotIndex;
                return (
                  <motion.div
                    key={srv.id}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.02 }}
                    transition={{ duration: 0.45, delay: idx * 0.06 }}
                    className={`peelo-plan h-full ${isHot ? 'peelo-plan-hot' : ''}`}
                  >
                    {isHot && (
                      <span className="absolute top-5 right-5 text-[12.5px] font-semibold px-3 py-1 rounded-full bg-[#140800] text-[#ff8a3d]">
                        Most picked
                      </span>
                    )}
                    <h3
                      className="text-[24px] font-bold tracking-[-0.02em] pr-20"
                      style={{ fontVariationSettings: '"wdth" 80' }}
                    >
                      {srv.title}
                    </h3>
                    <div className="peelo-plan-price">
                      {formatDisplayMoney(getServiceDisplayPrice(srv, currency, rate), currency)}
                      <small className={`block text-[14px] font-sans mt-1.5 ${isHot ? 'text-[#3a1500]' : 'text-[var(--muted)]'}`}>
                        starting · {srv.timeline}
                      </small>
                    </div>
                    <p className={`text-[15px] leading-snug ${isHot ? 'peelo-plan-muted' : 'text-[var(--muted)]'}`}>
                      {srv.short_desc}
                    </p>
                    <ul className="flex flex-col gap-2.5 flex-1 text-[15px]">
                      {(Array.isArray(srv.features) ? srv.features : []).slice(0, 4).map((feat, i) => (
                        <li key={i} className="peelo-plan-li">
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to={`/order?service=${encodeURIComponent(srv.slug)}`}
                      className="p-btn w-full mt-2"
                    >
                      <span>Start {srv.title.split(' ')[0]}</span>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            <p className="mt-7 text-center text-[var(--dim)] text-[14px]">
              100% source code ownership on delivery. Fixed quote confirmed by a senior architect within 4 business hours.
            </p>
          </div>
        </section>
      )}

      {/* ================= REVIEWS (Peelo 9-col Drag & Snap Slider) ================= */}
      <section id="reviews" className="py-20 sm:py-24">
        <div className="peelo-container">
          <div className="grid grid-cols-1 lg:grid-cols-9 gap-10 lg:gap-6 items-center">
            <div className="lg:col-span-3 flex flex-col gap-4 lg:self-start">
              <h2 className="peelo-h2 !text-[var(--muted)]">
                {content.reviews_heading || 'Shipped and approved'}
              </h2>
              <p className="text-[var(--muted)] text-[16.5px] leading-relaxed max-w-[380px]">
                {content.reviews_subheading || 'What founders and product leads say after launching with us.'}
              </p>
            </div>

            <div className="lg:col-span-5 lg:col-end-10 overflow-hidden">
              <div className="peelo-slider-mask">
                <div
                  ref={slidesRef}
                  onPointerDown={onPointerDown}
                  onMouseEnter={() => { dragRef.current.paused = true; }}
                  onMouseLeave={() => { dragRef.current.paused = false; }}
                  onScroll={() => requestAnimationFrame(() => setActiveSlide(getClosestSlide()))}
                  className="peelo-slides pb-2"
                >
                  {reviews.map((rev, idx) => (
                    <article
                      key={idx}
                      className="shrink-0 w-[86%] sm:w-[76%] lg:w-[82%] scroll-snap-align-start rounded-[18px] bg-[var(--card)] border border-[var(--line)] p-7 flex flex-col justify-between gap-10 min-h-[340px] select-none"
                      style={{ scrollSnapAlign: 'start' }}
                    >
                      <div>
                        <svg viewBox="0 0 31 24" className="w-[30px] h-[23px] fill-[#ff5a00]">
                          <path d="M.1 5.2C.1 3.8.7 2.6 1.8 1.6 2.9.5 4.2 0 5.7 0c.6 0 1.3.1 2 .4l.7.3c.3.1.6.3.9.5l.4.4c2 1.8 2.8 4.4 2.5 8-.3 5.1-3.4 9.7-9.1 13.9-.3.3-.7.4-1.1.4-.6 0-1.2-.2-1.6-.7-.7-.9-.6-1.6.4-2.3C5.5 17.4 8.1 13.7 8.5 9.7c-.9.5-1.8.8-2.8.8-1.5 0-2.8-.5-3.9-1.5C.7 7.9.1 6.6.1 5.2zm18.5 0c0-1.4.6-2.6 1.7-3.6C21.4.5 22.8 0 24.3 0c.6 0 1.3.1 2 .4l.7.3c.3.1.6.3.8.5l.4.4c2 1.8 2.8 4.4 2.5 8-.3 5.1-3.3 9.7-9.1 13.9-.3.3-.7.4-1.1.4-.6 0-1.1-.2-1.4-.7-.8-.9-.7-1.6.2-2.3 4.7-3.4 7.3-7.1 7.7-11.1-.9.5-1.8.8-2.8.8-1.5 0-2.8-.5-3.9-1.5-1.1-1.1-1.7-2.4-1.7-3.8z" />
                        </svg>
                        <h5 className="font-serif font-normal text-[21px] sm:text-[25px] leading-[1.26] text-[var(--text)] mt-4 text-balance">
                          {rev.quote}
                        </h5>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-[46px] h-[46px] rounded-full p-[1px] bg-[var(--line)] shrink-0">
                          <span
                            className="grid place-items-center w-full h-full rounded-full text-[14px] font-bold text-[#140800]"
                            style={{ background: AVATAR_GRADS[idx % AVATAR_GRADS.length] }}
                          >
                            {rev.initials || rev.name.slice(0, 2).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-[var(--text)] truncate">{rev.name}</div>
                          <small className="block text-[14px] text-[var(--muted)] truncate">
                            {rev.company} · {rev.project}
                          </small>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 mt-4 pl-1">
                {reviews.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Show review ${i + 1}`}
                    onClick={() => goToSlide(i)}
                    className={`h-1.5 rounded-full border-0 cursor-pointer transition-all duration-300 ${
                      activeSlide === i
                        ? 'w-5 bg-[#ff5a00] opacity-100'
                        : 'w-1.5 bg-[var(--text)] opacity-30 hover:opacity-60'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FAQ ACCORDION ================= */}
      {faqs.length > 0 && (
        <section id="faq" className="py-20 sm:py-24">
          <div className="peelo-container max-w-4xl">
            <div className="text-center mb-12">
              <h2 className="peelo-h2">{content.faq_heading || 'Common questions'}</h2>
              {content.faq_subheading && (
                <p className="text-[var(--muted)] text-[17px] mt-3">{content.faq_subheading}</p>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-[18px] bg-[var(--card)] border border-[var(--line)] overflow-hidden transition-colors hover:border-[var(--line-hover)]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      className="w-full px-6 py-4.5 py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="font-serif text-[20px] sm:text-[22px] text-[var(--text)]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 text-[#ff8a3d] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <p className="px-6 pb-5 text-[var(--muted)] text-[16px] leading-relaxed">
                            {faq.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================= INLINE CONTACT & PROJECT INQUIRY ================= */}
      <section className="py-20 sm:py-24">
        <div className="peelo-container">
          <div className="rounded-[30px] bg-[var(--card)] border border-[var(--line)] p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 relative overflow-hidden">
            <div className="peelo-about-glow opacity-70" aria-hidden="true" />
            <div className="relative z-[1] lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <span className="peelo-pill w-fit">
                  <span className="peelo-dot" />
                  <span>{content.contact_badge || 'Talk to an architect'}</span>
                </span>
                <h2 className="peelo-h2">
                  {content.contact_heading || 'Tell us what you’re building'}
                </h2>
                <p className="text-[var(--muted)] text-[16px] leading-relaxed">
                  {content.contact_subheading || 'Questions, custom scope, or urgent timeline? Drop us a message and get a reply straight from the engineering team.'}
                </p>
                {settings?.contact_email && (
                  <a href={`mailto:${settings.contact_email}`} className="font-mono text-[14px] text-[#ff8a3d] hover:underline w-fit mt-1">
                    {settings.contact_email}
                  </a>
                )}
              </div>

              {whatsappClean && (
                <a
                  href={`https://wa.me/${whatsappClean}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-btn w-fit"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}
            </div>

            <div className="relative z-[1] lg:col-span-7">
              {contactSent ? (
                <div className="py-12 text-center flex flex-col items-center gap-4">
                  <CheckCircle2 className="w-12 h-12 text-[#ff5a00]" />
                  <h3 className="font-serif text-[28px] text-[var(--text)]">Message received!</h3>
                  <p className="text-[var(--muted)] max-w-md">
                    Thanks for reaching out. Our team will get back to you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSent(false)}
                    className="p-btn mt-2"
                  >
                    <span>Send another message</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleHomeContact} className="flex flex-col gap-4">
                  {contactErr && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-2.5 text-[14px]">
                      {contactErr}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-[13px] font-medium text-[var(--muted)]">Full Name *</span>
                      <input
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        placeholder="Alex Morgan"
                        className="glass-input px-4 py-3"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-[13px] font-medium text-[var(--muted)]">Email *</span>
                      <input
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="alex@company.com"
                        className="glass-input px-4 py-3"
                      />
                    </label>
                  </div>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-[var(--muted)]">Phone / WhatsApp</span>
                    <input
                      type="tel"
                      value={contactForm.phone}
                      onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                      placeholder="+1 (415) 000-0000"
                      className="glass-input px-4 py-3"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-[var(--muted)]">Message *</span>
                    <textarea
                      rows={4}
                      required
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      placeholder="Describe your product idea or goals..."
                      className="glass-input px-4 py-3"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={contactSending}
                    className="p-btn p-btn-primary w-fit px-8 disabled:opacity-60"
                  >
                    {contactSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>{contactSending ? 'Sending...' : 'Send message'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
