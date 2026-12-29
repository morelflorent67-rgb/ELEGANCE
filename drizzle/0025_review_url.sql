-- Lien « Laisser un avis » (R-64, D-144). La migration 0008 le posait par un UPDATE, sans effet sur une base neuve (la
-- ligne des réglages n'existait pas encore) : celle du serveur n'en a jamais eu, donc aucune invitation n'est partie.
UPDATE "salon_settings" SET "review_url" = 'https://g.page/r/CV_HUH2O58tMEAE/review' WHERE "review_url" IS NULL;
