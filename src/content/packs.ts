/**
 * Content pack registry. To add a pack: put its JSON under content/packs/<name>/
 * (same layout as core), import the files here, and append them to the arrays below.
 * The content test validates every item and rejects duplicate ids.
 */
import accentCore from "../../content/packs/core/accent/units.json";
import phrasesCore from "../../content/packs/core/client/phrases.json";
import scenariosCore from "../../content/packs/core/client/scenarios.json";
import grammarCore1 from "../../content/packs/core/grammar/units-1.json";
import grammarCore2 from "../../content/packs/core/grammar/units-2.json";
import sourcesCore from "../../content/packs/core/sources.json";
import speakingCore1 from "../../content/packs/core/speaking/stage-1.json";
import speakingCore2 from "../../content/packs/core/speaking/stage-2.json";
import speakingCore3 from "../../content/packs/core/speaking/stage-3.json";
import speakingCore4 from "../../content/packs/core/speaking/stage-4.json";
import tipsCore from "../../content/packs/core/tips.json";
import vocabAcademic from "../../content/packs/core/vocab/academic.json";
import vocabClient from "../../content/packs/core/vocab/client.json";
import vocabGeneral1 from "../../content/packs/core/vocab/general-1.json";
import vocabGeneral2 from "../../content/packs/core/vocab/general-2.json";
import writingCore1 from "../../content/packs/core/writing/stage-1.json";
import writingCore2 from "../../content/packs/core/writing/stage-2.json";
import writingCore3 from "../../content/packs/core/writing/stage-3.json";
import writingCore4 from "../../content/packs/core/writing/stage-4.json";

export const RAW_PACKS = {
  writing: [writingCore1, writingCore2, writingCore3, writingCore4],
  speaking: [speakingCore1, speakingCore2, speakingCore3, speakingCore4],
  vocab: [vocabGeneral1, vocabGeneral2, vocabAcademic, vocabClient],
  grammar: [grammarCore1, grammarCore2],
  accent: [accentCore],
  phrases: [phrasesCore],
  scenarios: [scenariosCore],
  sources: [sourcesCore],
  tips: [tipsCore],
} as const;
