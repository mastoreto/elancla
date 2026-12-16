import { describe, expect, test } from "bun:test";
import {
  hasSettingsErrors,
  toSettingsFormValues,
  toUpdateSettingsBody,
  validateSettingsForm,
} from "./settingsFormValues";

const settings = { startDate: "2024-01-01", approvalQuorum: 3, retentionYears: 5, version: 2 };

describe("settings form", () => {
  test("the saved values pass the validation", () => {
    expect(hasSettingsErrors(validateSettingsForm(toSettingsFormValues(settings)))).toBe(false);
  });

  test("the quorum must be a whole number from 1 to 25", () => {
    const values = toSettingsFormValues(settings);
    expect(validateSettingsForm({ ...values, approvalQuorum: "0" }).approvalQuorum).toBeDefined();
    expect(validateSettingsForm({ ...values, approvalQuorum: "26" }).approvalQuorum).toBeDefined();
    expect(validateSettingsForm({ ...values, approvalQuorum: "2,5" }).approvalQuorum).toBeDefined();
    expect(
      validateSettingsForm({ ...values, approvalQuorum: "25" }).approvalQuorum,
    ).toBeUndefined();
  });

  test("nothing is kept for less than five years", () => {
    const values = toSettingsFormValues(settings);
    expect(validateSettingsForm({ ...values, retentionYears: "4" }).retentionYears).toBeDefined();
    expect(validateSettingsForm({ ...values, retentionYears: "7" }).retentionYears).toBeUndefined();
  });

  test("the start date is required", () => {
    const values = toSettingsFormValues(settings);
    expect(validateSettingsForm({ ...values, startDate: "" }).startDate).toBeDefined();
  });

  test("the body sends numbers and the version that was read", () => {
    expect(toUpdateSettingsBody(toSettingsFormValues(settings), 2)).toEqual(settings);
  });
});
