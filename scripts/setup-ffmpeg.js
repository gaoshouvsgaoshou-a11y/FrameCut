'use strict';

/**
 * Fetches the compact FFmpeg essentials build that FrameCut bundles at runtime.
 *
 * The executables are intentionally not committed to git: each is >100 MB.
 * Run this once after cloning, or let `npm run dist` run it automatically.
 *
 * Usage: node scripts/setup-ffmpeg.js
 * Default download: GitHub Release runtime mirror (the tested FFmpeg 9.1 build).
 * Override with FFMPEG_ESSENTIALS_URL for a local mirror or a gyan.dev archive.
 */

const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const vendorDir = path.join(root, 'vendor', 'ffmpeg');
const DEFAULT_URL = 'https://github.com/gaoshouvsgaoshou-a11y/FrameCut/releases/download/v1.0.0/FrameCut-FFmpeg-9.1-essentials.zip';
const sourceUrl = process.env.FFMPEG_ESSENTIALS_URL || DEFAULT_URL;

function binaryLooksValid(file, minimumBytes) {
  try {
    return fs.statSync(file).size >= minimumBytes;
  } catch {
    return false;
  }
}

function download(url, destination) {
  // Windows 10/11 and GitHub's Windows runners ship curl.exe. It gives us
  // resumable transfers and retries out of the box, which matters because
  // gyan.dev occasionally resets long-lived connections.
  const result = spawnSync('curl.exe', [
    '--location',
    '--fail',
    '--silent',
    '--show-error',
    '--ssl-no-revoke',
    '--retry', '8',
    '--retry-all-errors',
    '--retry-delay', '2',
    '--connect-timeout', '30',
    '--max-time', '900',
    '--continue-at', '-',
    '--output', destination,
    url
  ], { encoding: 'utf8', windowsHide: true, timeout: 1200000, maxBuffer: 4 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`curl.exe exited with ${result.status}: ${(result.stderr || '').trim()}`);
  }
  const bytes = fs.statSync(destination).size;
  if (bytes < 50 * 1024 * 1024) throw new Error(`Downloaded archive is unexpectedly small (${bytes} bytes).`);
  console.log(`  Downloaded ${(bytes / 1024 / 1024).toFixed(1)} MB`);
}

function runTar(args) {
  const result = spawnSync('tar.exe', args, { encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`tar.exe failed: ${(result.stderr || result.stdout || '').trim()}`);
  return result.stdout || '';
}

async function main() {
  const ffmpegTarget = path.join(vendorDir, 'ffmpeg.exe');
  const ffprobeTarget = path.join(vendorDir, 'ffprobe.exe');
  if (binaryLooksValid(ffmpegTarget, 50 * 1024 * 1024) && binaryLooksValid(ffprobeTarget, 50 * 1024 * 1024)) {
    console.log('FFmpeg runtime already present in vendor/ffmpeg.');
    return;
  }
  if (process.platform !== 'win32') {
    throw new Error('FrameCut targets Windows x64. Run this setup step on Windows (or let the Windows GitHub Actions workflow build it).');
  }
  await fsp.mkdir(vendorDir, { recursive: true });
  const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'framecut-ffmpeg-'));
  const archive = path.join(tempDir, 'ffmpeg-essentials.zip');
  try {
    console.log(`Downloading FFmpeg essentials from ${sourceUrl}`);
    download(sourceUrl, archive);
    const listing = runTar(['-tf', archive]).split(/\r?\n/).filter(Boolean);
    const ffmpegEntry = listing.find((entry) => /(^|\/)ffmpeg\.exe$/i.test(entry));
    if (!ffmpegEntry) throw new Error('The downloaded archive does not look like an FFmpeg build.');
    let prefix = '';
    let members;
    if (ffmpegEntry.endsWith('/bin/ffmpeg.exe')) {
      // Original gyan.dev archive layout: ffmpeg-<version>-essentials_build/bin/ffmpeg.exe
      prefix = ffmpegEntry.slice(0, ffmpegEntry.length - 'bin/ffmpeg.exe'.length);
      members = [
        ['bin/ffmpeg.exe', 'ffmpeg.exe'],
        ['bin/ffprobe.exe', 'ffprobe.exe'],
        ['LICENSE', 'FFMPEG-LICENSE.txt'],
        ['README.txt', 'FFMPEG-README.txt']
      ];
    } else {
      // FrameCut GitHub Release runtime mirror: ffmpeg.exe, ffprobe.exe and notices at the archive root.
      const slash = ffmpegEntry.lastIndexOf('/');
      prefix = slash >= 0 ? ffmpegEntry.slice(0, slash + 1) : '';
      members = [
        ['ffmpeg.exe', 'ffmpeg.exe'],
        ['ffprobe.exe', 'ffprobe.exe']
      ];
      const relativeEntries = listing.filter((entry) => entry.startsWith(prefix)).map((entry) => entry.slice(prefix.length));
      const licenseName = relativeEntries.find((entry) => /^(LICENSE(\.txt)?|FFMPEG-LICENSE\.txt)$/i.test(entry));
      const readmeName = relativeEntries.find((entry) => /^(README(\.txt)?|FFMPEG-README\.txt)$/i.test(entry));
      if (licenseName) members.push([licenseName, 'FFMPEG-LICENSE.txt']);
      if (readmeName) members.push([readmeName, 'FFMPEG-README.txt']);
    }
    for (const [member] of members) {
      runTar(['-xf', archive, '-C', tempDir, `${prefix}${member}`]);
    }
    for (const [member, targetName] of members) {
      const extracted = path.join(tempDir, prefix, member);
      if (!fs.existsSync(extracted)) throw new Error(`Missing ${member} in the FFmpeg archive.`);
      await fsp.copyFile(extracted, path.join(vendorDir, targetName));
    }
    if (!binaryLooksValid(ffmpegTarget, 50 * 1024 * 1024) || !binaryLooksValid(ffprobeTarget, 50 * 1024 * 1024)) {
      throw new Error('FFmpeg extraction did not produce usable binaries.');
    }
    const version = spawnSync(ffmpegTarget, ['-hide_banner', '-version'], { encoding: 'utf8', windowsHide: true });
    console.log(`Installed: ${(version.stdout || 'FFmpeg').split(/\r?\n/)[0]}`);
    console.log(`Runtime ready in ${vendorDir}`);
  } finally {
    await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(`FFmpeg setup failed: ${error.message}`);
  process.exit(1);
});
