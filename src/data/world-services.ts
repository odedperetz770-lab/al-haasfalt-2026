/**
 * Flagship services per wing (Oded, 27.12.2026). The order is his and is the same everywhere it is shown:
 *   אספלט שטח: lecture, CV, crossroads, business database, interview prep, jobs.
 *   documents (quiet since 1.1.2027): small claim, defense, driver shield, GoReady, contract check, documents.
 * Texts and photos come from src/data/home-v2.ts (already on the site), nothing new is written here.
 */
import { ALL_SERVICES, SLIDES, type World } from "./home-v2.ts";

export interface WorldCard {
  href: string;
  title: string;
  line: string;
  img: string;
  alt: string;
}

export const FLAGSHIP_HREFS: Record<World, string[]> = {
  field: [
    "/services/lectures/",
    "/services/cv/",
    "/services/right-timing/",
    "/database/",
    "/tools/interview-questions/",
    "/shetach/jobs/",
  ],
  legal: [
    "/services/small-claim-filing/",
    "/services/statement-of-defense/",
    "/services/driver-shield/",
    "/goready/",
    "/services/before-you-sign/",
    "/documents/",
  ],
};

export function flagshipCards(world: World): WorldCard[] {
  return FLAGSHIP_HREFS[world].map((href) => {
    const s = ALL_SERVICES.find((x) => x.href === href);
    if (!s) throw new Error(`world-services: unknown flagship ${href}`);
    const slide = SLIDES[world].find((x) => x.href === href);
    return {
      href,
      title: s.title,
      line: s.line,
      img: slide ? slide.img800 : s.image.src,
      alt: slide ? slide.alt : s.image.alt,
    };
  });
}
