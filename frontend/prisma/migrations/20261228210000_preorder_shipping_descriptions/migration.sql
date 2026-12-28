-- Enrich Martin Fierro pre-order descriptions with the Argentina / 14 February shipping notice.
-- Updates copy only. Does not change price, priceEUR, or any other commercial fields.
UPDATE "PreorderCampaign"
SET "shippingEstimateLv" = $po$Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "shippingEstimateEn" = $po$Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'default';

UPDATE "Product"
SET "description" = $po$Melns krokodila raksta ādas mates trauks ar gravētu alpaka apmali Andu pakāpienu krusta rakstā un alpaka pamatni ar sudraba lodīšu kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Melns krokodila raksta ādas mates trauks ar gravētu alpaka apmali Andu pakāpienu krusta rakstā un alpaka pamatni ar sudraba lodīšu kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Black crocodile-texture leather mate gourd with an engraved alpaca rim in the Andean step-cross pattern and an alpaca base on silver ball feet.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-01' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Melns gludas ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Melns gludas ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Black smooth-leather mate gourd with a wide engraved alpaca rim in the step-cross pattern and leather feet.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-02' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Brūns krokodila raksta ādas mates trauks ar gravētu alpaka apmali ziedu un medaljonu rakstā un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Brūns krokodila raksta ādas mates trauks ar gravētu alpaka apmali ziedu un medaljonu rakstā un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Brown crocodile-texture leather mate gourd with an engraved alpaca rim in a floral medallion pattern and leather feet.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-03' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Bordo krokodila raksta ādas mates trauks ar greznu gravētu alpaka apmali un alpaka pamatni ar sudraba lodīšu kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Bordo krokodila raksta ādas mates trauks ar greznu gravētu alpaka apmali un alpaka pamatni ar sudraba lodīšu kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Burgundy crocodile-texture leather mate gourd with an ornate engraved alpaca rim and an alpaca base on silver ball feet.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-04' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Melns krokodila raksta ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Melns krokodila raksta ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Black crocodile-texture leather mate gourd with a wide engraved alpaca rim in the step-cross pattern and leather feet.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-05' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Bordo gludas ādas mates trauks no nerūsējošā tērauda ar gludu tērauda apmali, gravētu alpaka joslu ar ovāliem medaljoniem un šūtām ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Bordo gludas ādas mates trauks no nerūsējošā tērauda ar gludu tērauda apmali, gravētu alpaka joslu ar ovāliem medaljoniem un šūtām ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Burgundy smooth-leather stainless-steel mate gourd with a smooth steel rim, an engraved alpaca band with oval medallions and stitched leather feet.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-06' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Melns ādas mates trauks ar gravētu alpaka apmali pakāpienu krusta rakstā, šūtu ādas pamatni un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Melns ādas mates trauks ar gravētu alpaka apmali pakāpienu krusta rakstā, šūtu ādas pamatni un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Black leather mate gourd with an engraved alpaca rim in the step-cross pattern, a stitched leather base and leather feet.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-07' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Alpaka bombiljons ar izliektu bronzas iemutni un gravētu, pītam rakstam līdzīgu kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Alpaka bombiljons ar izliektu bronzas iemutni un gravētu, pītam rakstam līdzīgu kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Alpaca bombilla with a curved bronze mouthpiece and an engraved, braid-like stem.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-08' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Alpaka bombiljons ar izliektu bronzas iemutni un gludu, taisnu kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Alpaka bombiljons ar izliektu bronzas iemutni un gludu, taisnu kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Alpaca bombilla with a curved bronze mouthpiece and a smooth, straight stem.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-09' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Roku darba alpaka bombiljons ar plakanu 'pico rey' iemutni un vītu kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Roku darba alpaka bombiljons ar plakanu 'pico rey' iemutni un vītu kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Handcrafted alpaca bombilla with a flat 'pico rey' mouthpiece and a twisted stem.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-10' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Roku darba alpaka bombiljons ar izliektu iemutni, vītu kātu un bronzas gredzeniem un lodīti.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Roku darba alpaka bombiljons ar izliektu iemutni, vītu kātu un bronzas gredzeniem un lodīti.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Handcrafted alpaca bombilla with a curved mouthpiece, a twisted stem and bronze rings and bead.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-11' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Roku darba alpaka bombiljons ar plakanu bronzas iemutni, vītu kātu un bronzas gredzeniem.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Roku darba alpaka bombiljons ar plakanu bronzas iemutni, vītu kātu un bronzas gredzeniem.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Handcrafted alpaca bombilla with a flat bronze mouthpiece, a twisted stem and bronze rings.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-12' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Roku darba alpaka bombiljons ar bronzas iemutni, pītu kātu un gravētiem bronzas gredzeniem.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Roku darba alpaka bombiljons ar bronzas iemutni, pītu kātu un gravētiem bronzas gredzeniem.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Handcrafted alpaca bombilla with a bronze mouthpiece, a braided stem and engraved bronze rings.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-13' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Roku darba alpaka bombiljons ar izliektu iemutni ar lapu gravējumu un bronzas auklas gredzenu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Roku darba alpaka bombiljons ar izliektu iemutni ar lapu gravējumu un bronzas auklas gredzenu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Handcrafted alpaca bombilla with a curved, leaf-engraved mouthpiece and a bronze rope collar.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-14' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Bordo šūtas ādas mates trauks ar platu gravētu alpaka apmali ziedu rakstā.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Bordo šūtas ādas mates trauks ar platu gravētu alpaka apmali ziedu rakstā.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Burgundy stitched-leather mate gourd with a wide engraved alpaca rim in a floral pattern.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-15' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Brūns gludas ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali kalnu rakstā.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Brūns gludas ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali kalnu rakstā.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Brown smooth-leather torpedo-shaped mate gourd with a wavy, engraved alpaca rim in a mountain pattern.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-16' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Brūns krokodila raksta ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Brūns krokodila raksta ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Brown crocodile-texture leather torpedo-shaped mate gourd with a wavy, engraved alpaca rim.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-17' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Melns krokodila raksta ādas torpedo formas mates trauks ar gravētu alpaka apmali lapu rakstā.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Melns krokodila raksta ādas torpedo formas mates trauks ar gravētu alpaka apmali lapu rakstā.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Black crocodile-texture leather torpedo-shaped mate gourd with a leaf-engraved alpaca rim.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-18' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Melns gludas ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali kalnu rakstā.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Melns gludas ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali kalnu rakstā.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Black smooth-leather torpedo-shaped mate gourd with a wavy, engraved alpaca rim in a mountain pattern.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-19' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Brūns gludas ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionLv" = $po$Brūns gludas ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.$po$,
    "descriptionEn" = $po$Brown smooth-leather mate gourd with a wide engraved alpaca rim in the step-cross pattern and leather feet.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-20' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Roku darba alpaka bombiljons ar izliektu bronzas iemutni un pītu kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Roku darba alpaka bombiljons ar izliektu bronzas iemutni un pītu kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Handcrafted alpaca bombilla with a curved bronze mouthpiece and a braided stem.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-21' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Roku darba alpaka bombiljons ar nedaudz izliektu sudraba iemutni, pītu kātu un bronzas gredzeniem.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Roku darba alpaka bombiljons ar nedaudz izliektu sudraba iemutni, pītu kātu un bronzas gredzeniem.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Handcrafted alpaca bombilla with a slightly curved silver mouthpiece, a braided stem and bronze rings.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-22' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Roku darba alpaka bombiljons ar plakanu bronzas iemutni un kātu, kas aptīts ar krustenisku bronzas stiepli.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Roku darba alpaka bombiljons ar plakanu bronzas iemutni un kātu, kas aptīts ar krustenisku bronzas stiepli.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Handcrafted alpaca bombilla with a flat bronze mouthpiece and a stem wrapped in crossed bronze wire.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-23' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Klasisks nerūsējošā tērauda bombiljons ar izliektu "pico de loro" iemutni.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Klasisks nerūsējošā tērauda bombiljons ar izliektu "pico de loro" iemutni.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Classic stainless-steel bombilla with a curved "pico de loro" (parrot-beak) mouthpiece.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-24' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Nerūsējošā tērauda bombiljons ar izliektu iemutni un gravētu (kaltu) kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Nerūsējošā tērauda bombiljons ar izliektu iemutni un gravētu (kaltu) kātu.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Stainless-steel bombilla with a curved mouthpiece and an engraved (chased) stem.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-25' AND "isPreorder" = true;
UPDATE "Product"
SET "description" = $po$Nerūsējošā tērauda bombiljons ar izliektu bronzas (zelta tonī) iemutni.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionLv" = $po$Nerūsējošā tērauda bombiljons ar izliektu bronzas (zelta tonī) iemutni.

Speciālais priekšpasūtījums no Argentīnas. Preces ieradīsies februārī — plānotā izsūtīšana 14. februārī.

Cena par 1 gab.$po$,
    "descriptionEn" = $po$Stainless-steel bombilla with a curved bronze (gold-tone) mouthpiece.

Special pre-order arriving from Argentina. Items arrive in February — estimated shipping date: February 14.

Price per piece$po$,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "preorderCode" = 'pre-26' AND "isPreorder" = true;
