// TradePath data — single source of truth for every page.
// Every fact was checked against the official source keys listed with it, on LAST_CHECKED.
// Never paste code-book (UPC/IPC/NEC) text, code-book table values, or recalled exam questions here.

export const LAST_CHECKED = '2026-11-28';

export const SOURCES = {
  lniCert: { label: 'L&I — Becoming a plumber', url: 'https://lni.wa.gov/licensing-permits/plumbing/plumber-certification/' },
  lniTrainee: { label: 'L&I — Plumber trainee', url: 'https://lni.wa.gov/licensing-permits/plumbing/plumber-certification/plumber-trainee' },
  lniExam: { label: 'L&I — Plumber examination', url: 'https://www.lni.wa.gov/licensing-permits/plumbing/plumber-examination' },
  lniApply: { label: 'L&I — Apply for examination / renew', url: 'https://lni.wa.gov/licensing-permits/plumbing/plumber-certification/get-or-renew-your-certification' },
  lniCE: { label: 'L&I — Plumbing continuing education', url: 'https://lni.wa.gov/licensing-permits/plumbing/continuing-education' },
  lniContractor: { label: 'L&I — Plumbing contractor license requirements', url: 'https://lni.wa.gov/licensing-permits/plumbing/licensed-plumbing-contractor/licensing-requirements' },
  lniContractorFaq: { label: 'L&I — Plumbing contractor licensing FAQ', url: 'https://www.lni.wa.gov/licensing-permits/plumbing/licensed-plumbing-contractor/licensing-requirement-faqs' },
  lniCombo: { label: 'L&I — Combination plumber & electrician', url: 'https://lni.wa.gov/licensing-permits/plumbing/plumber-certification/combination-plumber-electrician' },
  lniLaws: { label: 'L&I — Plumbing laws & rules (rulemaking)', url: 'https://www.lni.wa.gov/licensing-permits/plumbing/laws-rules' },
  lniVerify: { label: 'L&I — Verify a contractor or plumber', url: 'https://lni.wa.gov/Verify' },
  apprentice: { label: 'L&I — Become an apprentice', url: 'https://www.lni.wa.gov/licensing-permits/apprenticeship/become-an-apprentice' },
  apprenticePrep: { label: 'L&I — Apprenticeship preparation programs', url: 'https://lni.wa.gov/licensing-permits/apprenticeship/become-apprentice/apprenticeship-preparation' },
  arts: { label: 'L&I ARTS — Search registered apprenticeship programs', url: 'https://www.lni.wa.gov/TradesLicensing/Apprenticeship/Programs' },
  ua32: { label: 'UA Local 32 — Apprenticeship', url: 'https://ualocal32.com/apprenticeship-opportunities/' },
  traineeForm: { label: 'Trainee application form F627-003-000', url: 'https://lni.wa.gov/forms-publications/F627-003-000.pdf' },
  renewForm: { label: 'Renewal form F627-019-000', url: 'https://lni.wa.gov/forms-publications/F627-019-000.pdf' },
  examForm: { label: 'Exam application form F627-008-000 (rev. 10-2026)', url: 'https://www.lni.wa.gov/forms-publications/F627-008-000.pdf' },
  affidavitForm: { label: 'Plumber\'s Affidavit of Experience F627-004-000', url: 'https://lni.wa.gov/forms-publications/F627-004-000.pdf' },
  serviceAffidavitForm: { label: 'Residential Service Affidavit F627-045-000', url: 'https://lni.wa.gov/forms-publications/F627-045-000.pdf' },
  psiBulletin: { label: 'PSI — WA Plumbing Candidate Bulletin (rev. 7/30/2026)', url: 'https://test-takers.psiexams.com/api/content/bulletin/7770' },
  psiSchedule: { label: 'PSI — WA plumbing scheduling', url: 'https://test-takers.psiexams.com/waplumb' },
  wac: { label: 'WAC 296-400A (the rules)', url: 'https://app.leg.wa.gov/wac/default.aspx?cite=296-400A&full=true' },
  wacFees: { label: 'WAC 296-400A-045 (fees, eff. 7/1/2026)', url: 'https://lawfilesext.leg.wa.gov/law/WAC/WAC%20296%20%20TITLE/WAC%20296%20-400A%20CHAPTER/WAC%20296%20-400A-045.htm' },
  rcw: { label: 'RCW 18.106 (the law)', url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=18.106&full=true' },
  essb6197: { label: 'ESSB 6197 (2026) — bill summary', url: 'https://app.leg.wa.gov/billsummary?BillNumber=6197&Year=2026&Initiative=false' },
  wcsBat: { label: 'WA Certification Services — Backflow tester exam', url: 'https://wcs.greenriver.edu/bat/cert-program/about_exam.shtm' },
  wabo: { label: 'WABO — code books', url: 'https://www.wabo.org/' },
  careerOneStop: { label: 'CareerOneStop License Finder (U.S. Dept. of Labor)', url: 'https://www.careeronestop.org/Toolkit/Training/find-licenses.aspx' },
};

export const CONTACTS = {
  lni: { name: 'L&I Plumber Certification', phone: '360-902-5207', email: 'Plumbers@Lni.wa.gov', mail: 'Plumber Certification, PO Box 44470, Olympia WA 98504-4470' },
  psi: { name: 'PSI scheduling', phone: '855-746-8173', email: 'examschedule@psionline.com', hours: 'Mon–Fri 4:30am–7pm, Sat–Sun 6am–2:30pm (Pacific)' },
  psiCancel: { name: 'PSI cancel or reschedule', phone: '855-340-3910', hours: 'At least 2 days ahead. Live call or the PSI website only — voicemail and email don\'t count.' },
  wabo: { name: 'WABO (code books)', phone: '360-628-8669' },
};

export const TRADES = [
  { id: 'plumbing', name: 'Plumbing', live: true, blurb: 'Trainee card to journey level, plus specialties.' },
  { id: 'electrical', name: 'Electrical', live: false, blurb: 'Next up.' },
  { id: 'hvac', name: 'HVAC / Refrigeration', live: false, blurb: 'Includes EPA 608.' },
  { id: 'gas', name: 'Gas fitter & boiler', live: false },
  { id: 'lowvoltage', name: 'Low voltage', live: false },
  { id: 'elevator', name: 'Elevator', live: false },
];

export const STATES = [
  ['AL','Alabama'],['AK','Alaska'],['AZ','Arizona'],['AR','Arkansas'],['CA','California'],['CO','Colorado'],['CT','Connecticut'],['DE','Delaware'],['DC','District of Columbia'],['FL','Florida'],['GA','Georgia'],['HI','Hawaii'],['ID','Idaho'],['IL','Illinois'],['IN','Indiana'],['IA','Iowa'],['KS','Kansas'],['KY','Kentucky'],['LA','Louisiana'],['ME','Maine'],['MD','Maryland'],['MA','Massachusetts'],['MI','Michigan'],['MN','Minnesota'],['MS','Mississippi'],['MO','Missouri'],['MT','Montana'],['NE','Nebraska'],['NV','Nevada'],['NH','New Hampshire'],['NJ','New Jersey'],['NM','New Mexico'],['NY','New York'],['NC','North Carolina'],['ND','North Dakota'],['OH','Ohio'],['OK','Oklahoma'],['OR','Oregon'],['PA','Pennsylvania'],['RI','Rhode Island'],['SC','South Carolina'],['SD','South Dakota'],['TN','Tennessee'],['TX','Texas'],['UT','Utah'],['VT','Vermont'],['VA','Virginia'],['WA','Washington'],['WV','West Virginia'],['WI','Wisconsin'],['WY','Wyoming'],
];

export const LIVE = { plumbing: ['wa'] };

// ===========================================================================
// Washington plumbing
// ===========================================================================

const FEES = {
  trainee: 60.00,
  examApp: 202.10,
  psiFull: 84.00,
  psiPart: 52.00,
  cert: 242.70,
  certPump: 242.80,
  certBackflow: 167.40,
  tempPermit: 100.30,
  unsupervised: 43.30,
  medGasApp: 74.30,
  medGasCard: 166.90,
  reinstate: 324.50,
  contractor: 148.10,
};

export const WA_PLUMBING = {
  regulator: 'Washington Dept. of Labor & Industries (L&I)',
  examVendor: 'PSI',
  codeBook: '2015 Uniform Plumbing Code (UPC) with Washington amendments',
  fees: FEES,

  heads: [
    'There is no "master plumber" license in Washington. Journey level is the top certificate. Some websites say otherwise — they\'re wrong.',
    'Your card is good statewide. Cities can\'t make a certified plumber buy another plumber license. (Jobs still need permits.)',
    'A new law (ESSB 6197) starts Jan 1, 2027. It\'s about discipline: certificates can be suspended for 5 infractions in 5 years. It does not change hours or the exam.',
  ],

  // The whole road, start to finish. Each step links to a page.
  journey: [
    { n: 'Get your trainee card', d: 'Before day one. $60, no test.', href: 'start' },
    { n: 'Work and bank hours', d: 'Under a certified plumber, for a WA-registered contractor.', href: 'hours' },
    { n: 'Get your hours signed', d: 'Notarized affidavits, one per employer, every year.', href: 'hours#affidavits' },
    { n: 'Take your classes', d: '8 hrs a year, plus 16 hrs before the test.', href: 'classes' },
    { n: 'Apply to L&I to test', d: 'Form F627-008-000 + $202.10. Just your signature.', href: 'exam#signup' },
    { n: 'Book and take the test', d: 'With PSI, at one of 15 WA test centers.', href: 'exam' },
    { n: 'Pay for your card', d: 'Within 90 days of passing.', href: 'exam#after' },
    { n: 'Keep it current', d: 'Renew every 3 years with 24 class hours.', href: 'beyond#renew' },
  ],

  certs: [
    {
      id: 'pt00', slug: 'trainee', code: 'PT00', name: 'Plumber trainee card', short: 'Trainee',
      hours: 0, tier: 'start',
      oneLine: 'Your starting card. No test. None of your hours count without it.',
      lets: 'Work plumbing under a certified plumber, and start banking hours toward your next card.',
      needs: [
        'Be 16 or older.',
        'Pay $60. The card is good for 12 months.',
        'No unpaid L&I plumbing fines.',
      ],
      apply: [
        'By mail on form F627-003-000, or in person at any L&I office. (L&I\'s pages also mention applying online — call if you\'re not sure.)',
        'The card comes in the mail in 2–4 weeks.',
        'Hours you work before the card is approved don\'t count. Get it first.',
      ],
      keep: [
        'Renew every year: $60 plus 8 hours of approved classes.',
        'Over every 2 years, at least 8 class hours must be plumbing code and 4 must be industry-related electrical.',
        'File your hours (notarized affidavits) at least once a year, within 30 days after your renewal date.',
        'You can renew up to 90 days before it expires.',
      ],
      cost: [['Trainee card (1 year)', FEES.trainee, 'L&I']],
      next: ['pl04', 'pl02', 'pl01', 'pl03', 'pl03a'],
      sources: ['lniTrainee', 'traineeForm', 'wac', 'wacFees'],
    },
    {
      id: 'pl03a', slug: 'domestic-pump', code: 'PL03A', name: 'Domestic pump specialty', short: 'Domestic pump',
      hours: 2000, years: 1, tier: 'specialty',
      oneLine: 'Small well pumps for homes.',
      lets: 'Install and service domestic water pumps up to 100 gpm and 7.5 hp, single phase.',
      needs: [
        '2,000 hours over at least 1 year as a trainee, under a certified plumber.',
        'An electrical certificate as well — and trainees doing this work need an electrical trainee card too.',
        '16 hours of classroom training before the test (at least 4 electrical).',
      ],
      exam: { parts: [{ name: 'Domestic pump', questions: 45, minutes: 90, book: 'Open book', what: 'UPC chapters 2, 3, 6 and 16 with Washington amendments.' }], pass: 70 },
      cost: [['L&I exam application', FEES.examApp, 'L&I'], ['PSI exam', FEES.psiFull, 'PSI — confirm on booking'], ['Certificate (3 years)', FEES.certPump, 'L&I']],
      keep: ['Renew every 3 years: $242.80.', '24 hours of classes per 3 years, including 12 in plumbing.'],
      sources: ['lniCert', 'psiBulletin', 'lniExam', 'wac', 'wacFees'],
      costNote: 'PSI lists $84 for the three-part journey/residential exam. The fee for one-part specialty exams wasn\'t clear in the bulletin — check when you book.',
    },
    {
      id: 'pl03', slug: 'pump-irrigation', code: 'PL03', name: 'Pump & irrigation specialty', short: 'Pump & irrigation',
      hours: 4000, years: 2, tier: 'specialty',
      oneLine: 'Pumps and irrigation systems.',
      lets: 'Pump and irrigation plumbing work. This is also one of the few kinds of work outside a building that needs a plumbing certificate.',
      needs: [
        '4,000 hours over at least 2 years as a trainee.',
        'An electrical certificate as well — trainees need an electrical trainee card too.',
      ],
      exam: { parts: [{ name: 'Irrigation specialty', questions: 45, minutes: 90, book: 'Open book', what: 'UPC chapters 2, 3, 6 and 16 with Washington amendments.' }], pass: 70 },
      keep: ['Renew every 3 years.', '24 hours of classes per 3 years.'],
      sources: ['lniCert', 'psiBulletin', 'lniExam'],
    },
    {
      id: 'pl04', slug: 'residential-service', code: 'PL04', name: 'Residential service specialty', short: 'Residential service',
      hours: 4000, years: 2, tier: 'specialty',
      oneLine: 'Service and repair in houses and duplexes.',
      lets: 'Limited plumbing in single-family homes and duplexes, plus drain cleaning and leak repair in any residential building.',
      needs: [
        '4,000 hours over at least 2 years.',
        'Your first 2,000 hours under direct supervision of a journey or residential plumber.',
        'Hours go on the Residential Service Affidavit (F627-045-000), not the regular one.',
      ],
      exam: { parts: [{ name: 'Residential service', questions: 65, minutes: 90, book: 'Closed book', what: 'Plumbing code, mechanical code, and Washington plumbing law and rules (RCW/WAC).' }], pass: 70 },
      cost: [['L&I exam application', FEES.examApp, 'L&I'], ['Certificate (3 years)', FEES.cert, 'L&I']],
      costNote: 'Plus the PSI exam fee — confirm the amount when you book.',
      keep: ['Renew every 3 years: $242.70.', '24 hours of classes per 3 years (12 plumbing code, 4 electrical).'],
      next: ['pl02', 'pl01'],
      sources: ['lniCert', 'psiBulletin', 'lniExam', 'serviceAffidavitForm', 'wacFees'],
    },
    {
      id: 'pl02', slug: 'residential', code: 'PL02', name: 'Residential specialty', short: 'Residential',
      hours: 6000, years: 3, tier: 'specialty',
      oneLine: 'Homes, duplexes, and apartments up to 3 stories.',
      lets: 'Plumbing in single-family homes, duplexes, and apartment buildings up to 3 stories.',
      needs: [
        '6,000 hours over at least 3 years, under a certified residential or journey plumber.',
        'An active trainee card the whole time.',
        'Hours on original, notarized affidavits — one per employer, 12 months or less each.',
        '16 hours of classroom training before the test. At least 4 must be electrical.',
      ],
      exam: {
        parts: [
          { name: 'Code & trade knowledge', questions: 100, minutes: 90, book: 'Closed book', what: 'General plumbing code and trade knowledge.' },
          { name: 'Waste & vent sizing (drawing)', questions: 25, minutes: 90, book: 'Closed book', what: 'Fixture units and minimum drain and vent sizes from a drawing.' },
          { name: 'Water pipe sizing (drawing)', questions: 25, minutes: 90, book: 'Closed book', what: 'Fixture units and minimum water pipe sizes from a drawing.' },
        ], pass: 70,
        provided: ['702.1', '610.3', '610.4', '610.10'],
        notProvided: ['703.2'],
        allParts: 'You must pass all 3 parts. PSI says failing any part means retaking all 3 — but L&I can waive parts you already passed. Ask them before you pay.',
      },
      cost: [['L&I exam application', FEES.examApp, 'L&I'], ['PSI exam (all 3 parts)', FEES.psiFull, 'PSI'], ['Certificate, after you pass (3 years)', FEES.cert, 'L&I']],
      keep: ['Renew every 3 years: $242.70.', '24 hours of classes per 3 years (12 plumbing code, 4 electrical).'],
      studyLink: true,
      next: ['pl01'],
      sources: ['lniCert', 'psiBulletin', 'lniExam', 'wac', 'wacFees'],
    },
    {
      id: 'pl01', slug: 'journey-level', code: 'PL01', name: 'Journey level plumber', short: 'Journey level',
      hours: 8000, years: 4, tier: 'journey', featured: true,
      oneLine: 'The full card — and the top one in Washington. Any plumbing job: homes, commercial, industrial.',
      lets: 'All plumbing work in Washington: residential, commercial and industrial. You can supervise trainees, and it\'s what you need for the medical gas endorsement.',
      needs: [
        '8,000 hours, over at least 4 years, as a trainee under a certified journey-level plumber.',
        'At least 4,000 of those hours on commercial or industrial work.',
        'Hours worked for a Washington-registered contractor, on an active trainee card.',
        'Hours on original, notarized affidavits — one per employer, each covering 12 months or less.',
        '16 hours of classroom training before the test. At least 4 must be electrical.',
      ],
      notCount: [
        'Hours while your trainee card was expired or inactive.',
        'Hours while you owed L&I fines.',
        'Unsupervised hours (your supervisor must be on the same job site at least 75% of each day).',
        'Hours for out-of-state employers, or out-of-state trainee/apprentice hours.',
        'Your own personal log. Keep one — but only affidavits count.',
      ],
      exam: {
        vendor: 'PSI',
        parts: [
          { name: 'Code & trade knowledge', questions: 100, minutes: 90, book: 'Closed book', what: 'General plumbing code and trade knowledge. UPC chapters 1–10, 15, 16 and 17, plus Washington amendments.' },
          { name: 'Waste & vent sizing (drawing)', questions: 25, minutes: 90, book: 'Closed book', what: 'You get a drawing. Work out the fixture units and the minimum pipe sizes for the drainage and vents, keeping aggregate venting right. (UPC chapter 7.)' },
          { name: 'Water pipe sizing (drawing)', questions: 25, minutes: 90, book: 'Closed book', what: 'You get a drawing. Work out the fixture units and the minimum water pipe sizes. (UPC chapter 6.)' },
        ],
        pass: 70,
        provided: ['702.1', '610.3', '610.4', '610.10'],
        notProvided: ['703.2'],
        allParts: 'You must pass all 3 parts. PSI says failing any part means retaking all 3 — but L&I can waive parts you already passed. Ask them before you pay.',
      },
      cost: [['L&I exam application', FEES.examApp, 'L&I'], ['PSI exam (all 3 parts)', FEES.psiFull, 'PSI'], ['Certificate, after you pass (3 years)', FEES.cert, 'L&I']],
      keep: [
        'Renew every 3 years, on or before your birthday: $242.70.',
        '24 hours of classes per 3 years (12 plumbing code, 4 electrical).',
        'Late (up to 90 days) costs double. Past 90 days you have to retest.',
      ],
      studyLink: true,
      next: ['mg01'],
      sources: ['lniCert', 'lniExam', 'lniApply', 'examForm', 'psiBulletin', 'wac', 'wacFees', 'rcw'],
    },
    {
      id: 'pl30', slug: 'backflow', code: 'PL30', name: 'Backflow specialty', short: 'Backflow',
      hours: null, tier: 'side',
      oneLine: 'Maintain and repair existing backflow assemblies inside buildings.',
      lets: 'Maintain and repair existing backflow assemblies inside a building. Not install or replace them.',
      needs: [
        'No hours required.',
        'An active Backflow Assembly Tester (BAT) certification from the WA Dept. of Health first. That test is run by WA Certification Services at Green River College — high school diploma or GED required, training recommended but not required.',
      ],
      exam: { parts: [{ name: 'Backflow', questions: 55, minutes: 90, book: 'Closed book' }], pass: 70 },
      cost: [['L&I exam application', FEES.examApp, 'L&I'], ['Certificate (3 years)', FEES.certBackflow, 'L&I']],
      costNote: 'Plus the PSI fee, and separately the BAT exam fee to WA Certification Services (sources disagree: $106 or $200 — check with them).',
      sources: ['lniCert', 'psiBulletin', 'wcsBat', 'wacFees'],
    },
    {
      id: 'mg01', slug: 'medical-gas', code: 'MG01', name: 'Medical gas endorsement', short: 'Medical gas',
      hours: null, tier: 'addon',
      oneLine: 'Add-on for journey plumbers: medical gas piping in hospitals and clinics.',
      lets: 'Install medical gas piping systems (hospitals, clinics, dental offices).',
      needs: [
        'An active Washington journey level (PL01) card.',
        'At least 32 hours in an L&I-approved medical gas course.',
        'A written and a practical (brazing) exam.',
      ],
      exam: { parts: [{ name: 'Medical gas', questions: 100, minutes: 90, book: 'Open book (NFPA 99C)' }], pass: 70 },
      cost: [['Endorsement application', FEES.medGasApp, 'L&I'], ['Endorsement card (3 years)', FEES.medGasCard, 'L&I']],
      costNote: 'Plus the course and exam fees.',
      keep: ['Renew every 3 years.', 'Show you\'ve brazed at least every 6 months (affidavit of continuity, F627-043-000), plus a code review affidavit.'],
      sources: ['lniCert', 'psiBulletin', 'wac', 'wacFees', 'rcw'],
    },
  ],

  // Sign-up flow, same for every L&I plumbing exam.
  signup: [
    { title: 'Make sure L&I has your hours', body: 'Your notarized affidavits and your 16 class hours need to be on file. Not sure? Call L&I and ask what they have — they\'ll tell you.', contact: 'lni' },
    { title: 'Send in the exam application', body: 'Form F627-008-000 with the $202.10 fee — online, by mail, or at any L&I office. Only YOUR signature goes on it. No employer signature. Mailing it? Include a copy of your photo ID.', link: 'examForm' },
    { title: 'Wait for your approval letter', body: 'L&I processes applications first come, first served, then mails you an approval letter (your "Examination Notice"). PSI emails you too. Approval is good for 1 year.' },
    { title: 'Book your test with PSI', body: 'Make a PSI account, pay ($84 for all 3 parts), and pick a date and test center.', link: 'psiSchedule', contact: 'psi' },
    { title: 'Show up ready', body: 'Get there 30 minutes early with your L&I letter and a government photo ID with a signature. The name must match your PSI booking EXACTLY, or they turn you away and keep your money.' },
    { title: 'Pass, then pay for your card', body: 'You get your score right away. After you pass, L&I sends an invoice — pay the $242.70 within 90 days or you have to take the test again.' },
  ],

  examDay: {
    bring: [
      'Your L&I approval letter (Examination Notice).',
      'One government photo ID with your signature — name EXACTLY as booked with PSI.',
      'A basic calculator: silent, no letters on the keys, not programmable.',
    ],
    leave: [
      'Code books — the journey and residential tests are closed book.',
      'Phone, notes, papers. Scratch paper and pencil are given to you.',
    ],
    know: [
      'Arrive 30 minutes early. Late = no test, no refund.',
      'Each part is 90 minutes. 70% passes.',
      'You get your score before you leave. If you fail, you get a report showing where you lost points. Keep it.',
      'A no-show counts as a fail.',
    ],
  },

  centers: {
    west: ['Arlington', 'Bellevue (Seattle)', 'Bremerton', 'Everett', 'Lakewood', 'Olympia', 'Puyallup', 'Snohomish', 'Tacoma / Spanaway', 'Vancouver'],
    east: ['Ellensburg', 'Kennewick', 'Liberty Lake', 'Spokane Valley', 'Yakima'],
    note: 'Several Washington PSI centers are at small airports and flight schools. Check the exact address in your booking confirmation before you drive.',
  },

  help: [
    {
      id: 'failed-a-part', q: 'I failed part of my exam',
      short: 'Retake it. You can do this yourself.',
      intro: 'Failing a part isn\'t the end. There\'s no limit on how many times you can take it, and you do NOT need your employer to sign up for a retake.',
      steps: [
        { title: 'Call L&I first', body: 'Ask three things: (1) Are my hours, classes and trainee card all good? (2) Will you waive the parts I already passed? (3) How long does that waiver last? The answer to #2 decides whether you retake 1 part or all 3.', contact: 'lni' },
        { title: 'Keep your trainee card active', body: 'You have to stay on an active trainee card and keep working under supervision between tries. If it lapsed, renew it ($60 + 8 class hours).' },
        { title: 'Send a new exam application', body: 'Every retake needs a new application and another $202.10. On the form, answer "No" to "Is this your first application?" Only your signature.', link: 'examForm' },
        { title: 'Wait at least 14 days', body: 'You have to wait 14 days after the test you failed. You can\'t book the next one on test day.' },
        { title: 'Book with PSI', body: 'When your approval comes through, book with PSI. One part costs $52. All 3 cost $84.', link: 'psiSchedule', contact: 'psi' },
        { title: 'Study what you missed', body: 'Pull out your PSI score report — it shows where you lost points. If it\'s a drawing part, drill the sizing method until it\'s automatic, and know Table 703.2 (they don\'t give it to you).' },
      ],
      watch: [
        'Don\'t no-show. Missing your appointment counts as a fail and you lose the fee.',
        'Need to move your date? Call 855-340-3910 at least 2 days ahead. Voicemail and email don\'t count.',
        'Some L&I pages still show an old $189.80 fee. The current fee is $202.10 (since July 1, 2026).',
      ],
      callPrep: [
        'Your trainee certificate number (on your card).',
        'The date of the test you failed, and your PSI score report.',
        'Pen and paper — write down who you talked to and what they said.',
      ],
      callAsk: [
        'How many hours do you have on file for me, and how many are commercial?',
        'Are my 16 pre-test class hours on file?',
        'Is my trainee card active?',
        'Will you waive the parts I already passed? Until when?',
        'Can I apply online, or should I mail the form?',
      ],
      cost: [['L&I application', FEES.examApp], ['PSI — 1 part', FEES.psiPart], ['or PSI — all 3 parts', FEES.psiFull]],
      tool: 'retake-planner',
      sources: ['lniExam', 'examForm', 'psiBulletin', 'rcw', 'wac', 'wacFees'],
    },
    {
      id: 'no-help-at-work', q: 'Nobody at work knows how to sign me up',
      short: 'You don\'t need them. The test is yours to sign up for.',
      intro: 'The exam application only needs your signature. Your employer\'s only job is signing your hours affidavits — and once those are filed with L&I, they stay on file.',
      steps: [
        { title: 'Check your hours are on file', body: 'Call L&I and ask how many hours they have for you, and how many are commercial.', contact: 'lni' },
        { title: 'Missing hours? Ask for an affidavit', body: 'The person who used to do this isn\'t the only one who can sign. The affidavit can be signed by the plumbing contractor, any authorized representative of the contractor, or a union rep — and it must be notarized. By rule, your employer has to give it to you within 20 days of your request.', link: 'affidavitForm' },
        { title: 'Then sign up yourself', body: 'Follow the sign-up steps below. Nobody else has to be involved.' },
      ],
      sources: ['examForm', 'affidavitForm', 'lniTrainee', 'wac'],
    },
    {
      id: 'hours-missing', q: 'L&I is missing some of my hours',
      short: 'Get the affidavit signed and mail the original.',
      intro: 'L&I only counts hours that are on an original, notarized affidavit. Your own log doesn\'t count — but it\'s your best evidence when asking an employer to sign.',
      steps: [
        { title: 'Find out exactly what\'s missing', body: 'Call L&I and ask what they have on file, employer by employer.', contact: 'lni' },
        { title: 'Ask each employer for an affidavit', body: 'One per employer, covering 12 months or less each. They must give it to you within 20 days of your request. Bring your own log of dates and hours to make it easy.', link: 'affidavitForm' },
        { title: 'Get it exactly right', body: 'Altered or corrected affidavits are denied — no white-out, no cross-outs. If there\'s a mistake, start a fresh form.' },
        { title: 'Mail the original', body: 'Copies, faxes and emails are rejected. Mail the original to L&I Plumber Certification, PO Box 44470, Olympia WA 98504-4470. Make yourself a copy first.' },
      ],
      watch: ['Hours worked while your trainee card was expired, or while you owed L&I fines, won\'t count even with an affidavit.', 'Former employer out of business? Call L&I and ask what they\'ll accept.'],
      sources: ['lniTrainee', 'affidavitForm', 'wac'],
    },
    {
      id: 'card-expired', q: 'My trainee card expired',
      short: 'Renew it now — hours don\'t count while it\'s expired.',
      intro: 'Any hours you work while your card is expired or inactive don\'t count toward your license. Renew it right away.',
      steps: [
        { title: 'Renew', body: '$60. You\'ll need your 12-digit certificate number and Social Security number. Mail form F627-019-000 or go to an L&I office.', link: 'renewForm' },
        { title: 'Get your classes in', body: 'You need 8 hours of approved classes each year. Skip them and L&I can put your card inactive.', href: 'classes' },
        { title: 'Owe fines or suspended?', body: 'You can\'t renew online with unpaid plumbing infractions or a suspended card. Call L&I.', contact: 'lni' },
      ],
      sources: ['lniTrainee', 'renewForm', 'wac'],
    },
    {
      id: 'reschedule', q: 'I need to move my test date',
      short: 'Call PSI at least 2 days ahead — not voicemail.',
      intro: 'Missing your test counts as a fail and you lose the fee. Moving it is free if you do it right.',
      steps: [
        { title: 'Call or use the website, 2+ days ahead', body: 'Call 855-340-3910 and talk to a person, or change it on the PSI website. Voicemail and email do not count.', contact: 'psiCancel' },
        { title: 'Stay inside your 1-year window', body: 'Your L&I approval and your PSI payment are each good for 1 year. Don\'t push it past that.' },
      ],
      sources: ['psiBulletin'],
    },
    {
      id: 'passed', q: 'I passed! Now what?',
      short: 'Pay for your card within 90 days.',
      intro: 'Congratulations. One more step and you\'re done — and it has a deadline.',
      steps: [
        { title: 'Pay the certificate fee', body: 'L&I sends an invoice. Pay $242.70 within 90 days of passing, or you have to take the test again.' },
        { title: 'Put your renewal on the calendar', body: 'Your card renews every 3 years, on or before your birthday. You\'ll need 24 class hours by then.', href: 'beyond#renew' },
        { title: 'Look at what\'s next', body: 'Medical gas, your own contractor license, or a second trade.', href: 'beyond' },
      ],
      sources: ['lniApply', 'wac', 'wacFees'],
    },
    {
      id: 'moving-to-wa', q: 'I\'m licensed in another state',
      short: 'You\'ll probably take the Washington test.',
      intro: 'Washington only has a reciprocity deal with Idaho, and only for journey level. Everyone else takes the Washington exam.',
      steps: [
        { title: 'From Idaho (journey level)?', body: 'Apply for reciprocity: $202.10 plus the certificate fee. You must live in Idaho when you apply.' },
        { title: 'Licensed somewhere else?', body: 'A comparable license from another state can qualify you to take the Washington exam. Send copies of your photo ID and your license with the application.', link: 'examForm' },
        { title: 'Want to work while you wait?', body: 'You may get a one-time 120-day temporary permit for $100.30 — only if you\'ve never held a Washington plumber or trainee card, never failed the WA exam, and aren\'t an apprentice.' },
        { title: 'Not licensed yet?', body: 'Out-of-state trainee or apprentice hours don\'t count in Washington. Plumbing training in the U.S. armed forces does.' },
      ],
      sources: ['lniExam', 'lniCert', 'rcw', 'wac'],
    },
  ],

  // "Get started" page.
  start: {
    intro: 'In Washington, every plumber starts as a trainee. You don\'t need school or a test to start — you need a trainee card and a plumbing employer.',
    routes: [
      { name: 'Get hired as a trainee', body: 'Get your trainee card, then get hired by a Washington-registered plumbing contractor. You learn on the job and bank hours under a certified plumber. This is how most people start.', pros: ['Paid from day one', 'Start as soon as you\'re hired'], cons: ['You find your own classes', 'Quality of training depends on the shop'] },
      { name: 'Join a registered apprenticeship', body: 'A structured program (union or non-union) that places you with employers and includes classroom training. You still hold a trainee card and still bank hours.', pros: ['Classroom training built in', 'Can work unsupervised in your last 6 months (with an endorsement)', 'Set pay raises'], cons: ['Application windows open only at certain times', 'Some programs run longer than 8,000 hours'] },
    ],
    findWork: [
      'Look up plumbing contractors near you with L&I\'s Verify tool — every one listed is registered, so your hours with them count.',
      'Search registered plumbing apprenticeship programs by county in L&I\'s ARTS lookup.',
      'Not ready to apply? Apprenticeship preparation programs (like ABC Inland Pacific\'s) get you ready.',
    ],
    warn: 'Watch for "apprentice" jobs that aren\'t registered. L&I warns they don\'t come with registered-apprenticeship benefits. And hours only count if you have an active trainee card and work for a registered contractor.',
  },

  // Hours + affidavits page.
  hoursRules: {
    count: [
      'Worked on an active trainee card.',
      'For a Washington-registered contractor.',
      'Under a certified plumber who\'s on the same job site at least 75% of each working day.',
      'Written on an original, notarized affidavit.',
    ],
    ratio: [
      'Commercial: 1 trainee per journey plumber.',
      'Residential new construction: up to 3 trainees per specialty plumber (until Dec 31, 2028; after that, 2).',
      'Remote supervision is only allowed for residential service work, for trainees past 2,000 hours, with the supervisor within 40 miles.',
    ],
    affidavit: [
      'Form F627-004-000 (residential service trainees use F627-045-000).',
      'One affidavit per employer. Each one covers 12 months or less.',
      'Signed by the plumbing contractor, an authorized representative of the contractor, or a union rep — and notarized.',
      'Hours are split by type. Commercial/industrial hours are listed separately — you need 4,000 of them for journey level.',
      'Due at least once a year, within 30 days after your trainee card renewal date.',
      'Originals only. Copies, faxes and emails are rejected. Altered or corrected forms are denied.',
      'Your employer must give you a signed affidavit within 20 days of your request.',
    ],
    tips: [
      'Keep your own log every week: dates, employer, job, hours, commercial or residential. It\'s not proof, but it makes the affidavit easy.',
      'Take a photo of every signed affidavit before you mail it.',
      'Changing jobs? Ask for your affidavit on the way out, not a year later.',
      'Once a year, call L&I and check your total.',
    ],
  },

  // Classes page.
  classes: {
    rules: [
      { who: 'Trainees', what: '8 hours of approved classes every year to renew. Over each 2 years, at least 8 hours plumbing code and 4 hours industry-related electrical.' },
      { who: 'Before the journey, residential, or domestic pump test', what: '16 hours of classroom training, at least 4 of them electrical (wiring safety and grounding).' },
      { who: 'Certified plumbers (journey, residential, residential service)', what: '24 hours every 3-year cycle, including 12 hours plumbing code and 4 hours electrical.' },
    ],
    tips: [
      'Only L&I-approved courses count. L&I publishes the approved list as a PDF on its continuing education page — check a course is on it before you pay.',
      'The list doesn\'t show class dates. Contact the course provider for times.',
      'The provider reports your hours to L&I. It can take up to 30 days to show up. Not showing? Call the provider first.',
      'Taking a class before it\'s approved doesn\'t count, even if it\'s approved later.',
    ],
  },

  // Beyond journey level.
  beyond: {
    master: 'No. Washington has no master plumber license. Journey level (PL01) is the top certificate. Many other states do have a master level — usually a few more years of experience and another test — so if you move, check the new state.',
    paths: [
      { name: 'Medical gas endorsement', body: 'An add-on to your journey card for medical gas piping. 32-hour approved course, written and brazing exam, renew every 3 years.', href: 'medical-gas' },
      { name: 'Start your own plumbing company', body: 'A plumbing contractor license is a business license, not a skill level. You can be your own designated plumber.', href: 'own-business' },
      { name: 'Backflow', body: 'Get your Backflow Assembly Tester certification from the Dept. of Health, and the backflow specialty from L&I.', href: 'backflow' },
      { name: 'Add electrical', body: 'L&I has combination plumber-electrician options. Pump and irrigation work already requires an electrical certificate.', src: 'lniCombo' },
      { name: 'Run crews or teach', body: 'Journey plumbers supervise trainees. Apprenticeship programs and CE providers need instructors who know the code.' },
    ],
  },

  business: {
    intro: 'To do plumbing work as a business in Washington, the company needs a plumbing contractor license from L&I. It\'s separate from your personal certificate.',
    steps: [
      { title: 'Register your business', body: 'Register with the Washington Department of Revenue first.' },
      { title: 'Get a $6,000 bond', body: 'A continuous plumbing contractor surety bond (or an assignment of savings) for $6,000. L&I can require more in some cases.' },
      { title: 'Get liability insurance', body: 'General liability insurance, at least $250,000 combined per occurrence, with the L&I plumbing program listed as certificate holder.' },
      { title: 'Name your designated plumber', body: 'The company must designate a certified plumber — an owner, partner, or full-time employee. That can be you.' },
      { title: 'Apply, then wait', body: 'Apply for the plumbing contractor license ($148.10 for 2 years). Don\'t do any plumbing work until the license is active.' },
    ],
    note: 'Already a general contractor and adding plumbing? You need a separate bond and separate insurance certificate for the plumbing license.',
  },

  glossary: [
    ['L&I', 'Washington Department of Labor & Industries. The state agency that issues plumbing certificates and approves you to test.'],
    ['PSI', 'The testing company that runs the plumbing exams for L&I. You book and pay for the test with them.'],
    ['Trainee card (PT00)', 'Your starting certificate. Required before any hours count.'],
    ['Journey level (PL01)', 'The full plumbing certificate. The top one in Washington.'],
    ['Specialty', 'A narrower certificate for one kind of work — residential, residential service, pump & irrigation, domestic pump, or backflow.'],
    ['Endorsement', 'An add-on to a certificate. In plumbing, that\'s medical gas (MG01).'],
    ['Affidavit of Experience', 'The form your employer signs, in front of a notary, stating your hours. It\'s the only proof of hours L&I accepts.'],
    ['Notarized', 'Signed in front of a notary public, who stamps it. Banks, UPS stores and many offices have notaries.'],
    ['CE (continuing education)', 'Approved classes you need to keep your card and before testing.'],
    ['IRE', 'Industry-related electrical — the electrical part of your required classes.'],
    ['Examination Notice', 'Your L&I approval letter. You bring it to the test.'],
    ['UPC', 'Uniform Plumbing Code. The plumbing code book Washington uses. The exam is on the 2015 edition with Washington amendments.'],
    ['WA amendments', 'Washington\'s changes to the UPC. You need them along with the book.'],
    ['DFU', 'Drainage fixture unit. A number for how much load a fixture puts on the drain. You add them up to size drain pipe.'],
    ['WSFU', 'Water supply fixture unit. Same idea, for water supply pipe.'],
    ['Waived portion', 'An exam part L&I lets you skip on a retake because you already passed it.'],
    ['Reciprocity', 'An agreement to accept another state\'s license. Washington only has one, with Idaho, for journey level.'],
    ['Registered apprenticeship', 'A state-registered training program with classroom hours and set pay steps. Union or non-union.'],
    ['ARTS', 'L&I\'s Apprenticeship Registration & Tracking System — where you search registered programs.'],
    ['WABO', 'Washington Association of Building Officials. Sells the code books.'],
    ['BAT', 'Backflow Assembly Tester — a Department of Health certification.'],
    ['RCW / WAC', 'The law (RCW 18.106) and the rules L&I writes under it (WAC 296-400A).'],
  ],
};
