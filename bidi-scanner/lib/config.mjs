// SPDX-License-Identifier: Apache-2.0
// Licensed to the Ed-Fi Alliance under one or more agreements.
// The Ed-Fi Alliance licenses this file to you under the Apache License, Version 2.0.
// See the LICENSE and NOTICES files in the project root for more information.

import { readFileSync, existsSync, statSync } from 'fs';
import { config } from './defaultConfig.mjs';

const loadJsonFile = (filePath, logger) => {
  if (!existsSync(filePath)) {
    throw Error(`Config file ${filePath} does not exist.`);
  }

  // This can occur when there is no config file, but GitHub Actions sends the
  // repository root directoy as the config file variable.
  if (statSync(filePath).isDirectory()) {
    return { exclude: [] };
  }

  logger.info(`Reading config file '${filePath}'`);
  const configContents = readFileSync(filePath, { encoding: 'utf8' });

  let optionalFile;
  try {
    optionalFile = JSON.parse(configContents);
  } catch {
    throw Error(`Config file ${filePath} contains invalid JSON.`);
  }

  if (optionalFile === null || typeof optionalFile !== 'object' || Array.isArray(optionalFile)) {
    throw Error(`Invalid config file ${filePath}: it must contain a JSON object.`);
  }

  if (!Array.isArray(optionalFile.exclude)) {
    throw Error(`Invalid config file ${filePath}: 'exclude' must be an array.`);
  }

  if ('maxFileSizeBytes' in optionalFile) {
    const { maxFileSizeBytes } = optionalFile;
    if (!Number.isSafeInteger(maxFileSizeBytes) || maxFileSizeBytes <= 0) {
      throw Error(`Invalid config file ${filePath}: 'maxFileSizeBytes' must be a positive whole number of bytes.`);
    }
  }

  return optionalFile;
};

// Returns `{ exclude, maxFileSizeBytes }`: the default excludes plus any from
// the optional config file, and the file's size limit or the default one.
const readConfig = (optionalConfigFile, logger) => {
  if (optionalConfigFile) {
    const optionalConfig = loadJsonFile(optionalConfigFile, logger);
    return {
      exclude: [...config.exclude, ...optionalConfig.exclude],
      maxFileSizeBytes: optionalConfig.maxFileSizeBytes ?? config.maxFileSizeBytes,
    };
  }

  return { exclude: config.exclude, maxFileSizeBytes: config.maxFileSizeBytes };
};

export { readConfig };
