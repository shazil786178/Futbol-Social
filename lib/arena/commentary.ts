import { chatComplete } from "@/lib/ai/client";
import {
  DELIVERY_LABEL,
  KEEPER_LABEL,
  MARKING_LABEL,
  RESULT_LABEL,
  TARGET_LABEL,
  type ArenaResult,
  type AttackChoice,
  type DefenseChoice,
} from "./types";

export function templateCommentary(input: {
  result: ArenaResult;
  attackClub: string;
  defenseClub: string;
  attack: AttackChoice;
  defense: DefenseChoice;
}): string {
  const delivery = DELIVERY_LABEL[input.attack.delivery].toLowerCase();
  const target = TARGET_LABEL[input.attack.target].toLowerCase();
  const keeper = KEEPER_LABEL[input.defense.keeper].toLowerCase();
  switch (input.result) {
    case "goal":
      return `${input.attackClub}'s ${delivery} finds the ${target} and the net bulges.`;
    case "saved":
      return `${input.defenseClub}'s keeper, starting ${keeper}, gets a hand to the ${delivery}.`;
    case "cleared":
      return `${input.defenseClub} ${input.defense.marking === "man" ? "stick to their runners and" : "hold the zone and"} head the ${delivery} clear.`;
    case "wide":
      return `The ${delivery} toward the ${target} drifts past the post. ${input.defenseClub} breathe.`;
  }
}

/** One sentence. The model order is Gemini, then Groq, then OpenAI. */
export async function commentaryLine(input: {
  result: ArenaResult;
  attackClub: string;
  defenseClub: string;
  attack: AttackChoice;
  defense: DefenseChoice;
}): Promise<string> {
  const fallback = templateCommentary(input);
  const line = await chatComplete(
    [
      {
        role: "system",
        content:
          "You are a football commentator in a fan app. Reply with one sentence, under 22 words, present tense. No quotes, no hashtags, no emoji.",
      },
      {
        role: "user",
        content: `${input.attackClub} take a corner against ${input.defenseClub}. Delivery: ${DELIVERY_LABEL[input.attack.delivery]}. Target: ${TARGET_LABEL[input.attack.target]}. Defense: ${MARKING_LABEL[input.defense.marking]}, keeper ${KEEPER_LABEL[input.defense.keeper]}. The fan battle result is ${RESULT_LABEL[input.result]}.`,
      },
    ],
    { maxTokens: 60, temperature: 0.8, timeoutMs: 4000 },
  );
  if (!line) return fallback;
  const sentence = line.replace(/^["']|["']$/g, "").split("\n")[0]?.trim() ?? "";
  if (!sentence || sentence.length > 180) return fallback;
  return sentence;
}
