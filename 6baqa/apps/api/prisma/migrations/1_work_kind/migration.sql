-- AddColumn: top-level project kind ("tools" | "games")
ALTER TABLE "Work" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'tools';
