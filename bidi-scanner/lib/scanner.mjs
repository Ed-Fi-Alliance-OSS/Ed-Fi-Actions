// SPDX-License-Identifier: Apache-2.0
// Licensed to the Ed-Fi Alliance under one or more agreements.
// The Ed-Fi Alliance licenses this file to you under the Apache License, Version 2.0.
// See the LICENSE and NOTICES files in the project root for more information.

import { statSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { globSync } from 'glob';
import { hasTrojanSource } from './detector.mjs';
import { config } from './defaultConfig.mjs';

const scanDirectory = (directory, recursive, ignore, logger, maxFileSizeBytes = config.maxFileSizeBytes) => {
  let found = false;

  const root = resolve(directory);
  const pattern = recursive ? '**' : '*';
  logger.info(`Scanning from '${root}'`);

  // Pass `cwd: root` (rather than embedding the absolute path in the glob
  // pattern) so that glob's `ignore` matching - which resolves relative
  // patterns like `**/*.png` against the path relative to `cwd` - is anchored
  // to the scanned directory instead of the process's current working
  // directory. Otherwise, ignore patterns silently fail to match whenever the
  // scanned directory isn't an ancestor/descendant of process.cwd(), since
  // the resulting relative path (e.g. `../../other/file.cs`) can't match a
  // `**/...` glob.
  const files = globSync(pattern, { cwd: root, ignore, absolute: true });
  const skipped = [];

  files.forEach((fullPath) => {
    // A file that cannot be read (for example a symlink whose target is
    // missing, or a file too large to hold as one string) is skipped, so that
    // one bad file does not stop the rest of the scan.
    try {
      // Use statSync (not lstatSync) so symlinks are followed rather than skipped
      const stat = statSync(fullPath);

      if (!stat.isFile()) return;

      if (stat.size > maxFileSizeBytes) {
        skipped.push(`'${fullPath}': file size ${stat.size} bytes exceeds ${maxFileSizeBytes}-byte limit`);
        return;
      }

      logger.debug(`Scanning file ${fullPath}`);

      const findings = hasTrojanSource({ sourceText: readFileSync(fullPath) });
      if (findings.length > 0) {
        findings.forEach(({ codePoint, line, column }) => {
          logger.error(
            `File '${fullPath}' line ${line}, col ${column}: bidirectional character ${codePoint} / possible Trojan Source attack.`,
          );
        });
        found = true;
      }
    } catch (error) {
      skipped.push(`'${fullPath}': could not be read (${error.message})`);
    }
  });

  // One warning for all skipped files: GitHub shows at most 10 warning
  // annotations per step, so a warning per file could hide some of them.
  if (skipped.length > 0) {
    const count = skipped.length === 1 ? '1 file was' : `${skipped.length} files were`;
    logger.warn(`${count} skipped and not scanned for bidirectional characters:\n${skipped.join('\n')}`);
  }

  return found;
};

export { scanDirectory };
