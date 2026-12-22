-- Site statistics (admin «Статистика»): page views and actions, no personal data.
CREATE TABLE "VisitEvent" (
    "id" BIGSERIAL NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitor" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "locale" TEXT,
    "label" TEXT,
    "referrer" TEXT,
    "country" TEXT,
    "device" TEXT,

    CONSTRAINT "VisitEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VisitEvent_at_idx" ON "VisitEvent"("at");
CREATE INDEX "VisitEvent_kind_at_idx" ON "VisitEvent"("kind", "at");
