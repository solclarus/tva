import type { EarthId } from "./works.ts";

// Characters who crossed onto another Earth on screen, and the work where
// they did: one line per Earth they went to. Compiled by hand: a work being set on several Earths
// doesn't mean everyone in it travelled between them. Left out until it's
// clear where someone went: Deadpool & Wolverine (the TVA and the Void, not
// another Earth) and Avengers: Doomsday (not out yet).
export interface Crossing {
  character: string;
  to: EarthId;
  work: string;
}

export const CROSSINGS: Crossing[] = [
  // Brought to the MCU's Earth by Strange's spell.
  { character: "peter-parker-raimi", to: "616", work: "spider-man-no-way-home" },
  { character: "norman-osborn", to: "616", work: "spider-man-no-way-home" },
  { character: "otto-octavius", to: "616", work: "spider-man-no-way-home" },
  { character: "peter-parker-webb", to: "616", work: "spider-man-no-way-home" },
  { character: "max-dillon", to: "616", work: "spider-man-no-way-home" },
  { character: "flint-marko", to: "616", work: "spider-man-no-way-home" },
  { character: "curt-connors", to: "616", work: "spider-man-no-way-home" },
  // Falls through the multiverse with America Chavez, to Earth-838.
  { character: "stephen-strange", to: "838", work: "doctor-strange-multiverse-of-madness" },
  // Arrested by the TVA, where he stays to the end.
  { character: "loki", to: "tva", work: "loki-s1" },
  // Sent to Morbius's Earth when No Way Home's spell ends.
  { character: "adrian-toomes", to: "688", work: "morbius" },
  // Pulled across in the credits scene.
  { character: "eddie-brock", to: "616", work: "venom-let-there-be-carnage" },
  // Drawn to Miles' Earth by the collider.
  { character: "gwen-stacy-65", to: "1610", work: "spider-man-into-the-spider-verse" },
  { character: "peter-b-parker", to: "1610", work: "spider-man-into-the-spider-verse" },
  { character: "spider-ham", to: "1610", work: "spider-man-into-the-spider-verse" },
  { character: "peni-parker", to: "1610", work: "spider-man-into-the-spider-verse" },
  { character: "spider-man-noir", to: "1610", work: "spider-man-into-the-spider-verse" },
  // To the Spider-Society's Nueva York, and Miles on to Earth-42.
  { character: "miles-morales", to: "928", work: "spider-man-across-the-spider-verse" },
  { character: "miles-morales", to: "42", work: "spider-man-across-the-spider-verse" },
  { character: "gwen-stacy-65", to: "928", work: "spider-man-across-the-spider-verse" },
  { character: "peter-b-parker", to: "928", work: "spider-man-across-the-spider-verse" },
  { character: "hobie-brown", to: "928", work: "spider-man-across-the-spider-verse" },
  { character: "pavitr-prabhakar", to: "928", work: "spider-man-across-the-spider-verse" },
];
