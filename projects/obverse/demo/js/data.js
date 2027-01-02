/* Obverse: the talent shown on the homepage. Everyone here is invented; the photos are stock (see assets/img/CREDITS.md).
   The picture for each person is assets/img/<id in lower case>.webp, 800 by 1000. */
(function (root) {
  "use strict";
  const TALENT = [
    { id: "OB-2041", name: "Ines Varga", does: ["model"], height: "176 cm / 5′9″", shoe: "EU 39", hair: "Dark brown, short", base: "Lisbon", skills: "Editorial, beauty, contemporary dance", alt: "Woman with short slicked-back hair and a dark crew-neck top, facing the camera" },
    { id: "OB-2058", name: "Teo Marchetti", does: ["model", "actor"], height: "185 cm / 6′1″", shoe: "EU 44", hair: "Brown, short, beard", base: "Milan", skills: "Menswear, drama, horse riding", alt: "Man with a short beard in a heavy knitted jumper, against black" },
    { id: "OB-2063", name: "Adaeze Cole", does: ["model"], height: "179 cm / 5′10″", shoe: "EU 40", hair: "Black, cropped", base: "London", skills: "Runway, jewellery, hand work", alt: "Woman with cropped hair, a white collar and a patterned jumper, chin resting near her hand" },
    { id: "OB-2077", name: "Kit Navarro", does: ["actor"], height: "180 cm / 5′11″", shoe: "EU 43", hair: "Black, short", base: "Los Angeles", skills: "Comedy, commercials, improv", alt: "Smiling man with short dark hair and a white V-neck T-shirt" },
    { id: "OB-2084", name: "Liv Sorensen", does: ["model"], height: "174 cm / 5′8″", shoe: "EU 38", hair: "Brown, long", base: "Copenhagen", skills: "Campaign, swimwear, surfing", alt: "Woman with long brown hair looking over her shoulder in daylight" },
    { id: "OB-2092", name: "Graham Pell", does: ["actor"], height: "183 cm / 6′0″", shoe: "EU 45", hair: "Shaved, grey beard", base: "Toronto", skills: "Film, voice-over, stage", alt: "Older man with a grey beard and dark-rimmed glasses, smiling" },
    { id: "OB-2106", name: "Helen Ashby", does: ["model", "actor"], height: "170 cm / 5′7″", shoe: "EU 38", hair: "Blonde, mid-length", base: "New York", skills: "Lifestyle, television, piano", alt: "Woman with mid-length blonde hair smiling outdoors" },
    { id: "OB-2119", name: "Jonas Wilde", does: ["model"], height: "188 cm / 6′2″", shoe: "EU 45", hair: "Light brown, wavy", base: "Berlin", skills: "Denim, fragrance, skateboarding", alt: "Young man with wavy hair and a white T-shirt against a pale wall" }
  ];
  if (typeof module !== "undefined" && module.exports) module.exports = { TALENT };
  else root.TALENT = TALENT;
})(typeof window !== "undefined" ? window : globalThis);
