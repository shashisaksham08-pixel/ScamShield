import { analyzeWithJev } from "./jev-engine.js";

async function runTests() {
  const messages = [
    "You are under digital arrest. Transfer Rs 50000 immediately to avoid jail.",
    "Congratulations! You won a lottery. Pay Rs 2000 to claim your prize.",
    "Hey, are we meeting for lunch tomorrow?"
  ];

  for (const message of messages) {
    console.log("\nMESSAGE:", message);

    const result = await analyzeWithJev(message);

    console.log(JSON.stringify(result, null, 2));
  }
}

runTests();