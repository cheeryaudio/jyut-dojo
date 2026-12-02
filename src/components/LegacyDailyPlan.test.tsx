import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { createReviewCard, scheduleReview } from "../lib/srs/fsrs";
import type { ReviewCard } from "../types/domain";
import { LegacyDailyPlan } from "./LegacyDailyPlan";

const now = new Date("2026-01-02T12:00:00Z");
let cards: ReviewCard[];
vi.mock("../stores/learningPlanStore", () => ({
  useLearningPlanStore: () => ({ goal: "daily", dailyMinutes: 10, createdAt: now.toISOString() }),
}));
vi.mock("../stores/reviewStore", () => ({
  useReviewStore: (select: (state: { cards: ReviewCard[] }) => unknown) => select({ cards }),
}));

const renderPlan = () => renderToStaticMarkup(<StaticRouter location="/"><LegacyDailyPlan /></StaticRouter>);
afterEach(() => vi.restoreAllMocks());

it("explains why the word-card queue is due, links to it, and drops it after recall", () => {
  vi.spyOn(Date, "now").mockReturnValue(now.getTime());
  const due = createReviewCard("nei5", now);
  const future = createReviewCard("hou2", new Date(now.getTime() + 60_000));
  cards = [due, future];

  const before = renderPlan();
  expect.soft(before).toContain("1 張卡而家最適合回想");
  expect.soft(before).toContain('href="/review?tab=legacy"');

  cards = [scheduleReview(due, "good", now), future];
  const after = renderPlan();
  expect(after).not.toContain("先清到期卡");
  expect(after).not.toContain('href="/review?tab=legacy"');
  expect(after).toContain('href="/diagnostic"');
});
