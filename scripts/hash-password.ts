import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

async function promptForPassword(): Promise<string> {
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    const answer = await rl.question("Enter admin password (min 8 chars): ");
    return answer;
  } finally {
    rl.close();
  }
}

async function main(): Promise<void> {
  const argPassword = process.argv[2];
  const password = argPassword ?? (await promptForPassword());

  if (!password || password.length < 8) {
    process.stderr.write("Error: Password must be at least 8 characters long.\n");
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  process.stdout.write("\nAdd this line to your .env.local file:\n\n");
  process.stdout.write(`ADMIN_PASSWORD_HASH=${hash}\n\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Failed to generate hash: ${error instanceof Error ? error.message : String(error)}\n`
  );
  process.exit(1);
});
