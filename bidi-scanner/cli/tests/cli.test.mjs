// SPDX-License-Identifier: Apache-2.0
// Licensed to the Ed-Fi Alliance under one or more agreements.
// The Ed-Fi Alliance licenses this file to you under the Apache License, Version 2.0.
// See the LICENSE and NOTICES files in the project root for more information.

import { resolve, join, dirname } from 'path';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'fs';
import { tmpdir } from 'os';
import { jest } from '@jest/globals';
import { fileURLToPath } from 'url';
import { processFiles } from '../cli.mjs';

const filename = fileURLToPath(import.meta.url);
const thisDirectory = dirname(filename);

const mockLogger = {
  fatal: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
  trace: jest.fn(),
  child: () => mockLogger,
  mockClear: () => {
    mockLogger.fatal.mockClear();
    mockLogger.error.mockClear();
    mockLogger.warn.mockClear();
    mockLogger.info.mockClear();
    mockLogger.debug.mockClear();
    mockLogger.trace.mockClear();
  },
};

describe('when testing for bidirectional (bidi) characters', () => {
  describe('given a log level and a logger without setLevel', () => {
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, ['-d', resolve(join(thisDirectory, '..')), '--recursive=false', '-l', 'debug']);
    });

    it('exits with code 0', () => {
      expect(exitCode).toBe(0);
    });

    it('does not log any errors', () => {
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('given the input directory does not exist', () => {
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, ['-d', 'fake']);
    });

    it('exits with code 2', () => {
      expect(exitCode).toBe(2);
    });

    it('logs to info', () => {
      expect(mockLogger.info).toHaveBeenCalled();
    });

    it('logs an error', () => {
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe('given valid arguments, default config, not recursive, and no bidi chars', () => {
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, ['-d', resolve(join(thisDirectory, '..')), '-r', false]);
    });

    it('exits with code 0', () => {
      expect(exitCode).toBe(0);
    });

    it('logs to info', () => {
      expect(mockLogger.info).toHaveBeenCalled();
    });

    it('does not log any errors', () => {
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('given valid arguments, default config, and there is a bidi char in a js file', () => {
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, ['-d', resolve(join(thisDirectory, 'true-trojan-js'))]);
    });

    it('exits with code 1', () => {
      expect(exitCode).toBe(1);
    });

    it('logs an error', () => {
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe('given valid arguments, default config, and there is a bidi char in an other file', () => {
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, ['-d', resolve(join(thisDirectory, 'true-trojan-other'))]);
    });

    it('exits with code 1', () => {
      expect(exitCode).toBe(1);
    });

    it('logs an error', () => {
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe('given valid arguments, default config, and there is a bidi char in an ai file', () => {
    // *.ai is part of the default configuration and thus should be ignored.
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, ['-d', resolve(join(thisDirectory, 'true-trojan-ai'))]);
    });

    it('exits with code 0', () => {
      expect(exitCode).toBe(0);
    });

    it('does not log an error', () => {
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('given valid arguments, default config, and there is a bidi char in a pbix file', () => {
    // *.pbix is part of the default configuration and thus should be ignored.
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, ['-d', resolve(join(thisDirectory, 'pbix'))]);
    });

    it('exits with code 0', () => {
      expect(exitCode).toBe(0);
    });

    it('does not log an error', () => {
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('given valid arguments, custom globbed config, recursive, and there is a bidi char in an other file', () => {
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, [
        '-d',
        resolve(join(thisDirectory, 'true-trojan-other')),
        '-c',
        resolve(join(thisDirectory, 'custom-globbed.json')),
        '-r',
        'true',
      ]);
    });

    it('exits with code 0', () => {
      expect(exitCode).toBe(0);
    });

    it('does not log an error', () => {
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('given valid arguments, custom globbed config, recursive, and there is a bidi char in a nested other file', () => {
    // This is really testing the globbing - the "globbed" custom file excludes
    // *.other in _all_ directories
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, [
        '-d',
        resolve(join(thisDirectory, 'nesting')),
        '-c',
        resolve(join(thisDirectory, 'custom-globbed.json')),
        '-r',
        'true',
      ]);
    });

    it('exits with code 0', () => {
      expect(exitCode).toBe(0);
    });

    it('does not log an error', () => {
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('given valid arguments, custom flat config, recursive, and there is a bidi char in a nested other file', () => {
    // This is really testing the globbing - the "flat" custom file excludes
    // *.other only in parent dir, but the error is nested. Thus the scanner
    // should flag this error.
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, [
        '-d',
        resolve(join(thisDirectory, 'nesting')),
        '-c',
        resolve(join(thisDirectory, 'custom-flat.json')),
        '-r',
        'true',
      ]);
    });

    it('exits with code 1', () => {
      expect(exitCode).toBe(1);
    });

    it('logs an error', () => {
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe('given valid arguments, default config, not recursive, and there is a bidi char in a nested other file', () => {
    // Unlike the prior test, recursion is disabled - thus the scanner will
    // never see the nested file and simply does not test it.
    let exitCode = 0;

    beforeAll(async () => {
      mockLogger.mockClear();

      exitCode = processFiles(mockLogger, ['-d', resolve(join(thisDirectory, 'nesting')), '-r', 'false']);
    });

    it('exits with code 0', () => {
      expect(exitCode).toBe(0);
    });

    it('logs an error', () => {
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('given a custom config excluding a file, and the scanned directory is outside of the current working directory tree', () => {
    // Regression test: glob's `ignore` option matches relative patterns
    // against the path relative to process.cwd(), not the scanned directory.
    // A directory scanned from outside the cwd tree (e.g. under the OS temp
    // dir) previously produced a relative path like `../foo/bar.cs`, which a
    // `**/...` ignore pattern can never match.
    let exitCode = 0;
    let tempDir;

    beforeAll(async () => {
      mockLogger.mockClear();

      tempDir = mkdtempSync(join(tmpdir(), 'bidi-scanner-test-'));
      writeFileSync(join(tempDir, 'excluded.other'), `before ${String.fromCodePoint(0x202e)} after`);

      const configFile = join(tempDir, 'config.json');
      writeFileSync(configFile, JSON.stringify({ exclude: ['**/*.other'] }));

      exitCode = processFiles(mockLogger, ['-d', tempDir, '-c', configFile]);
    });

    afterAll(() => {
      rmSync(tempDir, { recursive: true, force: true });
    });

    it('exits with code 0', () => {
      expect(exitCode).toBe(0);
    });

    it('does not log an error', () => {
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('file size limit', () => {
    // "before " (7 bytes) + U+202E (3 bytes in UTF-8) + " after" (6 bytes)
    const trojanLine = `before ${String.fromCodePoint(0x202e)} after`;
    const trojanLineBytes = 16;
    const tenMiB = 10 * 1024 * 1024;

    let tempDir;

    // Scans a temp directory holding one file with a bidi char, using a config
    // file built from `configOverrides`.
    const scanWithConfig = (fileContents, configOverrides) => {
      tempDir = mkdtempSync(join(tmpdir(), 'bidi-scanner-size-'));
      const scanDir = join(tempDir, 'scan');
      mkdirSync(scanDir);
      writeFileSync(join(scanDir, 'sample.xml'), fileContents);

      const configFile = join(tempDir, 'config.json');
      writeFileSync(configFile, JSON.stringify({ exclude: [], ...configOverrides }));

      return processFiles(mockLogger, ['-d', scanDir, '-c', configFile]);
    };

    beforeEach(() => mockLogger.mockClear());

    afterEach(() => {
      rmSync(tempDir, { recursive: true, force: true });
    });

    it('skips a file over 10 MiB when maxFileSizeBytes is not set', () => {
      const exitCode = scanWithConfig('a'.repeat(tenMiB) + trojanLine, {});

      expect(exitCode).toBe(0);
      expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining('sample.xml'));
    });

    it('scans a file over 10 MiB when maxFileSizeBytes is larger than the file', () => {
      const exitCode = scanWithConfig('a'.repeat(tenMiB) + trojanLine, { maxFileSizeBytes: 2 * tenMiB });

      expect(exitCode).toBe(1);
      expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('U+202E'));
    });

    it('skips a file larger than a maxFileSizeBytes below the default', () => {
      const exitCode = scanWithConfig(trojanLine, { maxFileSizeBytes: trojanLineBytes - 1 });

      expect(exitCode).toBe(0);
      expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining('sample.xml'));
    });

    it('scans a file whose size equals maxFileSizeBytes', () => {
      const exitCode = scanWithConfig(trojanLine, { maxFileSizeBytes: trojanLineBytes });

      expect(exitCode).toBe(1);
    });

    it.each([['50MB'], [0], [-1], [1.5], [null]])('rejects maxFileSizeBytes of %p', (value) => {
      const exitCode = scanWithConfig('clean', { maxFileSizeBytes: value });

      expect(exitCode).toBe(2);
      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringContaining('maxFileSizeBytes') }),
      );
    });
  });

  describe('skipped files', () => {
    const trojanLine = `before ${String.fromCodePoint(0x202e)} after`;

    let tempDir;
    let scanDir;

    beforeEach(() => {
      mockLogger.mockClear();
      tempDir = mkdtempSync(join(tmpdir(), 'bidi-scanner-skip-'));
      scanDir = join(tempDir, 'scan');
      mkdirSync(scanDir);
    });

    afterEach(() => {
      rmSync(tempDir, { recursive: true, force: true });
    });

    const scanWithLimit = (maxFileSizeBytes) => {
      const configFile = join(tempDir, 'config.json');
      writeFileSync(configFile, JSON.stringify({ exclude: [], maxFileSizeBytes }));
      return processFiles(mockLogger, ['-d', scanDir, '-c', configFile]);
    };

    it('reports every skipped file in a single warning', () => {
      // GitHub shows at most 10 warning annotations per step, so one warning
      // per skipped file can hide some of them.
      ['one.xml', 'two.xml', 'three.xml'].forEach((name) => writeFileSync(join(scanDir, name), 'more than five bytes'));

      const exitCode = scanWithLimit(5);

      expect(exitCode).toBe(0);
      expect(mockLogger.warn).toHaveBeenCalledTimes(1);
      const [message] = mockLogger.warn.mock.calls[0];
      expect(message).toContain('3 files were skipped');
      ['one.xml', 'two.xml', 'three.xml'].forEach((name) => expect(message).toContain(name));
    });

    it('does not warn when no file is skipped', () => {
      writeFileSync(join(scanDir, 'small.xml'), 'clean');

      const exitCode = scanWithLimit(1024);

      expect(exitCode).toBe(0);
      expect(mockLogger.warn).not.toHaveBeenCalled();
    });

    // Creating a symlink needs extra privileges on Windows; CI runs on Linux.
    const canSymlink = (() => {
      const probeDir = mkdtempSync(join(tmpdir(), 'bidi-scanner-probe-'));
      try {
        symlinkSync(join(probeDir, 'missing'), join(probeDir, 'link'));
        return true;
      } catch {
        return false;
      } finally {
        rmSync(probeDir, { recursive: true, force: true });
      }
    })();

    (canSymlink ? it : it.skip)('skips a file it cannot read and still scans the others', () => {
      // A symlink whose target does not exist cannot be opened. Names are
      // chosen so the broken link sorts before the file with the bidi char.
      symlinkSync(join(scanDir, 'missing.txt'), join(scanDir, 'a-broken-link.txt'));
      writeFileSync(join(scanDir, 'z-trojan.txt'), trojanLine);

      const exitCode = scanWithLimit(1024);

      expect(exitCode).toBe(1);
      expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('z-trojan.txt'));
      expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining('a-broken-link.txt'));
    });
  });

  describe('config file contents', () => {
    let tempDir;

    beforeEach(() => {
      mockLogger.mockClear();
      tempDir = mkdtempSync(join(tmpdir(), 'bidi-scanner-config-'));
    });

    afterEach(() => {
      rmSync(tempDir, { recursive: true, force: true });
    });

    it.each([['null'], ['[]'], ['5'], ['"text"']])('rejects a config file containing %s', (json) => {
      const configFile = join(tempDir, 'config.json');
      writeFileSync(configFile, json);

      const exitCode = processFiles(mockLogger, ['-d', tempDir, '-c', configFile]);

      expect(exitCode).toBe(2);
      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringContaining('must contain a JSON object') }),
      );
    });
  });
});
