/**
 * The Assistant's service layer. askAssistant() answers from the local help articles today;
 * a real AI endpoint can replace its body later without changing the panel.
 */
import { HELP_ARTICLES, type HelpArticle } from "./articles";
import { routeKeyFor, tutorialById, type RouteKey, type Tutorial } from "@/lib/tutorials.config";

export type AssistantContext = { path: string; search?: string };
export type AssistantAnswer = {
  text: string;
  article: HelpArticle | null;
  tutorial: Tutorial | null;
  toolPath: string | null;
  /** True when no article matched; two of these bring up the other routes. */
  noMatch: boolean;
};

const STOP = new Set(["a", "an", "the", "i", "do", "does", "how", "can", "my", "to", "is", "it", "in", "of", "on", "for", "and", "what", "where", "why", "me", "with", "this", "you", "be", "are", "change", "use"]);
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));

/** Score every article for a question; the current page breaks ties. */
export function matchArticles(question: string, routeKey: RouteKey, articles: readonly HelpArticle[] = HELP_ARTICLES): HelpArticle[] {
  const q = question.toLowerCase();
  const qWords = words(question);
  if (!qWords.length) return [];
  const scored = articles.map((art) => {
    let score = 0;
    for (const k of art.keywords) {
      if (k.includes(" ") ? q.includes(k) : qWords.some((w) => w === k || (w.length > 3 && (k.startsWith(w) || w.startsWith(k))))) score += k.includes(" ") ? 3 : 2;
    }
    const titleWords = words(art.title);
    score += qWords.filter((w) => titleWords.includes(w)).length;
    if (score > 0 && art.routeKeys.includes(routeKey)) score += 1;
    return { art, score };
  });
  return scored.filter((x) => x.score >= 2).sort((x, y) => y.score - x.score).map((x) => x.art);
}

export async function askAssistant(question: string, context: AssistantContext): Promise<AssistantAnswer> {
  const key = routeKeyFor(context.path, context.search);
  const best = matchArticles(question, key)[0] ?? null;
  // A short pause keeps the typing indicator from flickering; a real endpoint replaces this.
  await new Promise((r) => setTimeout(r, 450));
  if (!best) {
    return { text: "I could not find a help article for that. Try other words, or browse Tutorials.", article: null, tutorial: null, toolPath: null, noMatch: true };
  }
  return { text: best.body, article: best, tutorial: best.tutorialId ? tutorialById(best.tutorialId) : null, toolPath: best.toolPath, noMatch: false };
}

/** Four suggested questions for the current page. */
const SUGGESTIONS: Record<RouteKey, string[]> = {
  home: ["How do I create an album?", "How do I find a project?", "How do I start my website?", "Where is my studio profile?"],
  albums: ["How do I create an album?", "How do I upload photos?", "How do I find a project?", "How do I publish an album?"],
  upload: ["What if uploads fail?", "How do I reorder photos?", "How do I change the cover?", "How do I add videos?"],
  build: ["How do I change the cover?", "How does face search work?", "How do I add a watermark?", "How do I change the fonts?"],
  experience: ["How does the guest experience work?", "How do I add music?", "How do I publish an album?", "How do I add videos?"],
  publish: ["How do I publish an album?", "How do I choose the address?", "Can guests download photos?", "Is the album private?"],
  invitations: ["How do I create an invitation?", "Which invitation types exist?", "What is Live Share?", "How do I find a project?"],
  scanner: ["What is Live Share?", "How do I create an invitation?", "How do I upload photos?", "How do I find a project?"],
  website: ["How do I start my website?", "How do I edit a section?", "How do I hide a section?", "Where is my studio profile?"],
  analytics: ["How much storage do I use?", "What are AI credits?", "How do I export my data?", "Where is my plan?"],
  business: ["How do I add a client?", "How do I book a shoot?", "How do follow-ups work?", "What needs attention today?"],
  settings: ["How do I turn on dark mode?", "How do I change the language?", "How do I export my data?", "Where is my studio profile?"],
  studio: ["What does the studio profile do?", "How do I add my logo?", "How do I turn on dark mode?", "How do I create an album?"],
  other: ["How do I create an album?", "How do I find a project?", "How do I upload photos?", "How do I turn on dark mode?"],
};

export function suggestionsFor(path: string, search = ""): string[] {
  return SUGGESTIONS[routeKeyFor(path, search)];
}

/** After a "No", or two answers with no matching article, the three other routes appear and stay. */
export function shouldOfferEscalation(noVotes: number, noMatches: number): boolean {
  return noVotes >= 1 || noMatches >= 2;
}
