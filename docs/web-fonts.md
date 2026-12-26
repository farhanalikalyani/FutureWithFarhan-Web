# Web fonts

`assets/fonts/web` holds smaller copies of the app fonts for the website, made with
`pyftsubset` (`pip install fonttools brotli`):

- Text fonts, from `@expo-google-fonts`: `--flavor=woff2 --layout-features=kern,ccmp,locl,mark,mkmk,liga,tnum
  --unicodes=U+0020-024F,U+02B0-0304,U+0370-03FF,U+2000-206F,U+2070-209F,U+20A0-20CF,U+2100-218F,U+2190-22FF,U+2300-23FF,U+2500-27BF,U+FB01-FB02,U+FFFD`
- Icons, from `Ionicons.ttf` in `@expo/vector-icons`: every icon except `-sharp` ones and
  `logo-` ones the code does not use.

Make them again after updating either package or before using a left-out icon.
A character that is not in a file is drawn in a system font.
