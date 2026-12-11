import { Analytics } from "@vercel/analytics/react";
import { SmoothScroll } from "./components/SmoothScroll";
import { cssUrl, PEBBLE_TILE, TEXTURES } from "./components/PebbleTexture";
import LoaderEmblemFill from "./components/LoaderEmblemFill";
import NavbarSlantMenu, { type NavItem, type SocialLink } from "./components/NavbarSlantMenu";
import HeroPortraitSignatureDepth, {
  type LensOutline,
} from "./components/HeroPortraitSignatureDepth";
import GalleryCardField from "./components/GalleryCardField";
import AboutQuotePolaroids from "./components/AboutQuotePolaroids";
import FeaturesPartnerStage from "./components/FeaturesPartnerStage";
import CtaStripAccordionHold from "./components/CtaStripAccordionHold";
import TestimonialPolaroidMarquee from "./components/TestimonialPolaroidMarquee";
import FooterRecordPanel from "./components/FooterRecordPanel";

const TAPFUMA_BASE = "/media/tapfuma";

const INSTAGRAM_PROFILE_URL = "https://www.instagram.com/iamfuma/";
const CORNERSTONE_URL = "https://cornerstonedg.com";
const YOUR_SONG_ORIGINAL_URL = "https://www.youtube.com/watch?v=ZlY95FTTV0E";

const EMBLEM_PATHS = [
  "M4 29L11.5 23L18.5 31L25.5 23L33 29V42H27V32.5L18.5 41.5L10 32.5V42H4V29Z",
  "M15.5 7H21.5V24L18.5 27.5L15.5 24V7Z",
  "M2 2H35L32 8H5L2 2Z",
];

const NAV_ITEMS: NavItem[] = [
  { name: "Home", href: "#hero" },
  { name: "Music", href: "#gallery" },
  { name: "Story", href: "#about" },
  { name: "Giving", href: "#cta" },
  { name: "Ventures", href: "#services" },
  { name: "Journal", href: "#testimonial" },
  { name: "Contact", href: "#footer" },
];

const SOCIALS: SocialLink[] = [
  { label: "Instagram", href: INSTAGRAM_PROFILE_URL, icon: "instagram" },
  { label: "X", href: "#", icon: "x" },
  {
    label: "Watch the Nego True collaboration on YouTube",
    href: YOUR_SONG_ORIGINAL_URL,
    icon: "youtube",
  },
  { label: "TikTok", href: "#", icon: "tiktok" },
];

const LEGAL_LINKS = [
  { text: "Privacy", href: "#" },
  { text: "Terms", href: "#" },
];

const HERO_LENS_OUTLINE: LensOutline = {
  size: [1880, 1352],
  lenses: [
    [
      [739.0, 434.0],
      [741.0, 422.0],
      [748.5, 414.5],
      [764.0, 411.5],
      [795.0, 410.0],
      [830.0, 410.5],
      [864.0, 413.0],
      [887.0, 416.5],
      [902.0, 422.5],
      [910.0, 432.5],
      [912.5, 446.0],
      [910.0, 464.0],
      [904.0, 483.0],
      [896.0, 500.0],
      [886.0, 512.5],
      [873.0, 519.5],
      [852.0, 522.0],
      [822.0, 522.5],
      [792.0, 522.0],
      [769.0, 519.5],
      [756.5, 512.5],
      [748.0, 498.5],
      [742.5, 480.0],
      [739.5, 458.0],
    ],
    [
      [975.5, 445.0],
      [978.0, 431.5],
      [986.0, 421.5],
      [1001.0, 415.5],
      [1024.0, 412.0],
      [1060.0, 409.5],
      [1095.0, 409.0],
      [1124.0, 411.0],
      [1140.0, 414.5],
      [1147.0, 422.0],
      [1149.0, 434.0],
      [1148.0, 457.0],
      [1144.5, 479.0],
      [1138.5, 498.0],
      [1130.0, 511.5],
      [1117.5, 518.5],
      [1095.0, 521.5],
      [1066.0, 522.0],
      [1036.0, 521.5],
      [1014.0, 519.0],
      [1001.0, 512.0],
      [991.5, 498.5],
      [984.0, 482.0],
      [978.0, 463.0],
    ],
  ],
};

export default function App() {
  return (
    <main
      data-button="default"
      data-card="filled"
      data-pattern="none"
      className="relative isolate overflow-x-clip bg-background text-foreground"
      style={{
        backgroundImage: cssUrl(TEXTURES.pebble),
        backgroundSize: `${PEBBLE_TILE} ${PEBBLE_TILE}`,
        backgroundBlendMode: "multiply",
      }}
    >
      <SmoothScroll />
      <div id="hero" aria-hidden="true" className="pointer-events-none absolute left-0 top-0" />
      <div className="kit-pattern" aria-hidden="true" />

      <LoaderEmblemFill
        fillDuration={1.2}
        exit="hero"
        emblem={[
          { d: EMBLEM_PATHS[0], top: 23, bottom: 42, start: 0.06 },
          { d: EMBLEM_PATHS[1], top: 7, bottom: 27.5, start: 0.36 },
          { d: EMBLEM_PATHS[2], top: 2, bottom: 8, start: 0.64 },
        ]}
      />

      <div data-section="navbar" className="contents">
        <NavbarSlantMenu
          brand="Tapfuma"
          homeAriaLabel="Tapfuma Mawoyo, home"
          emblem={EMBLEM_PATHS}
          navItems={NAV_ITEMS}
          socials={SOCIALS}
          copyright="© Tapfuma Mawoyo"
          note="Music & Live Worship"
          legalLinks={LEGAL_LINKS}
          credit="Built by Cornerstone Digital"
          creditHref={CORNERSTONE_URL}
          sound={false}
          menuButtonClassName="cursor-pointer"
        />
      </div>

      <div data-section="hero" className="contents">
        <HeroPortraitSignatureDepth
          title="Tapfuma"
          heading="Tapfuma Mawoyo"
          backgroundText="TAPFUMA"
          description="Tapfuma Mawoyo grew up in London with gospel in his ears. Now he’s making a record about what happens to faith when life gets loud."
          cardText="Before making songs of his own, Tapfuma featured as IAMFUMA on Nego True’s ‘Your Song (I Know)’. Hear where it started."
          imageSrc={`${TAPFUMA_BASE}/hero-portrait-mobile-1600.webp`}
          imageAlt="Portrait of Tapfuma Mawoyo."
          diffuseSrc={`${TAPFUMA_BASE}/hero-diffuse-1600.webp`}
          depthSrc={`${TAPFUMA_BASE}/hero-depth-1600.webp`}
          alphaSrc={`${TAPFUMA_BASE}/hero-alpha-1600.webp`}
          lensMaskSrc={`${TAPFUMA_BASE}/hero-lens-1600.webp`}
          lensOutline={HERO_LENS_OUTLINE}
          lensTintSrc={`${TAPFUMA_BASE}/hero-tint-1600.webp`}
          lensLogoSrc=""
          reflectionSrc={`${TAPFUMA_BASE}/tm-15-3x4-1600.webp`}
          reflectionVideoSrc={`${TAPFUMA_BASE}/hero-video.mp4`}
          wordmarkSrcs={[]}
          signatureText="Tapfuma"
          cardImageSrc={`${TAPFUMA_BASE}/tm-08-3x4-1600.webp`}
          cardImageAlt="Portrait of Tapfuma Mawoyo."
        />
      </div>

      <div
        data-section="gallery"
        data-scene
        className="contents [--fog:var(--background)]"
      >
        <GalleryCardField
          gold
          mobileFlow
          scopeWipe
          syncYears
          title="BECOMING FUMA"
          heroCardAriaLabel="Play Your Song with Nego True"
          heroCardTargetIndex={2}
          items={[
            {
              marker: "2010",
              title: "The School Hall",
              stat: "2010 · His first song in front of a crowd",
              playLabel: "Read about Tapfuma’s first performance",
              href: "#about",
              imageSrc: `${TAPFUMA_BASE}/tm-08-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo holding a microphone on a lit stage",
            },
            {
              marker: "2014",
              title: "The First Band",
              stat: "2014 · Rehearsals turned into gigs",
              playLabel: "Explore Tapfuma’s band years",
              href: "#the-band",
              imageSrc: `${TAPFUMA_BASE}/tm-20-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo rehearsing at microphones in the studio",
            },
            {
              marker: "2018",
              title: "On Record",
              stat: "2018 · ‘Your Song’ with Nego True",
              playLabel: "Play Your Song with Nego True",
              imageSrc: `${TAPFUMA_BASE}/tm-16-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo at a studio recording microphone",
              youtubeId: "ZlY95FTTV0E",
              externalUrl: YOUR_SONG_ORIGINAL_URL,
              externalLabel: "Listen on YouTube",
            },
            {
              marker: "2021",
              title: "Leading Worship",
              stat: "2021 · From backing vocals to leading",
              playLabel: "Explore Tapfuma’s worship work",
              href: "#cta",
              imageSrc: `${TAPFUMA_BASE}/tm-18-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo leading worship on stage with singers behind him",
            },
            {
              marker: "Now",
              title: "His Own Record",
              stat: "Now · Recording his debut album",
              playLabel: "Explore Tapfuma’s debut album in progress",
              href: "#studio",
              imageSrc: `${TAPFUMA_BASE}/tm-04-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo inside the recording studio control room",
            },
          ]}
        />
      </div>

      <div data-section="about" data-scene className="[--fog:var(--background)]">
        <AboutQuotePolaroids
          overlap={221}
          pageTexture
          title="SOME SONGS STAY WITH YOU LONG AFTER SUNDAY."
          description="Tapfuma grew up in London with Zimbabwean family roots. Leading worship showed him how a song could give someone the words to pray. That’s the kind of music he wants to make."
          items={[
            {
              imageSrc: `${TAPFUMA_BASE}/tm-17-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo leading worship inside the church with the congregation",
            },
            {
              imageSrc: `${TAPFUMA_BASE}/tm-02-3x4-800.webp`,
              imageAlt: "Informal portrait of Tapfuma Mawoyo in London",
            },
            {
              imageSrc: `${TAPFUMA_BASE}/tm-14-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo singing during a live worship session",
            },
          ]}
        />
      </div>

      <div id="services" data-section="services" data-scene>
        <FeaturesPartnerStage
          handoff={60}
          dotProgress
          pageTexture
          title="Ventures"
          items={[
            {
              id: "the-band",
              title: "The Band",
              description:
                "They rehearsed after work and took whatever gigs they could get. Some nights the room listened. Some nights he had to make it listen.",
              images: [
                {
                  src: `${TAPFUMA_BASE}/tm-ventures-cutout-1600.webp`,
                  alt: "Portrait of Tapfuma Mawoyo",
                },
              ],
              kind: "cutout",
              bleed: true,
            },
            {
              title: "IAMFUMA",
              description: (
                <p>
                  As IAMFUMA, Tapfuma featured on Nego True’s{" "}
                  <a
                    href={YOUR_SONG_ORIGINAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-foreground/40 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
                  >
                    ‘Your Song (I Know)’
                  </a>{" "}
                  in 2018. The track returned on Nego’s 2021 album.
                </p>
              ),
              images: [
                {
                  src: `${TAPFUMA_BASE}/tm-01-4x5-1600.webp`,
                  alt: "Portrait of Tapfuma Mawoyo",
                },
                {
                  src: `${TAPFUMA_BASE}/tm-12-4x5-1600.webp`,
                  alt: "Portrait of Tapfuma Mawoyo",
                },
              ],
              kind: "pair",
            },
            {
              title: "The First Songs",
              description:
                "He’d hum a melody into his phone on the way home and try to find the words the next morning. A few of those ideas stuck.",
              images: [
                {
                  src: `${TAPFUMA_BASE}/tm-06-4x5-1600.webp`,
                  alt: "Portrait of Tapfuma Mawoyo walking home at night",
                },
                {
                  src: `${TAPFUMA_BASE}/tm-13-4x5-1600.webp`,
                  alt: "Tapfuma Mawoyo in rehearsal",
                },
              ],
              kind: "pair",
            },
            {
              id: "giving",
              title: "The Ark",
              description:
                "Tapfuma leads worship with the team at the Ark in Grays, Essex, helping the congregation join in song.",
              images: [
                {
                  src: `${TAPFUMA_BASE}/tm-11-4x5-1600.webp`,
                  alt: "Tapfuma Mawoyo leading worship with the congregation singing along",
                },
                {
                  src: `${TAPFUMA_BASE}/tm-10-4x5-1600.webp`,
                  alt: "Tapfuma Mawoyo smiling with the church community",
                },
              ],
              kind: "pair",
            },
            {
              id: "studio",
              title: "In the Studio",
              description:
                "Tapfuma leads worship in Grays and is recording his debut album. The songs that started on his phone are getting their first full takes.",
              images: [
                {
                  src: `${TAPFUMA_BASE}/tm-04-4x5-1600.webp`,
                  alt: "Tapfuma Mawoyo in the recording studio",
                },
                {
                  src: `${TAPFUMA_BASE}/tm-16-4x5-1600.webp`,
                  alt: "Tapfuma Mawoyo in rehearsal",
                },
              ],
              kind: "pair",
            },
            {
              id: "bookings",
              title: "Book Tapfuma",
              description: (
                <>
                  <p>
                    Available for live singing at weddings and private functions, guest worship, and
                    choir training in vocals, harmony and singing together.
                  </p>
                  <p className="text-foreground/90">
                    Tell Tapfuma what you’d like to book, the date and the location.
                  </p>
                  <div className="pt-1">
                    <a
                      href={INSTAGRAM_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 font-mono text-[0.75rem] font-bold uppercase tracking-[0.12em] text-accent underline decoration-accent/50 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
                    >
                      <span>Message Tapfuma</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </>
              ),
              images: [
                {
                  src: `${TAPFUMA_BASE}/tm-05-4x5-1600.webp`,
                  alt: "Tapfuma Mawoyo performing live on stage in a cream suit",
                },
                {
                  src: `${TAPFUMA_BASE}/tm-19-4x5-1600.webp`,
                  alt: "Portrait of Tapfuma Mawoyo",
                },
              ],
              kind: "pair",
            },
          ]}
          logos={[]}
          button={{ text: "View all", href: "#ventures" }}
        />
      </div>

      <div id="cta" data-section="cta">
        <CtaStripAccordionHold
          underlay={60}
          title="Making room for other voices"
          name="Sing Together"
          description="At the Ark in Grays, Tapfuma leads worship and invites the whole room to sing."
          items={[
            {
              imageSrc: `${TAPFUMA_BASE}/tm-17-3x4-1600.webp`,
              imageAlt: "Worship gathering at Ark of the Covenant in Grays",
            },
            {
              imageSrc: `${TAPFUMA_BASE}/tm-15-3x4-1600.webp`,
              imageAlt: "Tapfuma Mawoyo leading praise and worship",
            },
            {
              imageSrc: `${TAPFUMA_BASE}/tm-18-3x4-1600.webp`,
              imageAlt: "Worship team singing at the Ark",
            },
            {
              imageSrc: `${TAPFUMA_BASE}/tm-20-3x4-1600.webp`,
              imageAlt: "Tapfuma Mawoyo rehearsing with the worship team",
            },
            {
              imageSrc: `${TAPFUMA_BASE}/tm-07-3x4-1600.webp`,
              imageAlt: "Tapfuma Mawoyo at the microphone",
            },
          ]}
          primaryButton={{ text: "Learn more", href: "#giving" }}
        />
      </div>

      <div id="testimonial" data-section="testimonial">
        <TestimonialPolaroidMarquee
          joinFooter
          title="A life in music, a heart for worship"
          items={[
            {
              title: "Leading worship live",
              imageSrc: `${TAPFUMA_BASE}/tm-11-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo leading worship live at a microphone",
            },
            {
              title: "Back in rehearsal",
              imageSrc: `${TAPFUMA_BASE}/tm-13-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo rehearsing at a microphone and keyboard",
            },
            {
              title: "Between Takes",
              imageSrc: `${TAPFUMA_BASE}/tm-20-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo during a rehearsal session",
            },
            {
              title: "Worship at the Ark",
              imageSrc: `${TAPFUMA_BASE}/tm-14-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo leading worship at the Ark",
            },
            {
              title: "Inside the church",
              imageSrc: `${TAPFUMA_BASE}/tm-17-3x4-800.webp`,
              imageAlt: "Congregation gathered inside the church during worship",
            },
            {
              title: "Off stage",
              imageSrc: `${TAPFUMA_BASE}/tm-02-3x4-800.webp`,
              imageAlt: "Informal portrait of Tapfuma Mawoyo away from the stage",
            },
            {
              title: "Under the stage lights",
              imageSrc: `${TAPFUMA_BASE}/tm-05-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo singing under warm stage lights",
            },
            {
              title: "Live worship",
              imageSrc: `${TAPFUMA_BASE}/tm-15-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo leading a live worship gathering",
            },
            {
              title: "Mic in hand",
              imageSrc: `${TAPFUMA_BASE}/tm-07-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo holding a microphone on stage",
            },
            {
              title: "Soundcheck",
              imageSrc: `${TAPFUMA_BASE}/tm-08-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo on stage holding a microphone during soundcheck",
            },
            {
              title: "After worship",
              imageSrc: `${TAPFUMA_BASE}/tm-10-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo smiling with people after a worship session",
            },
            {
              title: "Studio portrait",
              imageSrc: `${TAPFUMA_BASE}/tm-12-3x4-800.webp`,
              imageAlt: "Studio portrait of Tapfuma Mawoyo",
            },
            {
              title: "Between songs",
              imageSrc: `${TAPFUMA_BASE}/tm-09-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo smiling candidly with a microphone between songs",
            },
            {
              title: "With the worship team",
              imageSrc: `${TAPFUMA_BASE}/tm-18-3x4-800.webp`,
              imageAlt: "Tapfuma Mawoyo leading worship alongside the worship team",
            },
            {
              title: "In worship",
              imageSrc: `${TAPFUMA_BASE}/tm-16-3x4-800.webp`,
              imageAlt: "Close-up of Tapfuma Mawoyo at the microphone",
            },
            {
              title: "Here in Grays",
              imageSrc: `${TAPFUMA_BASE}/tm-03-3x4-800.webp`,
              imageAlt: "Outdoor portrait of Tapfuma Mawoyo in Grays, Essex",
            },
          ]}
        />
      </div>

      <div id="footer" data-section="footer">
        <FooterRecordPanel
          title="Let’s talk about music and worship"
          primaryButton={{ text: "BOOK", href: "#bookings" }}
          imageSrc={`${TAPFUMA_BASE}/tm-15-3x4-1600.webp`}
          imageAlt="Tapfuma Mawoyo leading worship at the Ark"
          panelImageSrc={`${TAPFUMA_BASE}/tm-cutout-800.webp`}
          panelImageAlt="Portrait of Tapfuma Mawoyo"
          navItems={NAV_ITEMS}
          socials={SOCIALS}
          emblem={EMBLEM_PATHS}
          logos={[]}
          lightUntilInView
          glassPanel
          note="Music & Live Worship"
          copyright="© 2026 Tapfuma Mawoyo"
          legalLinks={LEGAL_LINKS}
          credit="Built by Cornerstone Digital"
          creditHref={CORNERSTONE_URL}
        />
      </div>
      <Analytics />
    </main>
  );
}
