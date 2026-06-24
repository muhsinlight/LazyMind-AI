ALTER TABLE "user_category_weights" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "user_category_weights_global_category_unique" ON "user_category_weights" USING btree ("category") WHERE user_id IS NULL;--> statement-breakpoint
INSERT INTO "user_category_weights" ("user_id", "category", "weight") VALUES
(NULL, 'development', 1.0),
(NULL, 'geliştirme', 1.0),
(NULL, 'coding', 1.0),
(NULL, 'design', 0.9),
(NULL, 'tasarım', 0.9),
(NULL, 'research', 0.8),
(NULL, 'araştırma', 0.8),
(NULL, 'communication', 0.5),
(NULL, 'iletişim', 0.5),
(NULL, 'meeting', 0.4),
(NULL, 'toplantı', 0.4),
(NULL, 'browsing', 0.2),
(NULL, 'gezinme', 0.2),
(NULL, 'social_media', -0.5),
(NULL, 'sosyal_medya', -0.5),
(NULL, 'entertainment', -0.8),
(NULL, 'eğlence', -0.8),
(NULL, 'gaming', -1.0),
(NULL, 'oyun', -1.0)
ON CONFLICT ("category") WHERE user_id IS NULL DO UPDATE SET "weight" = EXCLUDED.weight;