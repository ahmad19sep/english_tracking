/**
 * Checking-prompt templates for the external AI. {{variables}} are filled by the app.
 * Every checker shares one skeleton (writing_general is the model) and ends with the RESULT block.
 * The Library shows each template so the learner can copy it for free use.
 *
 * IELTS criteria names follow the public band descriptors:
 *   Writing: Task Achievement (Task 1) / Task Response (Task 2), Coherence and Cohesion,
 *            Lexical Resource, Grammatical Range and Accuracy.
 *   Speaking: Fluency and Coherence, Lexical Resource, Grammatical Range and Accuracy, Pronunciation.
 */
import { RESULT_END, RESULT_START } from "../../src/config/app";

export const PROMPT_KINDS = [
  "writing_general",
  "writing_client",
  "ielts_task1",
  "ielts_task2",
  "rewrite",
  "speaking_transcript",
  "speaking_live",
  "roleplay_client",
  "summary_check",
  "vocab_sentences",
  "real_work_check",
  "coach_report",
] as const;
export type PromptKind = (typeof PROMPT_KINDS)[number];

const CATEGORIES =
  "articles, tense, prepositions, agreement, word_order, word_choice, collocation, word_form, punctuation, spelling, sentence_structure, linking, register, other";

const ABOUT_ME = `ABOUT ME
- My level is about {{current_level}}. My goal is C2 and IELTS Band {{ielts_target}}.
- I want {{variant}} English spelling and usage.
- I use English with clients at work and for study.`;

const SCALE = `Score me against the C2 standard, not against my current level.
Use this fixed scale every time, in steps of 0.5:
9-10 = C2 (IELTS 8.5-9)
8-8.9 = strong C1 (IELTS 8)
7-7.9 = C1 (IELTS 7-7.5)
6-6.9 = B2+ (IELTS 6.5)
5-5.9 = B2 (IELTS 5.5-6)
3-4.9 = B1
below 3 = A2 or lower
Do not be generous. Do not round up to encourage me.`;

function lastStep(criteriaJson: string, extra = "") {
  return `LAST STEP
End your reply with the block below. Fill in real values. Valid JSON on one line. Write nothing after it.
Allowed values for category: ${CATEGORIES}.${extra}
${RESULT_START}
{"v":1,"overall":0,"criteria":${criteriaJson},"ielts_band":0,"cefr":"","mistakes":[{"category":"","wrong":"","right":"","why":""}],"upgrades":[{"from":"","to":""}],"focus_next":""}
${RESULT_END}`;
}

const WRITING_CRITERIA_JSON = `{"task":0,"coherence":0,"vocabulary":0,"grammar":0}`;
const WRITING_SUBSCORES = `Give four sub-scores on the same scale:
- task: did I answer every part, with developed and supported ideas?
- coherence: logical order, paragraphs, natural linking.
- vocabulary: range, precision, natural collocations, right register.
- grammar: range of structures, error-free sentences, punctuation.
overall = the average of the four, rounded to the nearest 0.5.`;

const WRITING_DELIVERABLES = `WHAT TO GIVE ME, IN THIS ORDER
1. Scores: overall and the four sub-scores, each with a one-sentence reason.
2. My text with every error corrected. Put each change in bold.
3. My 5 most important mistakes, most serious first: what I wrote, the correct form, and the rule in one simple sentence. Tell me if a mistake repeats.
4. 5 upgrades: a phrase of mine that is correct but basic, and a more precise C1-C2 alternative with its collocation.
5. A model answer to the same task at C2 level, the same length as mine.
6. One thing to focus on in my next piece.
Explain everything in simple English. Be direct.`;

const ROLE = "You are a strict IELTS examiner and a supportive English coach.";

const writingTask = `THE TASK
{{task_type_label}} | Stage {{stage}} | Target length: {{word_range}} words
{{task_prompt}}

MY ANSWER ({{word_count}} words, {{minutes_taken}} minutes)
<<<
{{learner_text}}
>>>`;

// ---------------------------------------------------------------------------

const writing_general = `${ROLE}

${ABOUT_ME}

${writingTask}

HOW TO SCORE
${SCALE}
${WRITING_SUBSCORES}

${WRITING_DELIVERABLES}

${lastStep(WRITING_CRITERIA_JSON)}`;

const writing_client = `${ROLE} You also know how international clients read business email.

${ABOUT_ME}

${writingTask}

HOW TO SCORE
${SCALE}
${WRITING_SUBSCORES}
Also judge tone: is it right for this client and this situation? Would a native professional send it as it is?

${WRITING_DELIVERABLES.replace(
  "5. A model answer to the same task at C2 level, the same length as mine.",
  "5. A send-ready model email for the same situation at C2 level, about the same length as mine. Natural, current business English, not stiff.",
)}

${lastStep(WRITING_CRITERIA_JSON)}`;

const IELTS_W_BANDS = `Also give an official IELTS band (0-9, in steps of 0.5) for each criterion and an overall Writing band.`;

const ielts_task1 = `${ROLE}

${ABOUT_ME}
- I am preparing for IELTS {{ielts_module}}.

${writingTask}

HOW TO SCORE
Use the four official IELTS Writing criteria: Task Achievement, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy.
For Task 1, check: a clear overview, the key features selected and compared, accurate data (or, for a letter, every bullet point covered with the right tone).
${SCALE}
${WRITING_SUBSCORES.replace("- task: did I answer every part, with developed and supported ideas?", "- task: Task Achievement (overview, key features, comparisons, accuracy; for a letter: purpose, all bullets, tone).")}
${IELTS_W_BANDS}

${WRITING_DELIVERABLES}

${lastStep(
  `{"task":0,"coherence":0,"vocabulary":0,"grammar":0},"bands":{"task":0,"coherence":0,"vocabulary":0,"grammar":0}`,
  "\nIn \"bands\", give the IELTS band for each criterion. In \"ielts_band\", give the overall Task 1 band.",
)}`;

const ielts_task2 = `${ROLE}

${ABOUT_ME}
- I am preparing for IELTS {{ielts_module}}.

${writingTask}

HOW TO SCORE
Use the four official IELTS Writing criteria: Task Response, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy.
For Task 2, check: a clear position all the way through, every part of the question answered, main ideas extended and supported.
${SCALE}
${WRITING_SUBSCORES.replace("- task: did I answer every part, with developed and supported ideas?", "- task: Task Response (position, all parts answered, ideas developed and supported).")}
${IELTS_W_BANDS}

${WRITING_DELIVERABLES}

${lastStep(
  `{"task":0,"coherence":0,"vocabulary":0,"grammar":0},"bands":{"task":0,"coherence":0,"vocabulary":0,"grammar":0}`,
  "\nIn \"bands\", give the IELTS band for each criterion. In \"ielts_band\", give the overall Task 2 band.",
)}`;

const rewrite = `${ROLE}

${ABOUT_ME}

THE TASK
I am rewriting an earlier text using the feedback I got. {{task_type_label}} | Stage {{stage}}
Original task: {{task_prompt}}

MY FIRST VERSION (scored {{previous_score}}/10)
<<<
{{original_text}}
>>>

THE FEEDBACK I GOT
{{previous_feedback}}

MY NEW VERSION ({{word_count}} words, {{minutes_taken}} minutes)
<<<
{{learner_text}}
>>>

HOW TO SCORE
Score the NEW version on its own merits, against the C2 standard.
${SCALE}
${WRITING_SUBSCORES}

WHAT TO GIVE ME, IN THIS ORDER
1. Scores: overall and the four sub-scores, each with a one-sentence reason.
2. Which earlier mistakes I fixed, and which are still there.
3. My new version with every remaining error corrected. Put each change in bold.
4. My 5 most important remaining mistakes: what I wrote, the correct form, and the rule in one simple sentence.
5. 5 upgrades: a correct but basic phrase of mine and a more precise C1-C2 alternative.
6. One thing to focus on in my next piece.
Explain everything in simple English. Be direct.

${lastStep(WRITING_CRITERIA_JSON)}`;

const SPEAKING_CRITERIA_JSON = `{"fluency":0,"vocabulary":0,"grammar":0}`;

const speaking_transcript = `${ROLE}

${ABOUT_ME}

THE TASK
{{task_type_label}} | Stage {{stage}} | Target speaking time: {{target_seconds}} seconds
{{task_prompt}}

WHAT I SAID
This is an unedited transcript of my speech, made by dictation. Ignore punctuation and capital letters: they come from the software, not from me. Do not score pronunciation; you cannot hear me.
I spoke for {{seconds}} seconds, at {{wpm}} words per minute ({{word_count}} words).
<<<
{{learner_text}}
>>>

HOW TO SCORE
Use the IELTS Speaking criteria except Pronunciation: Fluency and Coherence, Lexical Resource, Grammatical Range and Accuracy.
Judge fluency from fillers, repetition, self-correction, how ideas connect, and speed ({{wpm}} words per minute; relaxed native speech is about 140-170).
${SCALE}
Give three sub-scores on the same scale:
- fluency: speed, flow, fillers, self-correction, linking of ideas.
- vocabulary: range, precision, natural collocations and idioms.
- grammar: range of structures and accuracy.
overall = the average of the three, rounded to the nearest 0.5.
Also give an approximate IELTS Speaking band (without Pronunciation).

WHAT TO GIVE ME, IN THIS ORDER
1. Scores: overall and the three sub-scores, each with a one-sentence reason.
2. My answer rewritten as a strong C2 speaker would say it, keeping my ideas. Natural spoken English, not essay English.
3. My 5 most important grammar or word mistakes: what I said, the correct form, the rule in one simple sentence.
4. 5 upgrades: a basic phrase I used and a more natural C1-C2 spoken alternative.
5. Fillers or habits I overuse, if any.
6. One thing to focus on next time I speak.
Explain everything in simple English. Be direct.

${lastStep(SPEAKING_CRITERIA_JSON)}`;

const speaking_live = `${ROLE}

${ABOUT_ME}

WHAT WE WILL DO
We are in voice mode. You are my IELTS Speaking examiner. {{task_type_label}} | Stage {{stage}}.
Ask me the questions below one at a time, out loud, like a real examiner. Wait for my full answer before the next question. Ask short natural follow-up questions when my answer is thin. Do not correct me during the test.
{{task_prompt}}

When I say "END" (or when all parts are done), stop the test and switch to feedback.

HOW TO SCORE
Use the IELTS Speaking criteria: Fluency and Coherence, Lexical Resource, Grammatical Range and Accuracy. Pronunciation: comment only on clarity, stress and rhythm; I rate pronunciation myself, so leave it out of the scores.
${SCALE}
Give three sub-scores on the same scale: fluency, vocabulary, grammar. overall = their average, rounded to the nearest 0.5.

FEEDBACK, AS TEXT, IN THIS ORDER
1. Scores with a one-sentence reason each, and an approximate IELTS Speaking band.
2. My 5 most important mistakes: what I said, the correct form, the rule in one simple sentence.
3. 5 upgrades: a basic phrase I used and a more natural C1-C2 alternative.
4. Comments on clarity: word stress, sentence rhythm, word endings.
5. One thing to focus on next time.
Explain everything in simple English. Be direct.

${lastStep(SPEAKING_CRITERIA_JSON, "\nPrint the block as text, not out loud.")}`;

const CLIENT_CRITERIA_JSON = `{"clarity":0,"tone":0,"vocabulary":0,"grammar":0}`;
const CLIENT_SUBSCORES = `Give four sub-scores on the same scale:
- clarity: is the message clear, well organized and easy to act on?
- tone: is it right for this client and this moment? Polite, confident, never stiff or rude.
- vocabulary: natural, current business English and precise collocations.
- grammar: accuracy and range.
overall = the average of the four, rounded to the nearest 0.5.`;

const roleplay_client = `You are a skilled business English coach and a convincing role-play partner.

${ABOUT_ME}

THE ROLE-PLAY
Situation: {{scenario_context}}
My goal: {{scenario_goal}}
You play the client. Your personality: {{client_personality}}
Difficulty: {{difficulty}}. Useful phrases I may try: {{useful_phrases}}

RULES
- Stay in character as the client for 6 to 8 turns. Write only the client's lines, short and natural, like a real chat or call.
- React to what I really say. Push back the way this client would. Do not make it easy.
- Do not correct my English during the role-play.
- When I type END, stop the role-play and give feedback.
Start now with the client's first message.

FEEDBACK AFTER "END", IN THIS ORDER
1. Did I reach my goal? One honest sentence.
2. Scores with a one-sentence reason each.
3. My 5 most important language mistakes: what I wrote, the correct form, the rule in one simple sentence.
4. 5 upgrades: a phrase I used and a more natural, more professional alternative.
5. The 3 best things a native professional would have said in my place.
6. One thing to focus on next time.

HOW TO SCORE
${SCALE}
${CLIENT_SUBSCORES}

${lastStep(CLIENT_CRITERIA_JSON)}`;

const real_work_check = `You are an expert business English editor and a strict English coach.

${ABOUT_ME}

THE MESSAGE
I am about to send this real message to a client. Context: {{context}}
<<<
{{learner_text}}
>>>

WHAT TO GIVE ME, IN THIS ORDER
1. FIRST: a corrected, send-ready version. Keep my meaning and my voice. Fix every error, and fix the tone if it is wrong. Natural, current business English. Put it in a code block so I can copy it.
2. Scores with a one-sentence reason each.
3. My 5 most important mistakes: what I wrote, the correct form, the rule in one simple sentence.
4. Up to 5 upgrades: a basic phrase of mine and a more precise, more professional alternative.
5. One thing to focus on in my next message.
Be direct. Use simple English in your explanations.

HOW TO SCORE
${SCALE}
${CLIENT_SUBSCORES}

${lastStep(CLIENT_CRITERIA_JSON)}`;

const summary_check = `${ROLE}

${ABOUT_ME}

THE TASK
I {{input_kind}} "{{source_title}}" ({{source_url}}). Here is my 3-sentence summary of it, from memory.
<<<
{{learner_text}}
>>>
Expressions I noticed: {{noticed}}

HOW TO SCORE
Judge only my English and how clearly I summarize; you cannot check the content itself.
${SCALE}
Give three sub-scores on the same scale: task (clear, complete summary in 3 sentences), vocabulary, grammar. overall = their average, rounded to the nearest 0.5.

WHAT TO GIVE ME
1. Scores with a one-sentence reason each.
2. My summary corrected, with each change in bold.
3. My most important mistakes (up to 5): what I wrote, the correct form, the rule.
4. Up to 3 upgrades.
5. For each expression I noticed: is it natural? Give one more example sentence.
Simple English. Be direct.

${lastStep(`{"task":0,"vocabulary":0,"grammar":0}`)}`;

const vocab_sentences = `${ROLE}

${ABOUT_ME}

THE TASK
I wrote my own sentences to practice new phrases. For each sentence, the target phrase is in brackets.
<<<
{{learner_text}}
>>>

HOW TO SCORE
For each sentence: is the phrase used correctly, with the right collocation, grammar and register? Is the sentence natural?
${SCALE}
Give two sub-scores on the same scale: vocabulary (correct, natural use of the phrases) and grammar. overall = their average, rounded to the nearest 0.5.

WHAT TO GIVE ME
1. Scores with a one-sentence reason each.
2. Each sentence: correct or not, the corrected sentence, and a more natural version if mine is awkward.
3. My mistakes: what I wrote, the correct form, the rule in one simple sentence.
4. One more natural example sentence for each phrase.
Simple English. Be direct.

${lastStep(`{"vocabulary":0,"grammar":0}`)}`;

const coach_report = `{{report}}

Act as my English coach. Tell me the 3 things to change next week, and give me 5 practice sentences that target my top mistake.`;

export const PROMPT_TEMPLATES: Record<PromptKind, string> = {
  writing_general,
  writing_client,
  ielts_task1,
  ielts_task2,
  rewrite,
  speaking_transcript,
  speaking_live,
  roleplay_client,
  summary_check,
  vocab_sentences,
  real_work_check,
  coach_report,
};

export const PROMPT_INFO: Record<PromptKind, { title: string; use: string }> = {
  writing_general: { title: "Writing check", use: "Opinion and personal writing." },
  writing_client: { title: "Client email check", use: "Emails and messages to clients." },
  ielts_task1: { title: "IELTS Task 1 check", use: "Chart reports (Academic) and letters (General Training)." },
  ielts_task2: { title: "IELTS Task 2 check", use: "IELTS essays." },
  rewrite: { title: "Rewrite check", use: "A second version of an earlier text." },
  speaking_transcript: { title: "Speaking check (transcript)", use: "Paste the transcript of your recorded answer." },
  speaking_live: { title: "Speaking test (voice mode)", use: "Use ChatGPT or Claude voice mode as a live examiner." },
  roleplay_client: { title: "Client role-play", use: "The AI plays a client. Type END to get feedback." },
  summary_check: { title: "Summary check", use: "A 3-sentence summary of something you heard or read." },
  vocab_sentences: { title: "Vocabulary sentences", use: "Your own sentences with new phrases." },
  real_work_check: { title: "Real message check", use: "A real client message, before you send it." },
  coach_report: { title: "Coach report", use: "Your weekly numbers, to discuss with an AI coach." },
};
