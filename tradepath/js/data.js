// TradePath data. Every fact here was checked against the official source
// listed in SOURCES on the date in LAST_CHECKED. Do not copy code-book text
// (UPC/IPC/NEC) or recalled exam questions into this file.

export const LAST_CHECKED = '2026-11-28';

export const SOURCES = {
  lniCert: { label: 'L&I — Becoming a plumber', url: 'https://lni.wa.gov/licensing-permits/plumbing/plumber-certification/' },
  lniTrainee: { label: 'L&I — Plumber trainee', url: 'https://lni.wa.gov/licensing-permits/plumbing/plumber-certification/plumber-trainee' },
  lniExam: { label: 'L&I — Plumber examination', url: 'https://www.lni.wa.gov/licensing-permits/plumbing/plumber-examination' },
  lniApply: { label: 'L&I — Apply for examination', url: 'https://lni.wa.gov/licensing-permits/plumbing/plumber-certification/get-or-renew-your-certification' },
  examForm: { label: 'Exam application form F627-008-000 (rev. 10-2026)', url: 'https://www.lni.wa.gov/forms-publications/F627-008-000.pdf' },
  affidavitForm: { label: 'Affidavit of Experience form F627-004-000', url: 'https://lni.wa.gov/forms-publications/F627-004-000.pdf' },
  psiBulletin: { label: 'PSI — WA Plumbing Candidate Bulletin (rev. 7/30/2026)', url: 'https://test-takers.psiexams.com/api/content/bulletin/7770' },
  psiSchedule: { label: 'PSI — WA plumbing scheduling', url: 'https://test-takers.psiexams.com/waplumb' },
  wac: { label: 'WAC 296-400A (the rules)', url: 'https://app.leg.wa.gov/wac/default.aspx?cite=296-400A&full=true' },
  wacFees: { label: 'WAC 296-400A-045 (fees, eff. 7/1/2026)', url: 'https://lawfilesext.leg.wa.gov/law/WAC/WAC%20296%20%20TITLE/WAC%20296%20-400A%20CHAPTER/WAC%20296%20-400A-045.htm' },
  rcw: { label: 'RCW 18.106 (the law)', url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=18.106&full=true' },
  apprentice: { label: 'L&I — Become an apprentice', url: 'https://www.lni.wa.gov/licensing-permits/apprenticeship/become-an-apprentice' },
  wcsBat: { label: 'WA Certification Services — Backflow tester exam', url: 'https://wcs.greenriver.edu/bat/cert-program/about_exam.shtm' },
  rule2027: { label: 'L&I rulemaking AO26-09 (ESSB 6197)', url: 'https://www.lni.wa.gov/rulemaking-activity/AO26-09/2609CR101.pdf' },
  careerOneStop: { label: 'CareerOneStop License Finder (U.S. Dept. of Labor)', url: 'https://www.careeronestop.org/Toolkit/Training/find-licenses.aspx' },
};

export const CONTACTS = {
  lni: { name: 'L&I Plumber Certification', phone: '360-902-5207', email: 'Plumbers@Lni.wa.gov', mail: 'Plumber Certification, PO Box 44470, Olympia WA 98504-4470' },
  psi: { name: 'PSI scheduling', phone: '855-746-8173', email: 'examschedule@psionline.com', hours: 'Mon–Fri 4:30am–7pm, Sat–Sun 6am–2:30pm (Pacific)' },
  psiCancel: { name: 'PSI cancel or reschedule', phone: '855-340-3910', note: 'At least 2 days ahead. Live call or website only. Voicemail and email do not count.' },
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

// Which trade/state combos are fully built.
export const LIVE = { plumbing: ['wa'] };

// ---------------------------------------------------------------------------
// Washington plumbing
// ---------------------------------------------------------------------------

export const WA_PLUMBING = {
  regulator: 'Washington Dept. of Labor & Industries (L&I)',
  examVendor: 'PSI',
  codeBook: '2015 Uniform Plumbing Code (UPC) with Washington amendments',
  heads: [
    'There is no "master plumber" license in Washington. Some websites say there is. There isn\'t.',
    'Your card is good statewide. Cities can\'t make you buy another plumber license. (Jobs still need permits.)',
    'New plumbing rules (ESSB 6197) start Jan 1, 2027. We\'ll update this page when they\'re final.',
  ],
  certs: [
    {
      id: 'pt00', code: 'PT00', name: 'Plumber trainee card', short: 'Trainee',
      hours: 0, tier: 'start',
      oneLine: 'Your starting card. No test. You need it before any of your hours count.',
      lets: 'Work plumbing under a certified plumber, and start banking hours toward your next card.',
      needs: [
        'Be 16 or older.',
        'Pay $60. Card lasts 12 months.',
        'No unpaid L&I fines.',
      ],
      keep: [
        'Renew every year: $60 plus 8 hours of approved classes.',
        'Over every 2 years, at least 8 class hours must be plumbing code and 4 must be electrical.',
        'File your hours (notarized affidavits) every year, within 30 days after you renew.',
      ],
      apply: [
        'Online through L&I (have your Social Security number and a card or e-check ready).',
        'By mail on form F627-003-000.',
        'In person at any L&I office.',
        'Card comes in the mail in 2–4 weeks.',
      ],
      next: ['pl04', 'pl02', 'pl01', 'pl03', 'pl03a'],
      sources: ['lniTrainee', 'wac', 'wacFees'],
    },
    {
      id: 'pl03a', code: 'PL03A', name: 'Domestic pump specialty', short: 'Domestic pump',
      hours: 2000, years: 1, tier: 'specialty',
      oneLine: 'Small well pumps for homes.',
      lets: 'Install and service domestic water pumps up to 100 gpm and 7.5 hp, single phase.',
      needs: ['2,000 hours over at least 1 year as a trainee.', 'An electrical certificate too.', '16 hours of classes before the test (4 must be electrical).'],
      exam: { parts: [{ name: 'Domestic pump', questions: 45, minutes: 90, book: 'Open book' }], pass: 70 },
      sources: ['lniCert', 'psiBulletin', 'wac'],
    },
    {
      id: 'pl03', code: 'PL03', name: 'Pump & irrigation specialty', short: 'Pump & irrigation',
      hours: 4000, years: 2, tier: 'specialty',
      oneLine: 'Pumps and irrigation systems.',
      lets: 'Pump and irrigation plumbing work.',
      needs: ['4,000 hours over at least 2 years as a trainee.', 'An electrical certificate too.'],
      exam: { parts: [{ name: 'Irrigation specialty', questions: 45, minutes: 90, book: 'Open book' }], pass: 70 },
      sources: ['lniCert', 'psiBulletin'],
    },
    {
      id: 'pl04', code: 'PL04', name: 'Residential service specialty', short: 'Residential service',
      hours: 4000, years: 2, tier: 'specialty',
      oneLine: 'Service and repair in houses and duplexes.',
      lets: 'Limited work in single-family homes and duplexes, plus drain cleaning and leak repair in any residential building.',
      needs: ['4,000 hours over at least 2 years.', 'First 2,000 hours under direct supervision of a journey or residential plumber.', 'Hours go on the Residential Service Affidavit (F627-045-000).'],
      exam: { parts: [{ name: 'Residential service', questions: 65, minutes: 90, book: 'Closed book' }], pass: 70, covers: 'Plumbing code, mechanical code, and Washington plumbing law and rules.' },
      sources: ['lniCert', 'psiBulletin', 'lniExam'],
    },
    {
      id: 'pl02', code: 'PL02', name: 'Residential specialty', short: 'Residential',
      hours: 6000, years: 3, tier: 'specialty',
      oneLine: 'New and existing homes, duplexes, and apartments up to 3 stories.',
      lets: 'Plumbing in single-family homes, duplexes, and apartment buildings up to 3 stories.',
      needs: ['6,000 hours over at least 3 years, under a residential or journey plumber.', '16 hours of classes before the test (4 must be electrical).'],
      exam: {
        parts: [
          { name: 'Code & trade knowledge', questions: 100, minutes: 90, book: 'Closed book' },
          { name: 'Waste & vent sizing (drawing)', questions: 25, minutes: 90, book: 'Closed book' },
          { name: 'Water pipe sizing (drawing)', questions: 25, minutes: 90, book: 'Closed book' },
        ], pass: 70,
      },
      next: ['pl01'],
      sources: ['lniCert', 'psiBulletin', 'wac'],
    },
    {
      id: 'pl01', code: 'PL01', name: 'Journey level plumber', short: 'Journey level',
      hours: 8000, years: 4, tier: 'journey', featured: true,
      oneLine: 'The full card. Any plumbing job in Washington — homes, commercial, industrial.',
      lets: 'All plumbing work in Washington: residential, commercial and industrial. It\'s also what you need for the medical gas endorsement, and to supervise trainees 1-to-1.',
      needs: [
        '8,000 hours, over at least 4 years, as a trainee under a certified journey-level plumber.',
        'At least 4,000 of those hours on commercial or industrial work.',
        'Hours worked for a Washington-registered contractor, on an active trainee card.',
        'Hours documented on original, notarized affidavits — one per employer, each covering 12 months or less.',
        '16 hours of classroom training before the test. At least 4 must be electrical.',
      ],
      notCount: [
        'Hours while your trainee card was expired or inactive.',
        'Hours while you owed L&I fines.',
        'Unsupervised hours.',
        'Hours for out-of-state employers, or out-of-state trainee/apprentice hours.',
        'Your own personal log. Keep one, but only affidavits count.',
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
        allParts: 'You have to pass all 3 parts. PSI says failing any part means retaking all 3 — but L&I can waive parts you already passed. Ask them.',
      },
      study: [
        { title: 'Get the right book', body: 'The test is on the 2015 UPC with Washington amendments — not the newer code you may use on the job. Washington\'s plumbing code in force is a newer edition, so double-check with L&I before you buy. WABO sells the books: 360-628-8669 or wabo.org.' },
        { title: 'It\'s closed book', body: 'You can\'t bring the code book into this test. You have to know it. Scratch paper, pencil, and a basic calculator (no letters, not programmable) are allowed.' },
        { title: 'Know the tables they don\'t give you', body: 'The test hands you Tables 702.1, 610.3, 610.4 and 610.10. It does NOT give you Table 703.2 — know it cold for the waste & vent drawing.' },
        { title: 'Drill the two drawing parts', body: 'The two 25-question drawing parts are where a lot of people get stuck. Practice adding up fixture units and sizing pipe on real drawings until it\'s automatic. Tip: 25 questions means each one is worth 4% — miss 8 and you fail that part.' },
        { title: 'Use your score report', body: 'If you fail, PSI gives you a report showing where you lost points. Keep it. It tells you exactly what to study.' },
      ],
      cost: [
        ['L&I exam application', 202.10, 'L&I'],
        ['PSI exam (all 3 parts)', 84.00, 'PSI'],
        ['Certificate, after you pass (3 years)', 242.70, 'L&I'],
      ],
      keep: [
        'Renew every 3 years, on or before your birthday: $242.70.',
        '24 hours of classes per 3 years (12 plumbing code, 4 electrical).',
        'Late (up to 90 days) costs double. Past 90 days you have to retest.',
      ],
      next: ['mg01'],
      sources: ['lniCert', 'lniExam', 'lniApply', 'examForm', 'psiBulletin', 'wac', 'wacFees', 'rcw'],
    },
    {
      id: 'pl30', code: 'PL30', name: 'Backflow specialty', short: 'Backflow',
      hours: null, tier: 'side',
      oneLine: 'Maintain and repair existing backflow assemblies inside buildings.',
      lets: 'Maintain and repair existing backflow assemblies inside a building. Not install or replace them.',
      needs: ['No hours required.', 'An active Backflow Assembly Tester (BAT) certification from the WA Dept. of Health first. That test is run by WA Certification Services (Green River College).'],
      exam: { parts: [{ name: 'Backflow', questions: 55, minutes: 90, book: 'Closed book' }], pass: 70 },
      sources: ['lniCert', 'psiBulletin', 'wcsBat'],
    },
    {
      id: 'mg01', code: 'MG01', name: 'Medical gas endorsement', short: 'Medical gas',
      hours: null, tier: 'addon',
      oneLine: 'Add-on for journey plumbers: medical gas piping in hospitals and clinics.',
      lets: 'Install medical gas piping.',
      needs: ['An active Washington journey level (PL01) card.', 'At least 32 hours in an L&I-approved medical gas course.', 'A written and a practical exam.'],
      exam: { parts: [{ name: 'Medical gas', questions: 100, minutes: 90, book: 'Open book (NFPA 99C)' }], pass: 70 },
      sources: ['lniCert', 'psiBulletin', 'wac'],
    },
  ],

  // The sign-up flow, same for every L&I plumbing exam.
  signup: [
    { title: 'Make sure L&I has your hours', body: 'Your notarized affidavits and your 16 class hours need to be on file. Not sure? Call L&I and ask what they have.', contact: 'lni' },
    { title: 'Send in the exam application', body: 'Form F627-008-000, with the $202.10 fee. Do it online, by mail, or at any L&I office. Only YOUR signature is needed — no employer signature.', link: 'examForm' },
    { title: 'Wait for your approval letter', body: 'L&I mails you an approval letter (your "Examination Notice"). PSI emails you too. Approval is good for 1 year.' },
    { title: 'Book your test with PSI', body: 'Pay PSI ($84 for all 3 parts) and pick a date and test center.', link: 'psiSchedule', contact: 'psi' },
    { title: 'Show up ready', body: 'Get there 30 minutes early. Bring your L&I letter and a government photo ID with a signature. The name must match your PSI booking EXACTLY, or they turn you away and keep your money.' },
    { title: 'Pass, then pay for your card', body: 'You get your score right away. After you pass, pay the $242.70 certificate fee within 90 days — or you have to take the test again.' },
  ],

  help: [
    {
      id: 'failed-a-part', q: 'I failed part of my exam',
      short: 'Retake it. You can do this yourself.',
      intro: 'Failing a part isn\'t the end. There\'s no limit on how many times you can take it. You do NOT need your employer to sign up for a retake.',
      steps: [
        { title: 'Call L&I first', body: 'Ask them three things: (1) Are my hours, classes and trainee card all good? (2) Will you waive the parts I already passed? (3) How long does that waiver last? The answer to #2 decides whether you retake 1 part or all 3.', contact: 'lni' },
        { title: 'Keep your trainee card active', body: 'You have to stay on an active trainee card and keep working under supervision between tries. If it lapsed, renew it ($60 + 8 class hours).' },
        { title: 'Send a new exam application', body: 'Every retake needs a new application and another $202.10. On the form, answer "No" to "Is this your first application?" Just your signature.', link: 'examForm' },
        { title: 'Wait at least 14 days', body: 'You have to wait 14 days after the test you failed. You can\'t book the next one the same day.' },
        { title: 'Book with PSI', body: 'When your approval comes through, book with PSI. One part costs $52. All 3 cost $84.', link: 'psiSchedule', contact: 'psi' },
        { title: 'Study what you missed', body: 'Pull out your PSI score report — it shows where you lost points. If it\'s a drawing part, drill sizing until it\'s automatic, and know Table 703.2 (they don\'t give it to you).' },
      ],
      watch: ['Don\'t no-show. Missing your appointment counts as a fail and you lose the fee.', 'Need to move your date? Call 855-340-3910 at least 2 days ahead. Voicemail and email don\'t count.'],
      cost: [['L&I application', 202.10], ['PSI — 1 part', 52.00], ['or PSI — all 3 parts', 84.00]],
      sources: ['lniExam', 'examForm', 'psiBulletin', 'rcw', 'wac'],
    },
    {
      id: 'no-help-at-work', q: 'Nobody at work knows how to sign me up',
      short: 'You don\'t need them. The test is yours to sign up for.',
      intro: 'The exam application only needs your signature. Your employer\'s only job is signing your hours affidavits — and once those are filed with L&I, they stay on file.',
      steps: [
        { title: 'Check your hours are on file', body: 'Call L&I and ask how many hours they have for you, and how many are commercial.', contact: 'lni' },
        { title: 'Missing hours? Ask for an affidavit', body: 'If a past employer never signed your Affidavit of Experience, ask them for it. By rule they have to give it to you within 20 days of your request. It must be the original, notarized, one per employer, 12 months or less each.', link: 'affidavitForm' },
        { title: 'Then sign up yourself', body: 'Follow the sign-up steps below. Nobody else has to be involved.' },
      ],
      sources: ['examForm', 'lniTrainee', 'wac'],
    },
    {
      id: 'card-expired', q: 'My trainee card expired',
      short: 'Renew it now — hours don\'t count while it\'s expired.',
      intro: 'Any hours you work while your card is expired or inactive don\'t count toward your license. Renew it right away.',
      steps: [
        { title: 'Renew', body: '$60. Online (you need your 12-digit card number and SSN), by mail on form F627-019-000, or at an L&I office. You can renew up to 90 days before it expires.' },
        { title: 'Get your classes in', body: 'You need 8 hours of approved classes each year. If you skipped them, L&I can put your card inactive.' },
        { title: 'Can\'t renew online?', body: 'If you owe L&I fines or your card is suspended, online renewal won\'t work. Call L&I.', contact: 'lni' },
      ],
      sources: ['lniTrainee', 'wac'],
    },
    {
      id: 'moving-to-wa', q: 'I\'m licensed in another state',
      short: 'You\'ll probably take the Washington test.',
      intro: 'Washington only has a reciprocity deal with Idaho, and only for journey level. Everyone else takes the Washington exam.',
      steps: [
        { title: 'From Idaho (journey level)?', body: 'Apply for reciprocity: $202.10 plus the certificate fee. You must live in Idaho when you apply.' },
        { title: 'Licensed somewhere else?', body: 'Your out-of-state license can qualify you to take the Washington exam. Send copies of your photo ID and your license with the application.', link: 'examForm' },
        { title: 'Want to work while you wait?', body: 'You may get a one-time 120-day temporary permit for $100.30 — but only if you\'ve never held a Washington plumber or trainee card, never failed the WA exam, and aren\'t an apprentice.' },
        { title: 'Not licensed yet?', body: 'Out-of-state trainee or apprentice hours don\'t count in Washington. Military plumbing training does.' },
      ],
      sources: ['lniExam', 'lniCert', 'rcw', 'wac'],
    },
  ],

  centers: {
    west: ['Arlington', 'Bellevue (Seattle)', 'Bremerton', 'Everett', 'Lakewood', 'Olympia', 'Puyallup', 'Snohomish', 'Tacoma / Spanaway', 'Vancouver'],
    east: ['Ellensburg', 'Kennewick', 'Liberty Lake', 'Spokane Valley', 'Yakima'],
    note: 'Some PSI centers in Washington are at small airports and flight schools. Read your booking confirmation for the exact address.',
  },
};
