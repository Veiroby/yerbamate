-- Martín Fierro pre-order campaign. Idempotent: safe to re-run by hand.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "isPreorder" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "preorderKind" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "soldAs" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "nameEn" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "nameLv" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "priceEUR" DECIMAL(10,2);
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "preorderSort" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "preorderCode" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Product_preorderCode_key" ON "Product"("preorderCode");
CREATE INDEX IF NOT EXISTS "Product_isPreorder_idx" ON "Product"("isPreorder");
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "isPreorder" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS "PreorderCampaign" (
  "id" TEXT NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "shippingEstimateLv" TEXT NOT NULL,
  "shippingEstimateEn" TEXT NOT NULL,
  "hideAfterEnd" BOOLEAN NOT NULL DEFAULT false,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PreorderCampaign_pkey" PRIMARY KEY ("id")
);
INSERT INTO "PreorderCampaign" ("id", "endsAt", "shippingEstimateLv", "shippingEstimateEn", "hideAfterEnd", "updatedAt")
VALUES ('default', '2027-01-31T21:59:59.000Z', $po$Pasūtījumi tiek nosūtīti pēc kampaņas beigām.$po$, $po$Orders ship after the campaign ends.$po$, false, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_imperial-traful-negro$po$, $po$imperial-traful-negro$po$, $po$Imperial Traful · Melns$po$, $po$Melns krokodila raksta ādas mates trauks ar gravētu alpaka apmali Andu pakāpienu krusta rakstā un alpaka pamatni ar sudraba lodīšu kājiņām.$po$, $po$Black crocodile-texture leather mate gourd with an engraved alpaca rim in the Andean step-cross pattern and an alpaca base on silver ball feet.$po$, $po$Melns krokodila raksta ādas mates trauks ar gravētu alpaka apmali Andu pakāpienu krusta rakstā un alpaka pamatni ar sudraba lodīšu kājiņām.$po$,
  76.20, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Imperial Traful · Black$po$, $po$Imperial Traful · Melns$po$, 76.20, 0, $po$pre-01$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_imperial-traful-negro$po$, p."id", $po$/preorder/imperial-traful-negro.jpg$po$, $po$Imperial Traful · Melns$po$, 0
FROM "Product" p WHERE p."slug" = $po$imperial-traful-negro$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_imperial-traful-negro$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/imperial-traful-negro.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_imperial-perito-moreno-negro$po$, $po$imperial-perito-moreno-negro$po$, $po$Imperial Perito Moreno · Melns$po$, $po$Melns gludas ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.$po$, $po$Black smooth-leather mate gourd with a wide engraved alpaca rim in the step-cross pattern and leather feet.$po$, $po$Melns gludas ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.$po$,
  43.63, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Imperial Perito Moreno · Black$po$, $po$Imperial Perito Moreno · Melns$po$, 43.63, 1, $po$pre-02$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_imperial-perito-moreno-negro$po$, p."id", $po$/preorder/imperial-perito-moreno-negro.jpg$po$, $po$Imperial Perito Moreno · Melns$po$, 0
FROM "Product" p WHERE p."slug" = $po$imperial-perito-moreno-negro$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_imperial-perito-moreno-negro$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/imperial-perito-moreno-negro.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_imperial-cardiel-marron$po$, $po$imperial-cardiel-marron$po$, $po$Imperial Cardiel · Brūns$po$, $po$Brūns krokodila raksta ādas mates trauks ar gravētu alpaka apmali ziedu un medaljonu rakstā un ādas kājiņām.$po$, $po$Brown crocodile-texture leather mate gourd with an engraved alpaca rim in a floral medallion pattern and leather feet.$po$, $po$Brūns krokodila raksta ādas mates trauks ar gravētu alpaka apmali ziedu un medaljonu rakstā un ādas kājiņām.$po$,
  46.54, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Imperial Cardiel · Brown$po$, $po$Imperial Cardiel · Brūns$po$, 46.54, 2, $po$pre-03$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_imperial-cardiel-marron$po$, p."id", $po$/preorder/imperial-cardiel-marron.jpg$po$, $po$Imperial Cardiel · Brūns$po$, 0
FROM "Product" p WHERE p."slug" = $po$imperial-cardiel-marron$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_imperial-cardiel-marron$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/imperial-cardiel-marron.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_imperial-traful-marron$po$, $po$imperial-traful-marron$po$, $po$Imperial Traful · Brūns$po$, $po$Bordo krokodila raksta ādas mates trauks ar greznu gravētu alpaka apmali un alpaka pamatni ar sudraba lodīšu kājiņām.$po$, $po$Burgundy crocodile-texture leather mate gourd with an ornate engraved alpaca rim and an alpaca base on silver ball feet.$po$, $po$Bordo krokodila raksta ādas mates trauks ar greznu gravētu alpaka apmali un alpaka pamatni ar sudraba lodīšu kājiņām.$po$,
  76.20, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Imperial Traful · Brown$po$, $po$Imperial Traful · Brūns$po$, 76.20, 3, $po$pre-04$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_imperial-traful-marron$po$, p."id", $po$/preorder/imperial-traful-marron.jpg$po$, $po$Imperial Traful · Brūns$po$, 0
FROM "Product" p WHERE p."slug" = $po$imperial-traful-marron$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_imperial-traful-marron$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/imperial-traful-marron.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_imperial-cardiel-negro$po$, $po$imperial-cardiel-negro$po$, $po$Imperial Cardiel · Melns$po$, $po$Melns krokodila raksta ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.$po$, $po$Black crocodile-texture leather mate gourd with a wide engraved alpaca rim in the step-cross pattern and leather feet.$po$, $po$Melns krokodila raksta ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.$po$,
  46.54, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Imperial Cardiel · Black$po$, $po$Imperial Cardiel · Melns$po$, 46.54, 4, $po$pre-05$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_imperial-cardiel-negro$po$, p."id", $po$/preorder/imperial-cardiel-negro.jpg$po$, $po$Imperial Cardiel · Melns$po$, 0
FROM "Product" p WHERE p."slug" = $po$imperial-cardiel-negro$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_imperial-cardiel-negro$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/imperial-cardiel-negro.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_imperial-deluxe-marron$po$, $po$imperial-deluxe-marron$po$, $po$Imperial Deluxe · Brūns$po$, $po$Bordo gludas ādas mates trauks no nerūsējošā tērauda ar gludu tērauda apmali, gravētu alpaka joslu ar ovāliem medaljoniem un šūtām ādas kājiņām.$po$, $po$Burgundy smooth-leather stainless-steel mate gourd with a smooth steel rim, an engraved alpaca band with oval medallions and stitched leather feet.$po$, $po$Bordo gludas ādas mates trauks no nerūsējošā tērauda ar gludu tērauda apmali, gravētu alpaka joslu ar ovāliem medaljoniem un šūtām ādas kājiņām.$po$,
  56.42, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Imperial Deluxe · Brown$po$, $po$Imperial Deluxe · Brūns$po$, 56.42, 5, $po$pre-06$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_imperial-deluxe-marron$po$, p."id", $po$/preorder/imperial-deluxe-marron.jpg$po$, $po$Imperial Deluxe · Brūns$po$, 0
FROM "Product" p WHERE p."slug" = $po$imperial-deluxe-marron$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_imperial-deluxe-marron$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/imperial-deluxe-marron.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_imperial-perito-moreno-negro-2$po$, $po$imperial-perito-moreno-negro-2$po$, $po$Imperial Perito Moreno · Melns$po$, $po$Melns ādas mates trauks ar gravētu alpaka apmali pakāpienu krusta rakstā, šūtu ādas pamatni un ādas kājiņām.$po$, $po$Black leather mate gourd with an engraved alpaca rim in the step-cross pattern, a stitched leather base and leather feet.$po$, $po$Melns ādas mates trauks ar gravētu alpaka apmali pakāpienu krusta rakstā, šūtu ādas pamatni un ādas kājiņām.$po$,
  43.63, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Imperial Perito Moreno · Black$po$, $po$Imperial Perito Moreno · Melns$po$, 43.63, 6, $po$pre-07$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_imperial-perito-moreno-negro-2$po$, p."id", $po$/preorder/imperial-perito-moreno-negro-2.jpg$po$, $po$Imperial Perito Moreno · Melns$po$, 0
FROM "Product" p WHERE p."slug" = $po$imperial-perito-moreno-negro-2$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_imperial-perito-moreno-negro-2$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/imperial-perito-moreno-negro-2.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-timbo-cincelado$po$, $po$bombillon-timbo-cincelado$po$, $po$Bombillón Timbo · Gravēts$po$, $po$Alpaka bombiljons ar izliektu bronzas iemutni un gravētu, pītam rakstam līdzīgu kātu.$po$, $po$Alpaca bombilla with a curved bronze mouthpiece and an engraved, braid-like stem.$po$, $po$Alpaka bombiljons ar izliektu bronzas iemutni un gravētu, pītam rakstam līdzīgu kātu.$po$,
  24.43, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$17 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Timbo · Engraved$po$, $po$Bombillón Timbo · Gravēts$po$, 24.43, 7, $po$pre-08$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-timbo-cincelado$po$, p."id", $po$/preorder/bombillon-timbo-cincelado.jpg$po$, $po$Bombillón Timbo · Gravēts$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-timbo-cincelado$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-timbo-cincelado$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-timbo-cincelado.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-timbo-liso$po$, $po$bombillon-timbo-liso$po$, $po$Bombillón Timbo · Gluds$po$, $po$Alpaka bombiljons ar izliektu bronzas iemutni un gludu, taisnu kātu.$po$, $po$Alpaca bombilla with a curved bronze mouthpiece and a smooth, straight stem.$po$, $po$Alpaka bombiljons ar izliektu bronzas iemutni un gludu, taisnu kātu.$po$,
  24.43, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$17 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Timbo · Smooth$po$, $po$Bombillón Timbo · Gluds$po$, 24.43, 8, $po$pre-09$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-timbo-liso$po$, p."id", $po$/preorder/bombillon-timbo-liso.jpg$po$, $po$Bombillón Timbo · Gluds$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-timbo-liso$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-timbo-liso$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-timbo-liso.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-lapacho$po$, $po$bombillon-lapacho$po$, $po$Bombillón Lapacho$po$, $po$Roku darba alpaka bombiljons ar plakanu 'pico rey' iemutni un vītu kātu.$po$, $po$Handcrafted alpaca bombilla with a flat 'pico rey' mouthpiece and a twisted stem.$po$, $po$Roku darba alpaka bombiljons ar plakanu 'pico rey' iemutni un vītu kātu.$po$,
  38.39, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$19 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Lapacho$po$, $po$Bombillón Lapacho$po$, 38.39, 9, $po$pre-10$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-lapacho$po$, p."id", $po$/preorder/bombillon-lapacho.jpg$po$, $po$Bombillón Lapacho$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-lapacho$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-lapacho$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-lapacho.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-sauce$po$, $po$bombillon-sauce$po$, $po$Bombillón Sauce$po$, $po$Roku darba alpaka bombiljons ar izliektu iemutni, vītu kātu un bronzas gredzeniem un lodīti.$po$, $po$Handcrafted alpaca bombilla with a curved mouthpiece, a twisted stem and bronze rings and bead.$po$, $po$Roku darba alpaka bombiljons ar izliektu iemutni, vītu kātu un bronzas gredzeniem un lodīti.$po$,
  34.90, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$19 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Sauce$po$, $po$Bombillón Sauce$po$, 34.90, 10, $po$pre-11$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-sauce$po$, p."id", $po$/preorder/bombillon-sauce.jpg$po$, $po$Bombillón Sauce$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-sauce$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-sauce$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-sauce.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-quebracho$po$, $po$bombillon-quebracho$po$, $po$Bombillón Quebracho$po$, $po$Roku darba alpaka bombiljons ar plakanu bronzas iemutni, vītu kātu un bronzas gredzeniem.$po$, $po$Handcrafted alpaca bombilla with a flat bronze mouthpiece, a twisted stem and bronze rings.$po$, $po$Roku darba alpaka bombiljons ar plakanu bronzas iemutni, vītu kātu un bronzas gredzeniem.$po$,
  34.90, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$19 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Quebracho$po$, $po$Bombillón Quebracho$po$, 34.90, 11, $po$pre-12$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-quebracho$po$, p."id", $po$/preorder/bombillon-quebracho.jpg$po$, $po$Bombillón Quebracho$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-quebracho$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-quebracho$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-quebracho.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-chanar$po$, $po$bombillon-chanar$po$, $po$Bombillón Chañar$po$, $po$Roku darba alpaka bombiljons ar bronzas iemutni, pītu kātu un gravētiem bronzas gredzeniem.$po$, $po$Handcrafted alpaca bombilla with a bronze mouthpiece, a braided stem and engraved bronze rings.$po$, $po$Roku darba alpaka bombiljons ar bronzas iemutni, pītu kātu un gravētiem bronzas gredzeniem.$po$,
  34.90, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$19 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Chañar$po$, $po$Bombillón Chañar$po$, 34.90, 12, $po$pre-13$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-chanar$po$, p."id", $po$/preorder/bombillon-chanar.jpg$po$, $po$Bombillón Chañar$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-chanar$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-chanar$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-chanar.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-pehuen$po$, $po$bombillon-pehuen$po$, $po$Bombillón Pehuén$po$, $po$Roku darba alpaka bombiljons ar izliektu iemutni ar lapu gravējumu un bronzas auklas gredzenu.$po$, $po$Handcrafted alpaca bombilla with a curved, leaf-engraved mouthpiece and a bronze rope collar.$po$, $po$Roku darba alpaka bombiljons ar izliektu iemutni ar lapu gravējumu un bronzas auklas gredzenu.$po$,
  34.90, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$18 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Pehuén$po$, $po$Bombillón Pehuén$po$, 34.90, 13, $po$pre-14$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-pehuen$po$, p."id", $po$/preorder/bombillon-pehuen.jpg$po$, $po$Bombillón Pehuén$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-pehuen$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-pehuen$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-pehuen.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_camionero-traslasierra-marron$po$, $po$camionero-traslasierra-marron$po$, $po$Camionero Traslasierra · Brūns$po$, $po$Bordo šūtas ādas mates trauks ar platu gravētu alpaka apmali ziedu rakstā.$po$, $po$Burgundy stitched-leather mate gourd with a wide engraved alpaca rim in a floral pattern.$po$, $po$Bordo šūtas ādas mates trauks ar platu gravētu alpaka apmali ziedu rakstā.$po$,
  30.25, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Camionero Traslasierra · Brown$po$, $po$Camionero Traslasierra · Brūns$po$, 30.25, 14, $po$pre-15$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_camionero-traslasierra-marron$po$, p."id", $po$/preorder/camionero-traslasierra-marron.jpg$po$, $po$Camionero Traslasierra · Brūns$po$, 0
FROM "Product" p WHERE p."slug" = $po$camionero-traslasierra-marron$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_camionero-traslasierra-marron$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/camionero-traslasierra-marron.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_torpedo-parana-marron$po$, $po$torpedo-parana-marron$po$, $po$Torpedo Paraná · Brūns$po$, $po$Brūns gludas ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali kalnu rakstā.$po$, $po$Brown smooth-leather torpedo-shaped mate gourd with a wavy, engraved alpaca rim in a mountain pattern.$po$, $po$Brūns gludas ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali kalnu rakstā.$po$,
  40.14, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Torpedo Paraná · Brown$po$, $po$Torpedo Paraná · Brūns$po$, 40.14, 15, $po$pre-16$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_torpedo-parana-marron$po$, p."id", $po$/preorder/torpedo-parana-marron.jpg$po$, $po$Torpedo Paraná · Brūns$po$, 0
FROM "Product" p WHERE p."slug" = $po$torpedo-parana-marron$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_torpedo-parana-marron$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/torpedo-parana-marron.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_torpedo-iguazu-marron$po$, $po$torpedo-iguazu-marron$po$, $po$Torpedo Iguazú · Brūns$po$, $po$Brūns krokodila raksta ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali.$po$, $po$Brown crocodile-texture leather torpedo-shaped mate gourd with a wavy, engraved alpaca rim.$po$, $po$Brūns krokodila raksta ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali.$po$,
  43.63, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Torpedo Iguazú · Brown$po$, $po$Torpedo Iguazú · Brūns$po$, 43.63, 16, $po$pre-17$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_torpedo-iguazu-marron$po$, p."id", $po$/preorder/torpedo-iguazu-marron.jpg$po$, $po$Torpedo Iguazú · Brūns$po$, 0
FROM "Product" p WHERE p."slug" = $po$torpedo-iguazu-marron$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_torpedo-iguazu-marron$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/torpedo-iguazu-marron.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_torpedo-iguazu-negro$po$, $po$torpedo-iguazu-negro$po$, $po$Torpedo Iguazú · Melns$po$, $po$Melns krokodila raksta ādas torpedo formas mates trauks ar gravētu alpaka apmali lapu rakstā.$po$, $po$Black crocodile-texture leather torpedo-shaped mate gourd with a leaf-engraved alpaca rim.$po$, $po$Melns krokodila raksta ādas torpedo formas mates trauks ar gravētu alpaka apmali lapu rakstā.$po$,
  43.63, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Torpedo Iguazú · Black$po$, $po$Torpedo Iguazú · Melns$po$, 43.63, 17, $po$pre-18$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_torpedo-iguazu-negro$po$, p."id", $po$/preorder/torpedo-iguazu-negro.jpg$po$, $po$Torpedo Iguazú · Melns$po$, 0
FROM "Product" p WHERE p."slug" = $po$torpedo-iguazu-negro$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_torpedo-iguazu-negro$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/torpedo-iguazu-negro.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_torpedo-parana-negro$po$, $po$torpedo-parana-negro$po$, $po$Torpedo Paraná · Melns$po$, $po$Melns gludas ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali kalnu rakstā.$po$, $po$Black smooth-leather torpedo-shaped mate gourd with a wavy, engraved alpaca rim in a mountain pattern.$po$, $po$Melns gludas ādas torpedo formas mates trauks ar viļņotu, gravētu alpaka apmali kalnu rakstā.$po$,
  40.14, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Torpedo Paraná · Black$po$, $po$Torpedo Paraná · Melns$po$, 40.14, 18, $po$pre-19$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_torpedo-parana-negro$po$, p."id", $po$/preorder/torpedo-parana-negro.jpg$po$, $po$Torpedo Paraná · Melns$po$, 0
FROM "Product" p WHERE p."slug" = $po$torpedo-parana-negro$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_torpedo-parana-negro$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/torpedo-parana-negro.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_imperial-perito-moreno-marron$po$, $po$imperial-perito-moreno-marron$po$, $po$Imperial Perito Moreno · Brūns$po$, $po$Brūns gludas ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.$po$, $po$Brown smooth-leather mate gourd with a wide engraved alpaca rim in the step-cross pattern and leather feet.$po$, $po$Brūns gludas ādas mates trauks ar platu gravētu alpaka apmali pakāpienu krusta rakstā un ādas kājiņām.$po$,
  43.63, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, NULL,
  true, false, false, true, $po$gourd$po$, $po$item$po$, $po$Imperial Perito Moreno · Brown$po$, $po$Imperial Perito Moreno · Brūns$po$, 43.63, 19, $po$pre-20$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_imperial-perito-moreno-marron$po$, p."id", $po$/preorder/imperial-perito-moreno-marron.jpg$po$, $po$Imperial Perito Moreno · Brūns$po$, 0
FROM "Product" p WHERE p."slug" = $po$imperial-perito-moreno-marron$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_imperial-perito-moreno-marron$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/imperial-perito-moreno-marron.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-alerce$po$, $po$bombillon-alerce$po$, $po$Bombillón Alerce$po$, $po$Roku darba alpaka bombiljons ar izliektu bronzas iemutni un pītu kātu.$po$, $po$Handcrafted alpaca bombilla with a curved bronze mouthpiece and a braided stem.$po$, $po$Roku darba alpaka bombiljons ar izliektu bronzas iemutni un pītu kātu.$po$,
  34.90, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$19 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Alerce$po$, $po$Bombillón Alerce$po$, 34.90, 20, $po$pre-21$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-alerce$po$, p."id", $po$/preorder/bombillon-alerce.jpg$po$, $po$Bombillón Alerce$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-alerce$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-alerce$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-alerce.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-ombu$po$, $po$bombillon-ombu$po$, $po$Bombillón Ombú$po$, $po$Roku darba alpaka bombiljons ar nedaudz izliektu sudraba iemutni, pītu kātu un bronzas gredzeniem.$po$, $po$Handcrafted alpaca bombilla with a slightly curved silver mouthpiece, a braided stem and bronze rings.$po$, $po$Roku darba alpaka bombiljons ar nedaudz izliektu sudraba iemutni, pītu kātu un bronzas gredzeniem.$po$,
  25.01, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$16 cm x 1 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Ombú$po$, $po$Bombillón Ombú$po$, 25.01, 21, $po$pre-22$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-ombu$po$, p."id", $po$/preorder/bombillon-ombu.jpg$po$, $po$Bombillón Ombú$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-ombu$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-ombu$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-ombu.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_bombillon-lahuan$po$, $po$bombillon-lahuan$po$, $po$Bombillón Lahuán$po$, $po$Roku darba alpaka bombiljons ar plakanu bronzas iemutni un kātu, kas aptīts ar krustenisku bronzas stiepli.$po$, $po$Handcrafted alpaca bombilla with a flat bronze mouthpiece and a stem wrapped in crossed bronze wire.$po$, $po$Roku darba alpaka bombiljons ar plakanu bronzas iemutni un kātu, kas aptīts ar krustenisku bronzas stiepli.$po$,
  34.90, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$16 cm x 0,9 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Bombillón Lahuán$po$, $po$Bombillón Lahuán$po$, 34.90, 22, $po$pre-23$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_bombillon-lahuan$po$, p."id", $po$/preorder/bombillon-lahuan.jpg$po$, $po$Bombillón Lahuán$po$, 0
FROM "Product" p WHERE p."slug" = $po$bombillon-lahuan$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_bombillon-lahuan$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/bombillon-lahuan.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_pico-loro-acero-clasica$po$, $po$pico-loro-acero-clasica$po$, $po$Pico Loro Acero Clásica$po$, $po$Klasisks nerūsējošā tērauda bombiljons ar izliektu "pico de loro" iemutni.$po$, $po$Classic stainless-steel bombilla with a curved "pico de loro" (parrot-beak) mouthpiece.$po$, $po$Klasisks nerūsējošā tērauda bombiljons ar izliektu "pico de loro" iemutni.$po$,
  4.07, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$19 o 16 cm x 0,8 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Pico Loro Acero Clásica$po$, $po$Pico Loro Acero Clásica$po$, 4.07, 23, $po$pre-24$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_pico-loro-acero-clasica$po$, p."id", $po$/preorder/pico-loro-acero-clasica.jpg$po$, $po$Pico Loro Acero Clásica$po$, 0
FROM "Product" p WHERE p."slug" = $po$pico-loro-acero-clasica$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_pico-loro-acero-clasica$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/pico-loro-acero-clasica.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_pico-loro-acero-cincelado$po$, $po$pico-loro-acero-cincelado$po$, $po$Pico Loro Acero Cincelado$po$, $po$Nerūsējošā tērauda bombiljons ar izliektu iemutni un gravētu (kaltu) kātu.$po$, $po$Stainless-steel bombilla with a curved mouthpiece and an engraved (chased) stem.$po$, $po$Nerūsējošā tērauda bombiljons ar izliektu iemutni un gravētu (kaltu) kātu.$po$,
  4.07, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$19 o 16 cm x 0,8 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Pico Loro Acero Cincelado$po$, $po$Pico Loro Acero Cincelado$po$, 4.07, 24, $po$pre-25$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_pico-loro-acero-cincelado$po$, p."id", $po$/preorder/pico-loro-acero-cincelado.jpg$po$, $po$Pico Loro Acero Cincelado$po$, 0
FROM "Product" p WHERE p."slug" = $po$pico-loro-acero-cincelado$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_pico-loro-acero-cincelado$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/pico-loro-acero-cincelado.jpg$po$));
INSERT INTO "Product" ("id", "slug", "name", "description", "descriptionEn", "descriptionLv", "price", "currency", "brand", "origin", "weight", "active", "archived", "isDraft", "isPreorder", "preorderKind", "soldAs", "nameEn", "nameLv", "priceEUR", "preorderSort", "preorderCode", "createdAt", "updatedAt")
VALUES (
  $po$preorder_pico-loro-pico-dorado$po$, $po$pico-loro-pico-dorado$po$, $po$Pico Loro con Pico Dorado$po$, $po$Nerūsējošā tērauda bombiljons ar izliektu bronzas (zelta tonī) iemutni.$po$, $po$Stainless-steel bombilla with a curved bronze (gold-tone) mouthpiece.$po$, $po$Nerūsējošā tērauda bombiljons ar izliektu bronzas (zelta tonī) iemutni.$po$,
  4.42, 'EUR', $po$Martín Fierro$po$, $po$Argentina$po$, $po$19 cm x 0,8 cm$po$,
  true, false, false, true, $po$bombilla$po$, $po$piece$po$, $po$Pico Loro con Pico Dorado$po$, $po$Pico Loro con Pico Dorado$po$, 4.42, 25, $po$pre-26$po$, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
INSERT INTO "ProductImage" ("id", "productId", "url", "altText", "position")
SELECT $po$preorder_img_pico-loro-pico-dorado$po$, p."id", $po$/preorder/pico-loro-pico-dorado.jpg$po$, $po$Pico Loro con Pico Dorado$po$, 0
FROM "Product" p WHERE p."slug" = $po$pico-loro-pico-dorado$po$
AND NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i."id" = $po$preorder_img_pico-loro-pico-dorado$po$ OR (i."productId" = p."id" AND i."url" = $po$/preorder/pico-loro-pico-dorado.jpg$po$));
