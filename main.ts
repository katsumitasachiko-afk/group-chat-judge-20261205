import {
  chmodSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TextDecoder } from "node:util";

try {
  const sourceBytes = readFileSync(new URL("./entry.txt", import.meta.url));
  const source = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(sourceBytes);
  if (!source.endsWith("\n")) {
    throw new Error("entry.txt must end with exactly one LF.");
  }

  const name = source.slice(0, -1);
  const characterCount = [...name].length;

  if (characterCount < 1 || characterCount > 140) {
    throw new Error(
      `entry.txt must contain 1–140 Unicode code points; found ${characterCount}.`,
    );
  }

  if (name.trim().length === 0) {
    throw new Error("entry.txt must not contain only whitespace.");
  }

  if (/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(name)) {
    throw new Error(
      "entry.txt must contain one line, with no control, formatting, or line-separator characters and exactly one final LF.",
    );
  }

  const configuredOutputDirectory = process.env.MAKEFUN_OUTPUT_DIR;
  let outputDirectory;

  if (configuredOutputDirectory === undefined) {
    outputDirectory = fileURLToPath(new URL("./output/", import.meta.url));
    mkdirSync(outputDirectory, { recursive: true, mode: 0o755 });
  } else {
    if (configuredOutputDirectory.length === 0) {
      throw new Error(
        "MAKEFUN_OUTPUT_DIR is set but empty; supply an existing output directory.",
      );
    }

    if (!statSync(configuredOutputDirectory).isDirectory()) {
      throw new Error("MAKEFUN_OUTPUT_DIR must name an existing directory.");
    }

    outputDirectory = configuredOutputDirectory;
  }

  const outputPath = join(outputDirectory, "entry.txt");
  writeFileSync(outputPath, sourceBytes, { mode: 0o644 });
  chmodSync(outputPath, 0o644);
  process.stdout.write(sourceBytes);
} catch (failure) {
  const detail = failure instanceof Error ? failure.message : String(failure);
  process.stderr.write(`Cannot produce the group chat name: ${detail}\n`);
  process.exitCode = 1;
}
