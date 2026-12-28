export type LanguageCode = 'en' | 'lg' | 'nyn' | 'teo' | 'xog';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  region: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', region: 'Default' },
  { code: 'lg', label: 'Luganda', nativeLabel: 'Oluganda', region: 'Central Uganda' },
  { code: 'nyn', label: 'Runyankole', nativeLabel: 'Runyankole', region: 'Western Uganda' },
  { code: 'teo', label: 'Ateso', nativeLabel: 'Ateso', region: 'Eastern Uganda' },
  { code: 'xog', label: 'Lusoga', nativeLabel: 'Lusoga', region: 'Busoga Region' },
];

const STORAGE_KEY = 'folio-lang';

export function loadLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'en' || raw === 'lg' || raw === 'nyn' || raw === 'teo' || raw === 'xog') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function saveLanguage(lang: LanguageCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export type TranslationKey =
  | 'nav.home'
  | 'nav.search'
  | 'nav.chat'
  | 'nav.alerts'
  | 'nav.profile'
  | 'home.findHelp'
  | 'home.openJobs'
  | 'home.quickFilters'
  | 'home.urgency'
  | 'home.distance'
  | 'home.all'
  | 'home.urgent'
  | 'home.thisWeek'
  | 'home.flexible'
  | 'home.anyDistance'
  | 'home.postJob'
  | 'home.goingRates'
  | 'home.verifyBannerTitle'
  | 'home.verifyBannerDesc'
  | 'home.verifyNow'
  | 'search.title'
  | 'search.placeholder'
  | 'search.maxRate'
  | 'search.availableOnly'
  | 'settings.title'
  | 'settings.language'
  | 'settings.languageDesc'
  | 'settings.sound'
  | 'settings.soundDesc'
  | 'settings.testSound'
  | 'settings.tutorials'
  | 'settings.replayIntro'
  | 'settings.permissions'
  | 'profile.verification'
  | 'profile.reportBlock'
  | 'profile.referrals'
  | 'profile.support'
  | 'profile.settings'
  | 'common.skipAll'
  | 'common.gotIt'
  | 'common.next'
  | 'common.back'
  | 'common.getStarted'
  | 'common.ownAccount'
  | 'common.blocked'
  | 'common.verified';

type Dict = Record<TranslationKey, string>;

const EN: Dict = {
  'nav.home': 'Home',
  'nav.search': 'Search',
  'nav.chat': 'Chat',
  'nav.alerts': 'Alerts',
  'nav.profile': 'Profile',
  'home.findHelp': 'Find trusted help nearby',
  'home.openJobs': 'Open jobs nearby',
  'home.quickFilters': 'Quick filters',
  'home.urgency': 'Urgency',
  'home.distance': 'Distance',
  'home.all': 'All',
  'home.urgent': 'Urgent',
  'home.thisWeek': 'This week',
  'home.flexible': 'Flexible',
  'home.anyDistance': 'Any distance',
  'home.postJob': 'Post job',
  'home.goingRates': 'Going rates in Uganda',
  'home.verifyBannerTitle': 'Verify your ID to earn & bid',
  'home.verifyBannerDesc': 'Upload your National ID, passport, or permit before claiming jobs or withdrawing payouts.',
  'home.verifyNow': 'Verify ID',
  'search.title': 'Find local workers',
  'search.placeholder': 'Search electrician, plumber, maid, tutor...',
  'search.maxRate': 'Max hourly rate',
  'search.availableOnly': 'Available now',
  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.languageDesc': 'Choose your preferred app language across Uganda.',
  'settings.sound': 'Notification sound',
  'settings.soundDesc': 'Play a gentle chime when new messages or job alerts arrive.',
  'settings.testSound': 'Test sound',
  'settings.tutorials': 'Guide & onboarding',
  'settings.replayIntro': 'Replay intro cards',
  'settings.permissions': 'Device permissions',
  'profile.verification': 'ID verification',
  'profile.reportBlock': 'Report & block workers',
  'profile.referrals': 'Referrals & rewards',
  'profile.support': 'Help & feedback',
  'profile.settings': 'Settings',
  'common.skipAll': 'Skip all tutorials',
  'common.gotIt': 'Got it',
  'common.next': 'Next',
  'common.back': 'Back',
  'common.getStarted': 'Get started',
  'common.ownAccount': 'This is your account',
  'common.blocked': 'Blocked',
  'common.verified': 'ID verified',
};

const LG: Dict = {
  'nav.home': 'Awaka',
  'nav.search': 'Noonya',
  'nav.chat': 'Obubaka',
  'nav.alerts': 'Okutegeezebwa',
  'nav.profile': 'Ebikukwatako',
  'home.findHelp': 'Funa abakozi abeesigwa okumpi',
  'home.openJobs': 'Emirimu egiriwo okumpi',
  'home.quickFilters': 'Enkozesa ey’amangu',
  'home.urgency': 'Obwangu',
  'home.distance': 'Obuwanvu',
  'home.all': 'Byonna',
  'home.urgent': 'Bwa mangu',
  'home.thisWeek': 'Wiiki eno',
  'home.flexible': 'Teri bwangu',
  'home.anyDistance': 'Buli bbanga',
  'home.postJob': 'Teeka omulimu',
  'home.goingRates': 'Emiwendo egiriwo mu Uganda',
  'home.verifyBannerTitle': 'Kakasa ID yo okufuna emirimu',
  'home.verifyBannerDesc': 'Teekako National ID yo nga tonnatandika kupatana oba okuggyayo ssente.',
  'home.verifyNow': 'Kakasa ID',
  'search.title': 'Noonya abakozi b’omukitundu',
  'search.placeholder': 'Noonya makanika, muyonja, mufumbi, omusomesa...',
  'search.maxRate': 'Omuwendo ogusinga ku ssaawa',
  'search.availableOnly': 'Abaliwo kati',
  'settings.title': 'Enteekateeka',
  'settings.language': 'Olulimi',
  'settings.languageDesc': 'Londa olulimi lw’oyagala okukozesa mu Uganda.',
  'settings.sound': 'Eddoboozi ly’obubaka',
  'settings.soundDesc': 'Kuba akade nga wafunye obubaka oba omulimu omupya.',
  'settings.testSound': 'Gezesa eddoboozi',
  'settings.tutorials': 'Endagiriro y’okukozesa',
  'settings.replayIntro': 'Ddamu olabe ebyanjula',
  'settings.permissions': 'Olukusa ku ssimu',
  'profile.verification': 'Okukakasa ID',
  'profile.reportBlock': 'Loopa oba zibira abakozi',
  'profile.referrals': 'Okuyita abalala',
  'profile.support': 'Obuyambi n’ebirowoozo',
  'profile.settings': 'Enteekateeka',
  'common.skipAll': 'Buuka endagiriro zonna',
  'common.gotIt': 'Ntegedde',
  'common.next': 'Ekiddako',
  'common.back': 'Emabega',
  'common.getStarted': 'Tandika kati',
  'common.ownAccount': 'Eno akawunti yo',
  'common.blocked': 'Azibiddwa',
  'common.verified': 'ID ekakasiddwa',
};

const NYN: Dict = {
  'nav.home': 'Eka',
  'nav.search': 'Sherura',
  'nav.chat': 'Okuganiira',
  'nav.alerts': 'Okumanyisibwa',
  'nav.profile': 'Ebikukwataho',
  'home.findHelp': 'Sherura abakozi abeesigwa haihi',
  'home.openJobs': 'Emirimo eri haihi',
  'home.quickFilters': 'Eby’okusharura ahonaaho',
  'home.urgency': 'Oburahuki',
  'home.distance': 'Oburengwa',
  'home.all': 'Byona',
  'home.urgent': 'Oburahuki',
  'home.thisWeek': 'Egi wiki',
  'home.flexible': 'Tihariho burahuki',
  'home.anyDistance': 'Oburengwa bwona',
  'home.postJob': 'Taaho omurimo',
  'home.goingRates': 'Emihendo eriho omuri Uganda',
  'home.verifyBannerTitle': 'Hamya ID yaawe okusasurwa',
  'home.verifyBannerDesc': 'Taaho National ID yaawe otakatandikire kushaba emirimo ninga okwiha esente.',
  'home.verifyNow': 'Hamya ID',
  'search.title': 'Sherura abakozi b’omu kyanga',
  'search.placeholder': 'Sherura fundi, omwezi, omutegesi, omwegyesa...',
  'search.maxRate': 'Omuhendo aha shaaha',
  'search.availableOnly': 'Abariho hati',
  'settings.title': 'Entebekanisa',
  'settings.language': 'Orurimi',
  'settings.languageDesc': 'Toorana orurimi oru orikwenda kukozesa.',
  'settings.sound': 'Eiraka ry’okumanyisibwa',
  'settings.soundDesc': 'Vuga akade waafuna obubaka ninga omurimo musya.',
  'settings.testSound': 'Gyezaho eiraka',
  'settings.tutorials': 'Enyegyesa y’okukozesa',
  'settings.replayIntro': 'Garukamu oreebe ebitandikiro',
  'settings.permissions': 'Okwikirizibwa kwa foni',
  'profile.verification': 'Okuhamya ID',
  'profile.reportBlock': 'Loopa ninga ziibira abakozi',
  'profile.referrals': 'Okweta abandi',
  'profile.support': 'Obuyambi n’ebiteekateeko',
  'profile.settings': 'Entebekanisa',
  'common.skipAll': 'Cungira enyegyesa zoona',
  'common.gotIt': 'Nayetegyereza',
  'common.next': 'Ekindi',
  'common.back': 'Enyima',
  'common.getStarted': 'Tandika hati',
  'common.ownAccount': 'Egi n’akawunti yaawe',
  'common.blocked': 'Aziibiirwe',
  'common.verified': 'ID ehamiibwe',
};

const TEO: Dict = {
  'nav.home': 'Ore',
  'nav.search': 'Amoi',
  'nav.chat': 'Akiror',
  'nav.alerts': 'Aisisiit',
  'nav.profile': 'Ekonika',
  'home.findHelp': 'Amoi ikeswakak lu ikunyakin',
  'home.openJobs': 'Iswam lu ejaas ikunyakin',
  'home.quickFilters': 'Aseuneta',
  'home.urgency': 'Akiyakia',
  'home.distance': 'Aojau',
  'home.all': 'Kere',
  'home.urgent': 'Akiyakia',
  'home.thisWeek': 'Ewiki lo',
  'home.flexible': 'Mame akiyakia',
  'home.anyDistance': 'Aojau kere',
  'home.postJob': 'Ibwaikis eswam',
  'home.goingRates': 'Ibeito lu Uganda',
  'home.verifyBannerTitle': 'Itogogong ID kon kanu eswam',
  'home.verifyBannerDesc': 'Ibwaikis National ID kon eroko ijauni eswam arai aisirong isirigin.',
  'home.verifyNow': 'Itogogong ID',
  'search.title': 'Amoi ikeswakak lu okibois',
  'search.placeholder': 'Amoi efundi, ekesiatan, ekapilon, ekesisianakinan...',
  'search.maxRate': 'Ebeit lo epucit osaawa',
  'search.availableOnly': 'Lu ejaas kwana',
  'settings.title': 'Aibwaikinet',
  'settings.language': 'Aŋajep',
  'settings.languageDesc': 'Koseu aŋajep na ikoto ijo aitwasam.',
  'settings.sound': 'Eporoto lo aisisiit',
  'settings.soundDesc': 'Kora eporoto arai edoluni akiror arai eswam lo itetet.',
  'settings.testSound': 'Kotema eporoto',
  'settings.tutorials': 'Aisisianakinet',
  'settings.replayIntro': 'Kiŋolik bobo ageunet',
  'settings.permissions': 'Acamakineta nu esim',
  'profile.verification': 'Aitogogong ID',
  'profile.reportBlock': 'Kilipokin arai itukok ikeswakak',
  'profile.referrals': 'Aiyau lu ice',
  'profile.support': 'Aingarakinet keda aomom',
  'profile.settings': 'Aibwaikinet',
  'common.skipAll': 'Kiwor aisisianakineta kere',
  'common.gotIt': 'Ajeni',
  'common.next': 'Lo itupit',
  'common.back': 'Kau',
  'common.getStarted': 'Kogeuna kwana',
  'common.ownAccount': 'Na erai akaunt kon',
  'common.blocked': 'Etukokitai',
  'common.verified': 'ID etogogongitai',
};

const XOG: Dict = {
  'nav.home': 'Eka',
  'nav.search': 'Noonya',
  'nav.chat': 'Obubaka',
  'nav.alerts': 'Okumanyisibwa',
  'nav.profile': 'Ebikukwataku',
  'home.findHelp': 'Noonya abakozi abeesigwa hampi',
  'home.openJobs': 'Emirimu egiri hampi',
  'home.quickFilters': 'Eby’okulonda amangu',
  'home.urgency': 'Obwangu',
  'home.distance': 'Obuwanvu',
  'home.all': 'Byonabyona',
  'home.urgent': 'Bwa mangu',
  'home.thisWeek': 'Sande eno',
  'home.flexible': 'Teri bwangu',
  'home.anyDistance': 'Obuwanvu bwona',
  'home.postJob': 'Taaku omulimu',
  'home.goingRates': 'Emihendo egiri mu Uganda',
  'home.verifyBannerTitle': 'Kakasa ID yo okufuna emirimu',
  'home.verifyBannerDesc': 'Taaku National ID yo ng’otandikire okufuna emirimu oba okuggyayo sente.',
  'home.verifyNow': 'Kakasa ID',
  'search.title': 'Noonya abakozi b’omukitundu',
  'search.placeholder': 'Noonya fundi, muyonja, mufumbi, musomesa...',
  'search.maxRate': 'Omuhendo ku saawa',
  'search.availableOnly': 'Abaliho buti',
  'settings.title': 'Entegeka',
  'settings.language': 'Olulimi',
  'settings.languageDesc': 'Londa olulimi lw’oyagala okukozesa.',
  'settings.sound': 'Eddoboozi ly’obubaka',
  'settings.soundDesc': 'Kuba akade nga wafunye obubaka oba omulimu omupya.',
  'settings.testSound': 'Gezesa eddoboozi',
  'settings.tutorials': 'Endagiriro y’okukozesa',
  'settings.replayIntro': 'Ddamu olabe ebyanjula',
  'settings.permissions': 'Olukusa ku ssimu',
  'profile.verification': 'Okukakasa ID',
  'profile.reportBlock': 'Loopa oba zibira abakozi',
  'profile.referrals': 'Okuyita abandi',
  'profile.support': 'Obuyambi n’ebirowoozo',
  'profile.settings': 'Entegeka',
  'common.skipAll': 'Buuka endagiriro zonna',
  'common.gotIt': 'Ntegeire',
  'common.next': 'Ekiddaku',
  'common.back': 'Enyuma',
  'common.getStarted': 'Tandika buti',
  'common.ownAccount': 'Eno akaunta yo',
  'common.blocked': 'Azibiibwa',
  'common.verified': 'ID ekakasibwa',
};

const DICTIONARIES: Record<LanguageCode, Dict> = {
  en: EN,
  lg: LG,
  nyn: NYN,
  teo: TEO,
  xog: XOG,
};

export function t(key: TranslationKey, lang: LanguageCode = 'en'): string {
  return DICTIONARIES[lang]?.[key] ?? EN[key] ?? key;
}
