/* Vinarija Mišić — GSAP efekti na skrol (početna strana)
   - hero: pozadina parallax, tekst se diže i bledi
   - „Pimnice na filmu": sekcija se kači, traka klizi vodoravno (samo desktop),
     kadrovi se „razvijaju" iz sepije u boju dok prolaze kroz sredinu
   - parallax fotografija u „Nasleđe" i CTA
   Sve je isključeno za prefers-reduced-motion i ?shot. */
(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;
  if (/[?&]shot/.test(location.search)) return;
  gsap.registerPlugin(ScrollTrigger);

  const q = s => document.querySelector(s);
  const mm = gsap.matchMedia();

  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 1025px)'
  }, ctx => {
    const { motion, desktop } = ctx.conditions;
    if (!motion) return;

    /* ---------- HERO ---------- */
    const hero = q('.hero');
    if (hero) {
      gsap.to('.hero-media', {
        yPercent: 22, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
      gsap.to('.hero-copy > *', {
        y: -90, autoAlpha: 0, ease: 'none', stagger: 0.06,
        scrollTrigger: { trigger: hero, start: 'top top', end: '70% top', scrub: 0.6 }
      });
      gsap.to(['.hero-seal', '.hero-side', '.scroll-cue'], {
        autoAlpha: 0, ease: 'none',
        scrollTrigger: { trigger: hero, start: '10% top', end: '45% top', scrub: true }
      });
    }

    /* ---------- PARALLAX FOTOGRAFIJA ---------- */
    document.querySelectorAll('.trip .shot img, .cta-l .shot img').forEach(img => {
      gsap.fromTo(img, { yPercent: -7, scale: 1.16 }, {
        yPercent: 7, scale: 1.16, ease: 'none',
        scrollTrigger: { trigger: img.closest('.shot'), start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    /* ---------- FILM: zakačena sekcija + vodoravna traka ---------- */
    const film = q('.film'), strip = q('.film .strip');
    if (desktop && film && strip) {
      film.classList.add('gs-film');
      strip.scrollLeft = 0;
      const travel = () => Math.max(0, strip.scrollWidth - strip.clientWidth);
      const reel = gsap.to(strip, {
        x: () => -travel(), ease: 'none',
        scrollTrigger: {
          trigger: film, pin: true, start: 'bottom bottom',
          end: () => '+=' + Math.round(travel() * 1.6),
          scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1
        }
      });
      strip.querySelectorAll('.frame').forEach(fr => {
        const shot = fr.querySelector('.shot');
        gsap.fromTo(shot,
          { filter: 'sepia(.6) saturate(.75) contrast(1.05) brightness(.8)' },
          { filter: 'sepia(0) saturate(1) contrast(1) brightness(1)', ease: 'none',
            scrollTrigger: { trigger: fr, containerAnimation: reel, start: 'left 85%', end: 'center 55%', scrub: true } });
      });
      return () => { film.classList.remove('gs-film'); };
    }
  });

  /* slike i fontovi menjaju visine → preračunaj pozicije */
  addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
