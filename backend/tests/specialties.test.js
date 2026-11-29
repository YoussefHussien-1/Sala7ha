const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizeEgyptianPhone,
  normalizeGovernorate,
} = require("../utils/registrationValidation");

test("normalizes valid Egyptian mobile numbers", () => {
  assert.equal(normalizeEgyptianPhone("01012345678"), "01012345678");
  assert.equal(normalizeEgyptianPhone("+201012345678"), "01012345678");
  assert.equal(normalizeEgyptianPhone("00201012345678"), "01012345678");
});

test("accepts Arabic-Indic digits in Egyptian phone numbers", () => {
  assert.equal(normalizeEgyptianPhone("٠١٠١٢٣٤٥٦٧٨"), "01012345678");
});

test("rejects invalid Egyptian mobile numbers", () => {
  assert.equal(normalizeEgyptianPhone("011123"), null);
  assert.equal(normalizeEgyptianPhone("0201012345678"), null);
  assert.equal(normalizeEgyptianPhone(null), null);
});

test("normalizes supported governorates in English and Arabic", () => {
  assert.equal(normalizeGovernorate("Cairo"), "Cairo");
  assert.equal(normalizeGovernorate("الجيزة"), "Giza");
  assert.equal(normalizeGovernorate("not-a-governorate"), null);
});
