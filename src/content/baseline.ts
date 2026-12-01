import type { SpeakingPrompt, WritingPrompt } from "./schemas";

/** Day 1 baseline tasks. Their scores set the starting point on every chart. */
export const BASELINE_WRITING: WritingPrompt = {
  id: "baseline-writing",
  stage: 1,
  type: "opinion",
  topic: "personal",
  title: "My hobbies",
  prompt:
    "Write about your hobbies. What do you do in your free time? When and how did you start? Why do you enjoy it, and how has it changed you? Write about 150 words.",
  wordRange: [130, 170],
  timeLimitMin: null,
  usefulPhrases: ["I've been into … since …", "What I enjoy most about it is …", "It has taught me to …"],
};

export const BASELINE_SPEAKING: SpeakingPrompt = {
  id: "baseline-speaking",
  stage: 1,
  type: "part2",
  topic: "personal",
  title: "A skill you are proud of",
  instructions: "Read the card. Take one minute to plan. Then speak for two minutes without stopping.",
  questions: [],
  cueCard: {
    topic: "Describe a skill you learned that you are proud of.",
    bullets: ["what the skill is", "how and when you learned it", "how often you use it now"],
    closing: "and explain why you are proud of it.",
  },
  followUp: [],
  prepSeconds: 60,
  speakingSeconds: 120,
  usefulPhrases: ["It took me a while to get the hang of it.", "Looking back, …", "The main reason I'm proud of it is …"],
};
