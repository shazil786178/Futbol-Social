import { CLUB_ROOMS } from "@/lib/club-rooms";
import { APP_ID_PLACEHOLDER, SITE_NAME, SITE_URL, STORE_LINKS, absoluteUrl } from "./site";

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: absoluteUrl("/icons/icon-512.png"),
        description:
          "Independent football fan app for live match chat, predictions, and clips.",
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      mobileApplicationSchema(),
    ],
  };
}

export function mobileApplicationSchema() {
  const schema: Record<string, unknown> = {
    "@type": "MobileApplication",
    name: SITE_NAME,
    applicationCategory: "SportsApplication",
    operatingSystem: "WEB, ANDROID, IOS",
    installUrl: absoluteUrl("/"),
    identifier: APP_ID_PLACEHOLDER,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
  const downloads = [STORE_LINKS.appStore, STORE_LINKS.playStore].filter(Boolean);
  if (downloads.length) schema.downloadUrl = downloads;
  return schema;
}

export function sportsEventSchema(match: {
  id: string;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: string;
  competitionName: string;
  venue: string;
  status: string;
  homeScore: number | null;
  awayScore: number | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${match.homeTeam} vs ${match.awayTeam}`,
    sport: "Soccer",
    url: absoluteUrl(`/matches/${match.id}`),
    startDate: match.kickoffAt,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: match.venue || match.competitionName,
    },
    homeTeam: { "@type": "SportsTeam", name: match.homeTeam },
    awayTeam: { "@type": "SportsTeam", name: match.awayTeam },
    competitor: [
      { "@type": "SportsTeam", name: match.homeTeam },
      { "@type": "SportsTeam", name: match.awayTeam },
    ],
    organizer: { "@type": "Organization", name: match.competitionName },
    description: `Live chat, predictions, and clips for ${match.homeTeam} vs ${match.awayTeam} in the ${match.competitionName}.`,
  };
}

export function clubRoomPaths() {
  return CLUB_ROOMS.map((room) => `/rooms/${room.slug}`);
}
