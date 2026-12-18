export const BOOKING_URL = "https://cal.com/17hands";
/** Founding offer on /bio-pages. Raise the price once the founding spots are taken. */
export const BIO_PAGE_PRICE = "$200";
export const BIO_PAGE_FOUNDING_SPOTS = 5;
/**
 * Umami Cloud website ID (Settings > Websites in cloud.umami.is). Empty turns analytics off
 * everywhere: no script is emitted and the privacy policy leaves the Umami section out.
 */
export const UMAMI_WEBSITE_ID = "0cb9a244-8dfc-49bd-ba79-5642332fd5f4";
export const CONTACT_EMAIL = "info@17hands.ai";
export const LINKEDIN_PROFILE_URL = "https://www.linkedin.com/in/anastasia-blodgett";
export const LINKEDIN_COMPANY_URL = "https://www.linkedin.com/company/143977946/";
export const INSTAGRAM_URL = "https://www.instagram.com/17hands.ai/";
/** How many questions the home page shows; schema.ts marks up the same slice as FAQPage. */
export const HOME_FAQ_COUNT = 5;

/**
 * Where the work happens: in person around Greater Sacramento, remote everywhere else in the US.
 * Page copy, structured data and llms.txt all read this list, so add or remove a city only here.
 */
const LOCAL_REGION = "Greater Sacramento";
const LOCAL_CITIES = ["Folsom", "El Dorado Hills", "Roseville", "Rocklin", "Rancho Cordova"];

/** Joins the cities the way a sentence in that language would. City names stay in Latin script. */
const cityList = (and: string) => `${LOCAL_CITIES.slice(0, -1).join(", ")} ${and} ${LOCAL_CITIES.at(-1)}`;
export const LOCAL_AREA = { en: `${LOCAL_REGION}, including ${cityList("and")}`, ruCities: cityList("и"), esCities: cityList("y") };

/** schema.org areaServed: the local cities first, then the whole country for remote work. */
export const AREA_SERVED = [
  ...LOCAL_CITIES.map((name) => ({ "@type": "City", name, containedInPlace: { "@type": "State", name: "California" } })),
  { "@type": "AdministrativeArea", name: `${LOCAL_REGION}, California` },
  { "@type": "Country", name: "United States" },
];
