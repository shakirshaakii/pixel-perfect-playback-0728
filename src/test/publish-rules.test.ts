import { describe, expect, it } from "vitest";

import {
  clampLinkMonths,
  emptyDraft,
  linkExpiry,
  publishedUrl,
  subdomainStatus,
  validateStep,
} from "@/lib/album-model";

describe("publish rules", () => {
  it("keeps the link duration between 1 month and 1 year", () => {
    expect(clampLinkMonths(0)).toBe(1);
    expect(clampLinkMonths(18)).toBe(12);
    expect(linkExpiry(new Date(2026, 0, 15), 3).getMonth()).toBe(3);
  });

  it("reports taken and invalid subdomains", () => {
    expect(subdomainStatus("aisha-rahul")).toBe("taken");
    expect(subdomainStatus("ab")).toBe("invalid");
    expect(subdomainStatus("sara-imran")).toBe("available");
  });

  it("requires an availability check before publishing on a subdomain", () => {
    const draft = { ...emptyDraft, title: "Sara & Imran", subdomain: "sara-imran" };
    expect(validateStep(4, draft)?.field).toBe("domain");
    expect(validateStep(4, { ...draft, checkedSubdomain: "sara-imran" })).toBeNull();
    expect(publishedUrl(draft)).toBe("https://sara-imran.grooci.com");
  });

  it("accepts a custom domain only when it looks like a domain", () => {
    const draft = { ...emptyDraft, domainMode: "custom" as const };
    expect(validateStep(4, { ...draft, customDomain: "not a domain" })?.field).toBe("domain");
    expect(validateStep(4, { ...draft, customDomain: "photos.lumenstudio.in" })).toBeNull();
  });
});
