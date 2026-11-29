-- Lot 31 (R-96) : 5 points au lieu de 10 pour la coupe homme et la coupe & taille de barbe (20 passages pour une coupe
-- offerte au lieu de 10). Les points déjà gagnés restent acquis : un gain est écrit une fois, au barème du jour.
UPDATE "service" SET "loyalty_points" = 5 WHERE "id" IN (
  '00000000-0000-4000-8000-000000000b01',
  '00000000-0000-4000-8000-000000000b02'
);
