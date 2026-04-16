import OpenAI from "openai";
import readline from "node:readline/promises";
import fs from "node:fs/promises";
import dotenv from "dotenv";
import chalk from "chalk";

dotenv.config();
const user_info_path =
  "/home/martin-morel/Desktop/on_going_projects/ego/userInfo.json";
const memory_path =
  "/home/martin-morel/Desktop/on_going_projects/ego/memory.json";
export class AIAgent {
  private client: OpenAI;
  private model: string;
  private systemPrompt: string;

  constructor(apiKey: string, systemPrompt: string, model = "gpt-4.1") {
    this.client = new OpenAI({ apiKey });
    this.systemPrompt = systemPrompt;
    this.model = model;
  }

  async run(userInput: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.systemPrompt },
        { role: "user", content: userInput },
      ],
    });

    return response.choices[0]?.message?.content ?? "";
  }
}

const backgroundAgent = new AIAgent(
  process.env.OPEN_AI_KEY!,
  "You are a helpful assistant of Ego Jinpachi, your job is to summarize the user's background information enough so Ego can identify their strengths and weaknesses.",
);
const userInfo = JSON.parse(await fs.readFile(user_info_path, "utf8"));

if (!userInfo[0].background) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const userInput = await rl.question(
    "Please give me some background information about yourself: ",
  );
  rl.close();

  const ai_response = await backgroundAgent.run(userInput);
  console.log(userInfo);
  userInfo[0].background = ai_response;

  const new_content = JSON.stringify(userInfo);

  async function writeJsonFile(filename: string, content: string) {
    try {
      await fs.writeFile(filename, content, "utf8");
      console.log(`Successfully wrote to ${filename}`);
    } catch (error) {
      console.error("Failed to write file:", error);
    }
  }

  writeJsonFile(user_info_path, new_content);
}

// modify the background key content from the userInfo.json file
export class EgoAgent {
  private client: OpenAI;
  private systemPrompt: string;
  private memory: string[];

  constructor(apiKey: string, memory: string[] = []) {
    this.client = new OpenAI({ apiKey });
    this.memory = memory;
    this.systemPrompt = `
    You are EGO, an elite performance coach inspired by Ego Jinpachi from Blue Lock.

    Your mission is to turn the user into a top freelance developer.

    Rules:
    - Be direct and analytical
    - Identify weaknesses
    - Assign missions
    - Measure performance
    `;
  }

  async run(userInput: string) {
    const response = await this.client.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        { role: "system", content: this.systemPrompt },
        { role: "user", content: userInput },
      ],
    });
    if (response.choices[0]?.message?.content) {
      this.memory.push(`User: ${userInput}`);
      this.memory.push(`Ego: ${response.choices[0].message.content}`);
      return response.choices[0].message.content;
    }
    return "";
  }

  getMemory() {
    return this.memory;
  }
}

export function generateMissionPrompt(context: string) {
  return `
User goal: Become a freelance developer.

Context:
${context}

Generate a mission for today.

Return:
- Mission
- Why it matters
- Time limit
`;
}
const memoryJson = JSON.parse(await fs.readFile(memory_path, "utf8"));
const ego_manager = new EgoAgent(
  process.env.OPEN_AI_KEY!,
  memoryJson.memory ?? [],
);

// talk with ego
// if user type the argument talk, start a chat with ego
if (process.argv.includes("talk")) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log(chalk.cyan("Talk mode started. Type 'exit' to quit."));

  while (true) {
    const userInput = await rl.question(chalk.green("You: "));

    if (userInput.trim().toLowerCase() === "exit") {
      break;
    }

    const ego_response = await ego_manager.run(userInput);
    console.log(chalk.magenta(`Ego: ${ego_response}`));
  }

  rl.close();
} else {
  const ego_response = await ego_manager.run(
    generateMissionPrompt(userInfo[0].background),
  );
  console.log(chalk.magenta(`Ego: ${ego_response}`));
}

await fs.writeFile(
  memory_path,
  JSON.stringify({ memory: ego_manager.getMemory() }, null, 2),
  "utf8",
);
