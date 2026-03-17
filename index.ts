import OpenAI from "openai";
import readline from 'node:readline/promises';
import fs from 'node:fs/promises'
import dotenv from "dotenv"

dotenv.config();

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

const backgroundAgent = new AIAgent(process.env.OPEN_AI_KEY, "You are a helpful assistant of Ego Jinpachi, your job is to summarize the user's background information enough so Ego can identify their strengths and weaknesses.");
const userInfo = JSON.parse(await fs.readFile('/home/martin-morel/Desktop/ego/userInfo.json', 'utf8'));

if (!userInfo[0].background) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  const userInput = await rl.question('Please give me some background information about yourself: ') 
  rl.close()
  
  const ai_response = await backgroundAgent.run(userInput);
  console.log(userInfo)
  userInfo[0].background = ai_response;
  
  const new_content = JSON.stringify(userInfo);
  
  async function writeJsonFile(filename: string, content: string) {
      try {
          await fs.writeFile(filename, content, 'utf8');
          console.log(`Successfully wrote to ${filename}`);
      } catch (error) {
          console.error('Failed to write file:', error);
      }
  }
  
  writeJsonFile('/home/martin-morel/Desktop/ego/userInfo.json', new_content);
}

// modify the background key content from the userInfo.json file

export class EgoAgent {
  private client: OpenAI;
  private systemPrompt: string;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });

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
        { role: "user", content: userInput }
      ]
    });

    return response.choices[0].message.content;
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

const ego_response = await new EgoAgent(process.env.OPEN_AI_KEY).run(generateMissionPrompt(userInfo[0].background));

console.log(ego_response)