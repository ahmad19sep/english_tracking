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

// In-app library
import reading_s1_science_health_environment_education from "../../content/packs/core/reading/s1-science-health-environment-education.json";
import reading_s1_society_and_culture from "../../content/packs/core/reading/s1-society-and-culture.json";
import reading_s1_technology_and_media from "../../content/packs/core/reading/s1-technology-and-media.json";
import reading_s1_work_and_clients from "../../content/packs/core/reading/s1-work-and-clients.json";
import reading_s2_science_health_environment_education from "../../content/packs/core/reading/s2-science-health-environment-education.json";
import reading_s2_society_and_culture from "../../content/packs/core/reading/s2-society-and-culture.json";
import reading_s2_technology_and_media from "../../content/packs/core/reading/s2-technology-and-media.json";
import reading_s2_work_and_clients from "../../content/packs/core/reading/s2-work-and-clients.json";
import reading_s3_science_health_environment_education from "../../content/packs/core/reading/s3-science-health-environment-education.json";
import reading_s3_society_and_culture from "../../content/packs/core/reading/s3-society-and-culture.json";
import reading_s3_technology_and_media from "../../content/packs/core/reading/s3-technology-and-media.json";
import reading_s3_work_and_clients from "../../content/packs/core/reading/s3-work-and-clients.json";
import reading_s4_science_health_environment_education from "../../content/packs/core/reading/s4-science-health-environment-education.json";
import reading_s4_society_and_culture from "../../content/packs/core/reading/s4-society-and-culture.json";
import reading_s4_technology_and_media from "../../content/packs/core/reading/s4-technology-and-media.json";
import reading_s4_work_and_clients from "../../content/packs/core/reading/s4-work-and-clients.json";
import listening_s1_life from "../../content/packs/core/listening/s1-life.json";
import listening_s1_work from "../../content/packs/core/listening/s1-work.json";
import listening_s2_life from "../../content/packs/core/listening/s2-life.json";
import listening_s2_work from "../../content/packs/core/listening/s2-work.json";
import listening_s3_life from "../../content/packs/core/listening/s3-life.json";
import listening_s3_work from "../../content/packs/core/listening/s3-work.json";
import listening_s4_life from "../../content/packs/core/listening/s4-life.json";
import listening_s4_work from "../../content/packs/core/listening/s4-work.json";
import sentences_group_1 from "../../content/packs/core/sentences/group-1.json";
import sentences_group_2 from "../../content/packs/core/sentences/group-2.json";
import sentences_group_3 from "../../content/packs/core/sentences/group-3.json";
import sentences_group_4 from "../../content/packs/core/sentences/group-4.json";
import sentences_group_5 from "../../content/packs/core/sentences/group-5.json";
import sentences_group_6 from "../../content/packs/core/sentences/group-6.json";
import models_stage_1 from "../../content/packs/core/models/stage-1.json";
import models_stage_2 from "../../content/packs/core/models/stage-2.json";
import models_stage_3 from "../../content/packs/core/models/stage-3.json";
import models_stage_4 from "../../content/packs/core/models/stage-4.json";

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
  // In-app library
  reading: [reading_s1_science_health_environment_education, reading_s1_society_and_culture, reading_s1_technology_and_media, reading_s1_work_and_clients, reading_s2_science_health_environment_education, reading_s2_society_and_culture, reading_s2_technology_and_media, reading_s2_work_and_clients, reading_s3_science_health_environment_education, reading_s3_society_and_culture, reading_s3_technology_and_media, reading_s3_work_and_clients, reading_s4_science_health_environment_education, reading_s4_society_and_culture, reading_s4_technology_and_media, reading_s4_work_and_clients],
  listening: [listening_s1_life, listening_s1_work, listening_s2_life, listening_s2_work, listening_s3_life, listening_s3_work, listening_s4_life, listening_s4_work],
  sentences: [sentences_group_1, sentences_group_2, sentences_group_3, sentences_group_4, sentences_group_5, sentences_group_6],
  models: [models_stage_1, models_stage_2, models_stage_3, models_stage_4],
} as const;
