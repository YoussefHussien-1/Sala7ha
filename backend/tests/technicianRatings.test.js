const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Review = require("../models/Review");
const {
  roundRating,
  getRatingSummaries,
  getRatingSummary,
  withRatingSummaries,
} = require("../utils/technicianRatings");

const originalAggregate = Review.aggregate;
test.afterEach(() => {
  Review.aggregate = originalAggregate;
});

const newId = () => new mongoose.Types.ObjectId();

test("average ratings are rounded to one decimal place", () => {
  assert.equal(roundRating(4.333333), 4.3);
  assert.equal(roundRating(4.25), 4.3);
  assert.equal(roundRating(4.75), 4.8);
  assert.equal(roundRating(5), 5);
});

test("rating summaries are computed in one query with IDs cast to ObjectIds", async () => {
  const first = newId();
  const second = newId();
  let pipeline;
  let calls = 0;
  Review.aggregate = async (stages) => {
    calls += 1;
    pipeline = stages;
    return [{ _id: first, averageRating: 13 / 3, reviewCount: 3 }];
  };

  const summaries = await getRatingSummaries([String(first), first, String(second), "not-an-id"]);

  assert.equal(calls, 1);
  const matchedIds = pipeline[0].$match.technicianId.$in;
  assert.equal(matchedIds.length, 2, "duplicate and invalid IDs are dropped");
  assert.ok(matchedIds.every((id) => id instanceof mongoose.Types.ObjectId));
  assert.deepEqual(pipeline[1].$group, {
    _id: "$technicianId",
    averageRating: { $avg: "$rating" },
    reviewCount: { $sum: 1 },
  });
  assert.deepEqual(summaries.get(String(first)), { averageRating: 4.3, reviewCount: 3 });
  assert.equal(summaries.has(String(second)), false);
});

test("no query runs when there are no technician IDs", async () => {
  let called = false;
  Review.aggregate = async () => {
    called = true;
    return [];
  };

  assert.equal((await getRatingSummaries([])).size, 0);
  assert.equal((await getRatingSummaries(["not-an-id"])).size, 0);
  assert.equal(called, false);
});

test("an unreviewed technician has no average and a count of zero", async () => {
  Review.aggregate = async () => [];

  assert.deepEqual(await getRatingSummary(newId()), { averageRating: null, reviewCount: 0 });
});

test("rating summaries are added to technician search results", async () => {
  const reviewed = { id: newId(), name: "Omar", startingPrice: 200 };
  const unreviewed = { id: newId(), name: "Mona", startingPrice: null };
  Review.aggregate = async () => [{ _id: reviewed.id, averageRating: 4, reviewCount: 2 }];

  const technicians = await withRatingSummaries([reviewed, unreviewed]);

  assert.deepEqual(technicians, [
    { ...reviewed, averageRating: 4, reviewCount: 2 },
    { ...unreviewed, averageRating: null, reviewCount: 0 },
  ]);
});
