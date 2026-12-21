# Third-party notices

FrameCut bundles the following third-party components. Their licenses apply to
those components; the MIT license in `LICENSE` applies to FrameCut's own code.

| Component | Version / source | License | Included notice |
| --- | --- | --- | --- |
| Electron | 45.8.2, electronjs.org | MIT | Electron's license files are included with the Electron runtime in the installed application |
| FFmpeg / FFprobe | 9.1 essentials build, gyan.dev/ffmpeg/builds | GNU GPL v3 | `vendor/ffmpeg/FFMPEG-LICENSE.txt`, `vendor/ffmpeg/FFMPEG-README.txt` |
| Noto Sans SC (variable) | Google / Adobe, SIL OFL 1.1 | SIL Open Font License 1.1 | `src/renderer/assets/fonts/NotoSansSC-VF.ttf` |
| ZCOOL QingKe HuangYou (display subset) | ZCOOL, SIL OFL 1.1, Google Fonts | SIL Open Font License 1.1 | `src/renderer/assets/fonts/zcool-display.woff2` |

## FFmpeg

The bundled FFmpeg binaries are an unmodified copy of the `essentials_build`
archive published at <https://www.gyan.dev/ffmpeg/builds/>. FFmpeg is a
separate executable invoked as a child process; it is not linked into
FrameCut's source code. The corresponding source code is available from
<https://ffmpeg.org/download.html> and from the build publisher linked above.
FFmpeg is licensed under the GNU General Public License version 3; see the
bundled `FFMPEG-LICENSE.txt` for the full terms. The bundled README describes
the exact build configuration.

## Fonts

Noto Sans SC and ZCOOL QingKe HuangYou are distributed under the SIL Open Font
License, Version 1.1 (<https://openfontlicense.org/>). The fonts are bundled
for interface rendering only. The ZCOOL font file in this project is a glyph
subset generated for FrameCut's fixed display text. Noto Sans SC is included
unmodified.

Electron's MIT license and the Chromium/third-party licenses are shipped by
Electron inside the packaged runtime.
