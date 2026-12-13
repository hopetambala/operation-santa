# Packet font

`OperationSantaPacket.ttf` is the local, print-only TrueType face for jsPDF. It includes the original Noto Sans Regular glyphs and advance widths and 41,692 additional Unicode BMP mappings from Noto Sans CJK SC at weight 400. The font covers Chinese, kana, hangul and fullwidth punctuation. jsPDF embeds outlines used by the document. No font download or operating-system fallback is required during printing. Supplementary-plane Han characters exceed the existing jsPDF UTF-16 encoder’s coverage.

The artifact is 13,753,628 bytes. Its SHA-256 is `4d42b0a624bb97abae353b0955a0469c6b13765416ac757da9c17b25a3b28fee`. The original Latin face is the existing `NotoSans-Regular.ttf` under [its OFL](LICENSE). The CJK outlines come from the [pinned Noto Sans CJK source](https://github.com/notofonts/noto-cjk/blob/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans/Variable/TTF/NotoSansCJKsc-VF.ttf) under [its OFL](NotoSansCJK-OFL.txt). Both licenses permit modification and redistribution. The combined face uses its own family name.

To regenerate, use Python with FontTools 4.69.1 and run `python scripts/build-packet-font.py /path/to/NotoSansCJKsc-VF.ttf` from the repository root. The script verifies the input SHA-256 and selects coverage from the fonts’ character maps independently of season data.
