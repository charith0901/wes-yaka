# කටහඬවල් / Voice lines

1. ෆෝන් එකෙන් වචන ටික රෙකෝඩ් කරන්න. එක වාක්‍යයකට එක ෆයිල් එකක්. තත්පර දෙකක් විතර ඇති.
2. ෆයිල් ටික මේ ෆෝල්ඩර් එකට දාන්න. නම ඉංග්‍රීසියෙන් දෙන්න, උදාහරණයක් විදිහට `come.m4a`.
3. `voices.json` එක අරින්න. හරි වචනේ ඉස්සරහ තියෙන `""` ඇතුළේ ෆයිල් එකේ නම ලියන්න: `"come": "come.m4a"`
4. හිස් තැන් එහෙමම තියන්න. එතකොට Gemini කටහඬ ඇහෙනවා.

1. Record each line on your phone, one file per line, about two seconds long.
2. Put the files in this folder with English names, such as `come.m4a`.
3. Open `voices.json` and write the file name between the quotes: `"come": "come.m4a"`
4. Leave a slot empty and the Gemini voice plays instead.

`.m4a` and `.mp3` work on every phone.

ඔබේ රෙකෝඩ් එකක් තියෙනවා නම් සිංහලෙන් සෙල්ලම් කරද්දි ඇහෙන්නේ ඒක. නැත්නම් Gemini කටහඬ ඇහෙනවා. `revealYaka` එක ළඟ ඉන්න අයටත් ඇහෙන්න පුළුවන්, ඒ නිසා ඒක පරිස්සමෙන් දාන්න.

Your recording wins when the game is in Sinhala. An empty slot uses the Gemini voice in `lines-si.bin` or `lines-en.bin` (`lines.json` says where each line starts). Be careful with `revealYaka`: people sitting nearby can hear it from the phone.

| Slot | Line |
|---|---|
| come | මෙහෙට එන්න! |
| foundMask | මට වෙස් මුහුණක් හම්බුණා! |
| run | දුවන්න! |
| thatIsYaka | මෙයා තමයි යකා! |
| notMe | මම නෙමෙයි! |
| saveMe | මාව බේරගන්න! |
| revealVillager | ඔබ ගම්වැසියෙක් |
| revealYaka | ඔබයි යකා! |
| blackout | පහන් නිවුණා! බිම්ගෙට දුවන්න! |
| villagersWin | ගම්මු දිනුවා! |
| yakaWins | යකා දිනුවා! |
