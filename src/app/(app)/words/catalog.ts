import { PHRASES, VOCAB } from "@/content/words";
import { buildWordCatalog, wordCatalogFacets } from "@/lib/domain/word-catalog";

/** One catalog for the dictionary screens: every vocabulary item and client phrase, A to Z. */
export const CATALOG = buildWordCatalog(VOCAB, PHRASES);
export const FACETS = wordCatalogFacets(CATALOG);
