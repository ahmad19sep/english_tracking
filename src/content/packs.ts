/**
 * Content pack registry. To add a pack: put its JSON under content/packs/<name>/
 * (same layout as core). Register vocabulary and client phrases in words.ts and other files here.
 * The content test validates every item and rejects duplicate ids.
 */
import accentCore from "../../content/packs/core/accent/units.json";
import { WORD_PACKS } from "./words";
import scenariosCore from "../../content/packs/core/client/scenarios.json";
import grammarCore1 from "../../content/packs/core/grammar/units-1.json";
import grammarCore2 from "../../content/packs/core/grammar/units-2.json";
import sourcesCore from "../../content/packs/core/sources.json";
import speakingCore1 from "../../content/packs/core/speaking/stage-1.json";
import speakingCore2 from "../../content/packs/core/speaking/stage-2.json";
import speakingCore3 from "../../content/packs/core/speaking/stage-3.json";
import speakingCore4 from "../../content/packs/core/speaking/stage-4.json";
import tipsCore from "../../content/packs/core/tips.json";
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

import lessonSyllabus from "../../content/packs/core/lessons/syllabus.json";
import lessons_w01_02 from "../../content/packs/core/lessons/weeks-01-02.json";
import lessons_w03_04 from "../../content/packs/core/lessons/weeks-03-04.json";
import lessons_w05_06 from "../../content/packs/core/lessons/weeks-05-06.json";
import lessons_w07_08 from "../../content/packs/core/lessons/weeks-07-08.json";
import lessons_w09_10 from "../../content/packs/core/lessons/weeks-09-10.json";
import lessons_w11_12 from "../../content/packs/core/lessons/weeks-11-12.json";
import lessons_w13_14 from "../../content/packs/core/lessons/weeks-13-14.json";
import lessons_w15_16 from "../../content/packs/core/lessons/weeks-15-16.json";
import lessons_w17_18 from "../../content/packs/core/lessons/weeks-17-18.json";
import lessons_w19_20 from "../../content/packs/core/lessons/weeks-19-20.json";
import lessons_w21_22 from "../../content/packs/core/lessons/weeks-21-22.json";
import lessons_w23_24 from "../../content/packs/core/lessons/weeks-23-24.json";
import lessons_w25_26 from "../../content/packs/core/lessons/weeks-25-26.json";
import lessons_w27_28 from "../../content/packs/core/lessons/weeks-27-28.json";
import lessons_w29_30 from "../../content/packs/core/lessons/weeks-29-30.json";
import lessons_w31_32 from "../../content/packs/core/lessons/weeks-31-32.json";
import lessons_w33_34 from "../../content/packs/core/lessons/weeks-33-34.json";
import lessons_w35_36 from "../../content/packs/core/lessons/weeks-35-36.json";
import lessons_w37_38 from "../../content/packs/core/lessons/weeks-37-38.json";

export const RAW_PACKS = {
  writing: [writingCore1, writingCore2, writingCore3, writingCore4],
  speaking: [speakingCore1, speakingCore2, speakingCore3, speakingCore4],
  vocab: WORD_PACKS.vocab,
  grammar: [grammarCore1, grammarCore2],
  accent: [accentCore],
  phrases: WORD_PACKS.phrases,
  scenarios: [scenariosCore],
  sources: [sourcesCore],
  tips: [tipsCore],
  // In-app library
  reading: [reading_s1_science_health_environment_education, reading_s1_society_and_culture, reading_s1_technology_and_media, reading_s1_work_and_clients, reading_s2_science_health_environment_education, reading_s2_society_and_culture, reading_s2_technology_and_media, reading_s2_work_and_clients, reading_s3_science_health_environment_education, reading_s3_society_and_culture, reading_s3_technology_and_media, reading_s3_work_and_clients, reading_s4_science_health_environment_education, reading_s4_society_and_culture, reading_s4_technology_and_media, reading_s4_work_and_clients],
  listening: [listening_s1_life, listening_s1_work, listening_s2_life, listening_s2_work, listening_s3_life, listening_s3_work, listening_s4_life, listening_s4_work],
  sentences: [sentences_group_1, sentences_group_2, sentences_group_3, sentences_group_4, sentences_group_5, sentences_group_6],
  models: [models_stage_1, models_stage_2, models_stage_3, models_stage_4],
  // The course: 200 daily lessons, ten per file (weeks-01-02.json ... weeks-39-40.json)
  lessons: [
    lessons_w01_02,
    lessons_w03_04,
    lessons_w05_06,
    lessons_w07_08,
    lessons_w09_10,
    lessons_w11_12,
    lessons_w13_14,
    lessons_w15_16,
    lessons_w17_18,
    lessons_w19_20,
    lessons_w21_22,
    lessons_w23_24,
    lessons_w25_26,
    lessons_w27_28,
    lessons_w29_30,
    lessons_w31_32,
    lessons_w33_34,
    lessons_w35_36,
    lessons_w37_38,
  ] as ReadonlyArray<ReadonlyArray<unknown>>,
  // The course outline (week themes come from here)
  syllabus: lessonSyllabus as ReadonlyArray<{ week: number; theme: string }>,
} as const;
