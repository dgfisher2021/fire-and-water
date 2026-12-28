import catalog from './suno-catalog.json'

/**
 * Releasing the Suno songs on Spotify and YouTube: what the research found
 * on 2026-12-28. Figures change often (Suno rewrote its terms twice in a
 * year); re-check the sources and bump `asOf` before acting on them.
 */

/** How well a fact was checked: by three verifiers, on one page, or not at all. */
export type Confidence = 'verified' | 'single' | 'unconfirmed'

export const SOURCES = {
  sunoDownloads: {
    title: 'Suno: download limits FAQ',
    url: 'https://help.suno.com/en/articles/13614785',
  },
  sunoTerms: {
    title: 'Suno: terms update, 10 Aug 2026',
    url: 'https://suno.com/blog/suno-updates-tos',
  },
  sunoDistribute: {
    title: 'Suno: can I distribute my songs to Spotify',
    url: 'https://help.suno.com/en/articles/2410177',
  },
  sunoOwnership: {
    title: 'Suno: who owns the songs',
    url: 'https://help.suno.com/en/articles/2746945',
  },
  sunoPricing: {
    title: 'Suno: pricing',
    url: 'https://suno.com/pricing',
  },
  sunoBelieve: {
    title: 'Suno: Believe and TuneCore partnership, 8 Sep 2026',
    url: 'https://suno.com/blog/believe-partnership',
  },
  spotifyAi: {
    title: 'Spotify: AI protections, 25 Sep 2025',
    url: 'https://newsroom.spotify.com/2025-09-25/spotify-strengthens-ai-protections/',
  },
  spotifyThreshold: {
    title: 'Spotify: track monetisation eligibility',
    url: 'https://support.spotify.com/cw-en/artists/article/track-monetization-eligibility/',
  },
  spotifyPitch: {
    title: 'Spotify: pitching to playlist editors',
    url: 'https://support.spotify.com/us/artists/article/pitching-music-to-playlist-editors/',
  },
  distrokidPricing: {
    title: 'DistroKid: pricing',
    url: 'https://distrokid.com/pricing/',
  },
  distrokidAi: {
    title: 'DistroKid: AI-generated music',
    url: 'https://support.distrokid.com/hc/en-us/articles/41182362733715',
  },
  distrokidRenew: {
    title: 'DistroKid: if you do not renew',
    url: 'https://support.distrokid.com/hc/en-us/articles/360013649233',
  },
  tunecoreSuno: {
    title: 'TuneCore: Suno v6 eligibility',
    url: 'https://support.tunecore.com/hc/en-us/articles/56265123374100',
  },
  tunecorePricing: {
    title: 'TuneCore: pricing',
    url: 'https://www.tunecore.com/pricing',
  },
  cdbabyAi: {
    title: 'CD Baby: AI-generated content',
    url: 'https://support.cdbaby.com/hc/en-us/articles/23638450756237',
  },
  amuseAi: {
    title: 'Amuse: AI-generated music',
    url: 'https://support.amuse.io/en/articles/943072-ai-generated-music',
  },
  dittoPricing: {
    title: 'Ditto: pricing',
    url: 'https://dittomusic.com/en/pricing',
  },
  routenoteAi: {
    title: 'RouteNote: can I upload AI releases',
    url: 'https://support.routenote.com/kb-article/can-i-upload-ai-releases/',
  },
  youtubeAnnounce: {
    title: 'YouTube: AI music and artist protections, 4 Dec 2026',
    url: 'https://blog.youtube/news-and-events/youtube-ai-music-artist-protections/',
  },
  youtubeGenAi: {
    title: 'YouTube: Gen AI definitions for music partners',
    url: 'https://support.google.com/youtube/answer/17124251',
  },
  youtubeDisclose: {
    title: 'YouTube: disclosing altered or synthetic content',
    url: 'https://support.google.com/youtube/answer/14328491',
  },
  youtubeInauthentic: {
    title: 'YouTube: channel monetisation policies',
    url: 'https://support.google.com/youtube/answer/1311392',
  },
  youtubePartner: {
    title: 'YouTube: Partner Programme eligibility',
    url: 'https://support.google.com/youtube/answer/72851',
  },
  youtubeArtTracks: {
    title: 'YouTube: Art Tracks',
    url: 'https://support.google.com/youtube/answer/6007071',
  },
  youtubeContentId: {
    title: 'YouTube: Content ID eligibility',
    url: 'https://support.google.com/youtube/answer/2605065',
  },
  copyrightAi: {
    title: 'US Copyright Office: AI registration guidance',
    url: 'https://www.copyright.gov/ai/ai_policy_guidance.pdf',
  },
  copyrightReport: {
    title: 'US Copyright Office: Copyright and AI report',
    url: 'https://copyright.gov/ai/',
  },
  copyrightFees: {
    title: 'US Copyright Office: fees',
    url: 'https://www.copyright.gov/about/fees.html',
  },
  ascapAi: {
    title: 'ASCAP: artificial intelligence',
    url: 'https://www.ascap.com/music-creators/artificial-intelligence',
  },
  mlc: {
    title: 'The MLC: for songwriters',
    url: 'https://www.themlc.com/resources-songwriters',
  },
  songtrust: {
    title: 'Songtrust: pricing',
    url: 'https://www.songtrust.com/pricing',
  },
  impersonation: {
    title: 'Digital Music News: viral AI track pulled, 19 Nov 2025',
    url: 'https://www.digitalmusicnews.com/2025/11/19/viral-ai-track-yanked-from-spotify/',
  },
  mbwYoutube: {
    title: 'Music Business Worldwide: Suno backs YouTube’s move, 7 Dec 2026',
    url: 'https://www.musicbusinessworldwide.com/plot-twist-suno-backs-youtube-move-to-demonetize-100-ai-music/',
  },
} as const satisfies Record<string, { title: string; url: string }>

export type SourceId = keyof typeof SOURCES

/** Source ids in citation order; a source's number is its place here plus one. */
export const SOURCE_IDS = Object.keys(SOURCES) as SourceId[]

/** The sources as citation rows. */
export const CITATIONS = SOURCE_IDS.map((id) => ({ id, ...SOURCES[id] }))

export type Fact = {
  title: string
  body: string
  confidence: Confidence
  sources: readonly SourceId[]
}

export type SunoPlan = {
  id: 'pro' | 'premier' | 'platinum'
  name: string
  monthly: number
  yearly: number
  downloads: number
}

export type Distributor = {
  name: string
  /** yes: takes Suno songs; some: only some of them; no: none. */
  accepts: 'yes' | 'some' | 'no'
  status: string
  price: string
  note: string
  confidence: Confidence
  sources: readonly SourceId[]
}

const songs = catalog.songs
/** Suno's licensed model, the only one TuneCore and Believe distribute. */
const isV6 = (version: string | null) => version?.startsWith('v6') ?? false

/** The logged Suno library, counted for the download cap and the v6 rule. */
export const CATALOGUE = {
  songs: songs.length,
  v6: songs.filter((s) => isV6(s.version)).length,
  earlier: songs.filter((s) => !isV6(s.version)).length,
}

/** Whole months of download allowance the library needs at a plan's cap. */
export const monthsToDownload = (cap: number) =>
  Math.ceil(CATALOGUE.songs / cap)

export const GUIDE = {
  asOf: '2026-12-28',

  verdict:
    'Yes. A paid Suno plan lets you release on Spotify and YouTube through a distributor, for about $45 a year on top of Suno.',

  /** The distributor plan the guide recommends, and its yearly price. */
  pick: { name: 'DistroKid Musician Plus', yearly: 44.99 },
  streamThreshold: 1000,

  plans: [
    { id: 'pro', name: 'Pro', monthly: 10, yearly: 96, downloads: 20 },
    { id: 'premier', name: 'Premier', monthly: 30, yearly: 288, downloads: 60 },
    {
      id: 'platinum',
      name: 'Platinum',
      monthly: 120,
      yearly: 1200,
      downloads: 120,
    },
  ] satisfies readonly SunoPlan[],

  open: [
    {
      title: 'Which Suno plan are you on?',
      body: 'Suno has no plan called Premium. Pro allows 20 downloads a month and Premier 60, so the plan sets how fast you can release.',
    },
    {
      title: 'Songs downloaded before 3 September',
      body: 'The new terms tie commercial rights to a download made while paying. They do not clearly say whether earlier downloads count, so a fresh download is the safe reading.',
    },
    {
      title: 'Songs made before you subscribed',
      body: 'Anything made on the free plan stays non-commercial, even after subscribing. Compare each song’s date with the day your subscription began.',
    },
    {
      title: 'Covers and reworked songs',
      body: 'A song built on someone else’s lyrics or melody needs a cover licence or stays out. Suno remixes are non-commercial on every plan.',
    },
    {
      title: 'Who wrote the words',
      body: 'The copyright and ASCAP position here assumes you wrote the lyrics yourself. Lyrics drafted by an AI weaken both.',
    },
  ],

  costs: [
    {
      label: 'Suno Premier',
      value: '$288',
      unit: 'a year',
      note: 'already paying; Pro is $96',
    },
    {
      label: 'DistroKid Musician Plus',
      value: '$44.99',
      unit: 'a year',
      note: 'unlimited uploads, release dates',
    },
    {
      label: 'Keep a release up for good',
      value: '$29',
      unit: 'a single',
      note: 'optional, one time; $49 an album',
    },
    {
      label: 'Register lyrics, US Copyright Office',
      value: '$65',
      unit: 'a work',
      note: 'optional; $85 from 5 Jan 2027',
    },
    {
      label: 'The MLC',
      value: 'Free',
      unit: '',
      note: 'streaming mechanical royalties',
    },
  ],

  sunoRules: [
    {
      title: 'Rights follow the download',
      body: 'A song you download while paying is yours to use commercially, and that survives cancelling. A song never downloaded through Suno may not be sold or monetised.',
      confidence: 'verified',
      sources: ['sunoDownloads', 'sunoTerms'],
    },
    {
      title: 'A monthly download cap',
      body: 'Since 3 September 2026: 20 a month on Pro, 60 on Premier, with no rollover, and it covers songs made before that date. A song with its stems, or in several formats, counts once; downloading it again is free.',
      confidence: 'verified',
      sources: ['sunoDownloads', 'sunoTerms'],
    },
    {
      title: 'Extra downloads have no published price',
      body: 'Suno says more can be bought once you reach the limit. One secondary report puts them at $2.99 each.',
      confidence: 'unconfirmed',
      sources: ['sunoDownloads'],
    },
    {
      title: 'Free-plan songs stay non-commercial',
      body: 'Suno owns them, and subscribing later does not license them after the fact.',
      confidence: 'verified',
      sources: ['sunoDistribute', 'sunoOwnership'],
    },
    {
      title: 'You must hold all of it',
      body: 'Suno requires you to be the exclusive rights holder of 100% of the material: no one else’s lyrics. Remixes are non-commercial on every plan.',
      confidence: 'verified',
      sources: ['sunoDistribute', 'sunoTerms'],
    },
    {
      title: 'No credit to Suno, no built-in release',
      body: 'You need not credit Suno, and it has no release button of its own: you bring a distributor.',
      confidence: 'single',
      sources: ['sunoDistribute'],
    },
  ],

  steps: [
    {
      title: 'Download from Suno as WAV',
      body: 'While subscribed, so the song carries commercial rights. Each one uses a download from the monthly cap.',
    },
    {
      title: 'Upload to the distributor',
      body: 'Square cover art, 3000 by 3000 recommended. Answer the AI questions as they are. ISRC and UPC codes come free.',
    },
    {
      title: 'Set the date four weeks out',
      body: 'Spotify takes two to five days; four weeks lands every store on the same day and leaves room to pitch.',
    },
    {
      title: 'Claim Spotify for Artists',
      body: 'Request access once the release is delivered. You cannot make the artist profile yourself.',
    },
    {
      title: 'Pitch one song',
      body: 'At least seven days before release it also reaches your followers’ Release Radar.',
    },
  ],

  stepSources: ['spotifyPitch', 'distrokidPricing'],

  distributors: [
    {
      name: 'DistroKid',
      accepts: 'yes',
      status: 'Accepts',
      price: '$24.99 to $89.99 a year',
      note: 'Asks at upload which parts are AI. You keep 100%. Musician Plus ($44.99) adds release dates. Music comes down if you stop paying.',
      confidence: 'single',
      sources: ['distrokidPricing', 'distrokidAi', 'distrokidRenew'],
    },
    {
      name: 'Amuse',
      accepts: 'yes',
      status: 'Accepts',
      price: '$23.99 to $59.99 a year',
      note: 'Fully AI music allowed with its “Generated by AI” switch, at most ten AI releases a week. No Content ID.',
      confidence: 'single',
      sources: ['amuseAi'],
    },
    {
      name: 'Ditto',
      accepts: 'yes',
      status: 'Accepts',
      price: 'from $19 a year',
      note: 'You declare each track as not, partly or entirely AI. You keep 100% of streaming income.',
      confidence: 'single',
      sources: ['dittoPricing'],
    },
    {
      name: 'RouteNote',
      accepts: 'yes',
      status: 'Accepts',
      price: 'price not confirmed',
      note: 'Needs a paid Suno plan. AI music is not sent to Content ID, Amazon or the Korean stores.',
      confidence: 'single',
      sources: ['routenoteAi'],
    },
    {
      name: 'TuneCore',
      accepts: 'some',
      status: 'v6 only',
      price: 'from $22.99 a year',
      note: 'Takes songs made on Suno v6, the licensed model. Earlier models are blocked.',
      confidence: 'single',
      sources: ['tunecoreSuno', 'tunecorePricing', 'sunoBelieve'],
    },
    {
      name: 'CD Baby',
      accepts: 'no',
      status: 'No AI',
      price: '$9.99 a single',
      note: 'Refuses any AI-generated content, even commercially licensed or partly AI.',
      confidence: 'single',
      sources: ['cdbabyAi'],
    },
  ] satisfies readonly Distributor[],

  spotifyRules: [
    {
      title: 'AI music is allowed',
      body: 'Spotify says all music is paid on the same basis whatever tools made it. It targets spam and impersonation, not AI.',
      confidence: 'verified',
      sources: ['spotifyAi'],
    },
    {
      title: 'Nothing until 1,000 streams',
      body: 'A track earns only after 1,000 streams in the past twelve months, plus a minimum of unique listeners Spotify does not publish.',
      confidence: 'verified',
      sources: ['spotifyThreshold'],
    },
    {
      title: 'Do not flood it',
      body: 'A spam filter stops recommending mass uploads, duplicates and very short tracks. Release albums or a steady drip, not the whole library at once.',
      confidence: 'verified',
      sources: ['spotifyAi'],
    },
    {
      title: 'No voices of real artists',
      body: 'Vocal impersonation is allowed only when the artist has authorised it. A charting Suno track was pulled, unpaid, for this.',
      confidence: 'verified',
      sources: ['spotifyAi', 'impersonation'],
    },
    {
      title: 'AI use can show in the credits',
      body: 'Distributors pass your disclosure to Spotify, which shows it in Song Credits. Spotify says disclosing is not meant to down-rank a track.',
      confidence: 'verified',
      sources: ['spotifyAi'],
    },
  ],

  youtubeRoutes: [
    {
      title: 'Your own channel',
      body: 'Upload the videos yourself and switch “AI use” to Yes under Attributes in Studio. Disclosure is required for AI music and does not by itself cut reach or earnings.',
      confidence: 'single',
      sources: ['youtubeDisclose'],
    },
    {
      title: 'Through the distributor',
      body: 'The same release that goes to Spotify lands on YouTube Music as Art Tracks, generated automatically. Nothing more to upload.',
      confidence: 'single',
      sources: ['youtubeArtTracks'],
    },
  ],

  youtubeChange: {
    title: 'New on 4 December 2026',
    body: 'YouTube is cutting “fully AI” tracks out of Premium subscription payouts; ad revenue continues. Its own example of fully AI is a track made from a text prompt. Your own lyrics over AI vocals and music is not addressed, so expect the fully AI label.',
    sources: ['youtubeAnnounce', 'youtubeGenAi', 'mbwYoutube'],
  },

  partnerTiers: [
    {
      label: 'Ad revenue',
      value: '1,000 subscribers',
      note: 'plus 4,000 watch hours in a year, or 10 million Shorts views in 90 days',
    },
    {
      label: 'Memberships and Super Thanks',
      value: '500 subscribers',
      note: 'plus 3 uploads in 90 days and 3,000 watch hours, or 3 million Shorts views',
    },
  ],

  youtubeRules: [
    {
      title: 'Mass-produced video is not paid',
      body: 'Image slideshows, scrolling text and templated AI content that looks mass-produced are refused monetisation. A film made for the song is the safer format.',
      confidence: 'single',
      sources: ['youtubeInauthentic'],
    },
    {
      title: 'Leave Content ID off',
      body: 'It needs exclusive rights to the recording, which AI audio may not give you, and RouteNote and Amuse already keep AI music out. On DistroKid it is part of the Social Media Pack extra.',
      confidence: 'single',
      sources: ['youtubeContentId', 'routenoteAi', 'amuseAi'],
    },
    {
      title: 'Hiding it costs more than saying it',
      body: 'Repeatedly leaving AI music undisclosed can bring a label applied for you, removal, or suspension from the Partner Programme.',
      confidence: 'single',
      sources: ['youtubeDisclose'],
    },
  ],

  copyright: [
    {
      title: 'Suno’s “you own it” is a contract',
      body: 'It passes on whatever rights Suno holds. Suno gives no warranty that any copyright exists in the song.',
      confidence: 'verified',
      sources: ['sunoOwnership', 'sunoTerms'],
    },
    {
      title: 'Prompts do not make you the author',
      body: 'The US Copyright Office protects AI output only where a human determined the expressive elements. The generated music and vocals are likely unprotected, so others could copy them.',
      confidence: 'verified',
      sources: ['copyrightReport'],
    },
    {
      title: 'Your lyrics are yours',
      body: 'Words you wrote yourself are protected and can be registered. That is the strongest position a Suno song has.',
      confidence: 'verified',
      sources: ['sunoOwnership', 'copyrightReport'],
    },
    {
      title: 'How to register',
      body: 'Use the Standard Application, claim the lyrics under “Author Created”, and exclude the AI-generated music under “Limitation of the Claim”. The cheaper Single Application is not allowed.',
      confidence: 'single',
      sources: ['copyrightAi'],
    },
  ],

  fees: [
    { label: 'Standard Application', now: '$65', next: '$85' },
    { label: 'Album of songs, as a group', now: '$65', next: '$85' },
    { label: 'Ten unpublished works', now: '$85', next: '$130' },
  ],
  feesChange: '2027-01-05',

  royalties: [
    {
      title: 'ASCAP or BMI: performance royalties',
      body: 'Since October 2025 both accept partly AI works; ASCAP’s own example is AI-created music with lyrics written by a human. Fully AI songs cannot be registered. Joining as a writer is reported to be free.',
      confidence: 'single',
      sources: ['ascapAi'],
    },
    {
      title: 'The MLC: mechanical royalties',
      body: 'Collects the songwriter’s share of streams in the US. Membership is free and does not replace ASCAP or BMI.',
      confidence: 'single',
      sources: ['mlc'],
    },
    {
      title: 'Songtrust: optional',
      body: 'Collects worldwide for $100 once, then keeps 15% of performance and 20% of other royalties.',
      confidence: 'single',
      sources: ['songtrust'],
    },
    {
      title: 'The label lawsuits',
      body: 'Warner settled with Suno in November 2025; Universal and Sony are reported to be still suing. Nothing found changes rights in songs already made.',
      confidence: 'unconfirmed',
      sources: [],
    },
  ],
} as const satisfies {
  asOf: string
  [key: string]: unknown
  sunoRules: readonly Fact[]
  spotifyRules: readonly Fact[]
  youtubeRoutes: readonly Fact[]
  youtubeRules: readonly Fact[]
  copyright: readonly Fact[]
  royalties: readonly Fact[]
}

/** The guide's four chapters, in tab order; `start` is the default. */
export const GUIDE_TABS = ['start', 'spotify', 'youtube', 'rights'] as const
export type GuideTab = (typeof GUIDE_TABS)[number]
