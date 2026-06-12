import type { Page } from "playwright";
import type { StableLocator } from "../types/index.js";
import { logger } from "../utils/logger.js";

interface RawElement {
  elementName: string;
  tagName: string;
  role: string | null;
  label: string | null;
  placeholder: string | null;
  text: string | null;
  testId: string | null;
  id: string | null;
  name: string | null;
  type: string | null;
  ariaLabel: string | null;
  isVisible: boolean;
}

export interface DiscoverLocatorsInput {
  page: Page;
  pageName: string;
  scenarioSteps?: string[];
}

function escapeForCode(str: string): string {
  return str.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function buildRoleLocator(el: RawElement): string | null {
  if (!el.role) return null;
  const name = el.label || el.ariaLabel || el.text;
  if (name && name.length < 80) {
    return `page.getByRole('${el.role}', { name: '${escapeForCode(name.trim())}' })`;
  }
  return `page.getByRole('${el.role}')`;
}

function buildLabelLocator(el: RawElement): string | null {
  if (!el.label || el.label.length > 80) return null;
  return `page.getByLabel('${escapeForCode(el.label.trim())}')`;
}

function buildPlaceholderLocator(el: RawElement): string | null {
  if (!el.placeholder) return null;
  return `page.getByPlaceholder('${escapeForCode(el.placeholder.trim())}')`;
}

function buildTextLocator(el: RawElement): string | null {
  if (!el.text || el.text.length > 60 || el.text.length < 2) return null;
  return `page.getByText('${escapeForCode(el.text.trim())}')`;
}

function buildTestIdLocator(el: RawElement): string | null {
  if (!el.testId) return null;
  return `page.getByTestId('${escapeForCode(el.testId)}')`;
}

function buildCssLocator(el: RawElement): string {
  if (el.id) return `page.locator('#${el.id}')`;
  if (el.name) return `page.locator('[name="${el.name}"]')`;
  if (el.testId) return `page.locator('[data-testid="${el.testId}"]')`;
  return `page.locator('${el.tagName}')`;
}

function buildXPathLocator(el: RawElement): string {
  if (el.id) return `page.locator('xpath=//*[@id="${el.id}"]')`;
  const text = el.text?.trim().slice(0, 40);
  if (text) {
    return `page.locator('xpath=//${el.tagName}[contains(text(),"${text}")]')`;
  }
  return `page.locator('xpath=//${el.tagName}')`;
}

function scoreLocator(
  type: StableLocator["locatorType"],
  el: RawElement
): { locator: string; score: number; reason: string } {
  const builders: Array<{
    type: StableLocator["locatorType"];
    build: () => string | null;
    score: number;
    reason: string;
  }> = [
    {
      type: "role",
      build: () => buildRoleLocator(el),
      score: 95,
      reason: "Uses accessible role with name — resilient to DOM structure changes",
    },
    {
      type: "label",
      build: () => buildLabelLocator(el),
      score: 90,
      reason: "Bound to associated label — stable for form controls",
    },
    {
      type: "placeholder",
      build: () => buildPlaceholderLocator(el),
      score: 85,
      reason: "Placeholder text is user-visible and semantically tied to input",
    },
    {
      type: "text",
      build: () => buildTextLocator(el),
      score: 75,
      reason: "Visible text locator — good for buttons and static content",
    },
    {
      type: "testId",
      build: () => buildTestIdLocator(el),
      score: 88,
      reason: "data-testid is an explicit testing hook",
    },
    {
      type: "css",
      build: () => buildCssLocator(el),
      score: 50,
      reason: "CSS selector — use when semantic locators are unavailable",
    },
    {
      type: "xpath",
      build: () => buildXPathLocator(el),
      score: 40,
      reason: "XPath — last resort; brittle against DOM changes",
    },
  ];

  if (type !== undefined) {
    const match = builders.find((b) => b.type === type);
    if (match) {
      const locator = match.build();
      if (locator) return { locator, score: match.score, reason: match.reason };
    }
  }

  for (const builder of builders) {
    const locator = builder.build();
    if (locator) {
      return { locator, score: builder.score, reason: builder.reason };
    }
  }

  return {
    locator: buildCssLocator(el),
    score: 50,
    reason: "Fallback CSS selector",
  };
}

async function collectElements(page: Page): Promise<RawElement[]> {
  return page.evaluate(() => {
    const interactiveSelectors =
      'a, button, input, select, textarea, [role="button"], [role="link"], [role="textbox"], [role="checkbox"], [role="radio"], [tabindex]:not([tabindex="-1"])';
    const nodes = Array.from(document.querySelectorAll(interactiveSelectors));

    return nodes.slice(0, 50).map((node, index) => {
      const el = node as HTMLElement;
      const input = el as HTMLInputElement;
      const tagName = el.tagName.toLowerCase();
      const role = el.getAttribute("role") || inferRole(tagName, input.type);
      const label =
        el.getAttribute("aria-label") ||
        findLabelText(el) ||
        null;
      const text = (el.innerText || el.textContent || "").trim().slice(0, 100) || null;
      const testId =
        el.getAttribute("data-testid") ||
        el.getAttribute("data-test-id") ||
        null;

      const rect = el.getBoundingClientRect();
      const isVisible =
        rect.width > 0 &&
        rect.height > 0 &&
        window.getComputedStyle(el).visibility !== "hidden" &&
        window.getComputedStyle(el).display !== "none";

      const elementName =
        label ||
        input.placeholder ||
        text ||
        el.id ||
        el.getAttribute("name") ||
        `${tagName}-${index + 1}`;

      return {
        elementName: String(elementName).slice(0, 80),
        tagName,
        role,
        label,
        placeholder: input.placeholder || null,
        text,
        testId,
        id: el.id || null,
        name: el.getAttribute("name"),
        type: input.type || null,
        ariaLabel: el.getAttribute("aria-label"),
        isVisible,
      };

      function inferRole(tag: string, inputType?: string): string | null {
        if (tag === "button") return "button";
        if (tag === "a") return "link";
        if (tag === "textarea") return "textbox";
        if (tag === "select") return "combobox";
        if (tag === "input") {
          if (inputType === "checkbox") return "checkbox";
          if (inputType === "radio") return "radio";
          if (inputType === "submit" || inputType === "button") return "button";
          return "textbox";
        }
        return null;
      }

      function findLabelText(element: HTMLElement): string | null {
        const id = element.id;
        if (id) {
          const labelEl = document.querySelector(`label[for="${id}"]`);
          if (labelEl?.textContent) return labelEl.textContent.trim();
        }
        const parentLabel = element.closest("label");
        if (parentLabel?.textContent) return parentLabel.textContent.trim();
        return null;
      }
    });
  });
}

function inferRelevantKeywords(steps: string[]): string[] {
  const joined = steps.join(" ").toLowerCase();
  const keywords = [
    "login", "sign in", "username", "password", "email", "submit", "button",
    "error", "dashboard", "logout", "search", "cart", "checkout",
  ];
  return keywords.filter((k) => joined.includes(k));
}

export async function discoverStableLocators(
  input: DiscoverLocatorsInput
): Promise<StableLocator[]> {
  const elements = await collectElements(input.page);
  const visible = elements.filter((el) => el.isVisible);
  logger.info(`Discovered ${visible.length} visible interactive elements`);

  const keywords = inferRelevantKeywords(input.scenarioSteps ?? []);
  const prioritized =
    keywords.length > 0
      ? visible.sort((a, b) => {
          const scoreA = keywords.some((k) =>
            a.elementName.toLowerCase().includes(k)
          )
            ? 1
            : 0;
          const scoreB = keywords.some((k) =>
            b.elementName.toLowerCase().includes(k)
          )
            ? 1
            : 0;
          return scoreB - scoreA;
        })
      : visible;

  const locators: StableLocator[] = [];

  for (const el of prioritized) {
    const primary = scoreLocator("role", el);
    const fallbackCss = buildCssLocator(el);
    const fallbackType: StableLocator["locatorType"] =
      primary.locator.includes("getByRole") ? "css" : "role";
    const fallback =
      primary.locator !== fallbackCss
        ? { locator: fallbackCss, type: fallbackType }
        : undefined;

    let locatorType: StableLocator["locatorType"] = "css";
    if (primary.locator.includes("getByRole")) locatorType = "role";
    else if (primary.locator.includes("getByLabel")) locatorType = "label";
    else if (primary.locator.includes("getByPlaceholder")) locatorType = "placeholder";
    else if (primary.locator.includes("getByText")) locatorType = "text";
    else if (primary.locator.includes("getByTestId")) locatorType = "testId";
    else if (primary.locator.includes("xpath")) locatorType = "xpath";

    locators.push({
      pageName: input.pageName,
      elementName: el.elementName,
      recommendedLocator: primary.locator,
      locatorType,
      confidenceScore: primary.score,
      reason: primary.reason,
      fallbackLocator: fallback?.locator,
    });
  }

  return locators;
}
