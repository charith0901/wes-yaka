# වෙස් යකා

**අපි අතරේ යකෙක් ඉන්නවා**

## ෆෝන් එකෙන් GitHub Pages එකට දාන හැටි

zip එක extract කරන්න ඕන නෑ.

1. ෆෝන් එකේ බ්‍රවුසර් එකෙන් github.com අරින්න. බ්‍රවුසර් මෙනු එකෙන් **Desktop site** දාන්න.
2. උඩ **+** ඔබලා **New repository** තෝරන්න. නම `wes-yaka` කියලා දෙන්න. **Public** තෝරලා **Create repository** ඔබන්න.
3. **uploading an existing file** ඔබන්න. `wes-yaka.zip` තෝරලා **Commit changes** ඔබන්න.
4. **Settings → Pages** යන්න. **Source** එකට **GitHub Actions** තෝරන්න.
5. **Code** එකට ආපහු ගිහින් **Add file → Create new file** ඔබන්න. නම `.github/workflows/pages.yml` කියලා ගහන්න.
6. මේ පිටුවේ පහළ තියෙන **Workflow** කොටස copy කරලා ඒකට දාලා **Commit changes** ඔබන්න.
7. විනාඩි දෙකක් විතර ඉන්න. **Actions** ටැබ් එකේ කොළ පාට හරි ලකුණක් ආවම `https://ඔබේ-නම.github.io/wes-yaka/` අරින්න.

### කොම්පියුටර් එකකින් නම්

1. zip එක extract කරන්න.
2. repository එකේ **uploading an existing file** ඔබලා, extract කරපු ෆයිල් සහ ෆෝල්ඩර් ඔක්කොම ඇදලා දාන්න. **Commit changes** ඔබන්න.
3. **Settings → Pages** එකේ **Branch** එකට `main`, ෆෝල්ඩර් එකට `/ (root)` තෝරලා **Save** ඔබන්න.
4. `index.html` එකේ `charith0901.github.io/wes-yaka` වෙනුවට ඔබේ ලිපිනය දාන්න. ෆෝන් ක්‍රමයේදී මේක ඉබේම වෙනවා.

### සෙල්ලම් කරන හැටි

- එක්කෙනෙක් **කාමරයක් හදන්න** ඔබලා ලින්ක් එක යවන්න. අනිත් අය ඒ ලින්ක් එක අරින්න.
- සෙල්ලම ඉවර වෙනකම් කාමරේ හදපු කෙනා පිටුව වහන්න එපා.
- තනියම පුරුදු වෙන්න ඉන්ටර්නෙට් ඕන නෑ. ඒත් එක පාරක්වත් ඉන්ටර්නෙට් එක්ක පිටුව අරින්න ඕන.

### වෙනස් කරන්න පුළුවන් දේවල්

| මොකක්ද | කොහෙද |
|---|---|
| ලින්ක් එකේ පින්තූරේ | `icons/preview.jpg` |
| වචන | `js/lang.js` |
| ඔබේ කටහඬ | `audio/voice/README.md` බලන්න |
| STUN සහ TURN | `js/config.js` |

ෆෝන් ක්‍රමයෙන් දැම්මා නම්, වෙනස් කරපු ෆයිල් එක repository එකේ `changes` ෆෝල්ඩර් එකට එකම නමින් දාන්න. උදාහරණයක් විදිහට `changes/js/config.js`.

සමහර මොබයිල් නෙට්වර්ක්වල යාළුවන්ට එකතු වෙන්න බැරි වෙන්න පුළුවන්. එහෙම වුණොත් TURN සේවාවකින් ගිණුමක් අරන් `js/config.js` එකට දාන්න.

---

# Wes Yaka

**There is a yaka among us**

## Put it on GitHub Pages from a phone

You do not need to extract the zip.

1. Open github.com in your phone's browser and turn on **Desktop site** in the browser menu.
2. Tap **+**, then **New repository**. Name it `wes-yaka`, choose **Public** and tap **Create repository**.
3. Tap **uploading an existing file**, pick `wes-yaka.zip` and tap **Commit changes**.
4. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
5. Go back to **Code**, tap **Add file → Create new file** and type the name `.github/workflows/pages.yml`.
6. Paste the workflow below into it and tap **Commit changes**.
7. Wait about two minutes. When the **Actions** tab shows a green tick, open `https://your-name.github.io/wes-yaka/`.

### From a computer instead

1. Extract the zip.
2. In the repository choose **uploading an existing file**, drag in all the extracted files and folders, then choose **Commit changes**.
3. In **Settings → Pages** set **Branch** to `main` and the folder to `/ (root)`, then choose **Save**.
4. In `index.html` replace `charith0901.github.io/wes-yaka` with your own address. The phone way does this for you.

### Workflow

```yaml
name: Pages
on:
  workflow_dispatch:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
    steps:
      - uses: actions/checkout@v6
      - run: |
          unzip -q wes-yaka.zip -d site
          if [ -d changes ]; then cp -r changes/. site/; fi
          sed -i "s#https://charith0901.github.io/wes-yaka/#https://${GITHUB_REPOSITORY_OWNER}.github.io/${GITHUB_REPOSITORY#*/}/#g" site/index.html
      - uses: actions/upload-pages-artifact@v4
        with:
          path: site
      - uses: actions/deploy-pages@v4
```

### Playing

- One person taps **කාමරයක් හදන්න** and sends the link. The others open it.
- The person who made the room must keep the page open until the match ends.
- Practising alone works with no connection, once the page has been opened online at least once.

### Things you can change

| What | Where |
|---|---|
| Link preview picture | `icons/preview.jpg` |
| Words | `js/lang.js` |
| Your recorded voice lines | See `audio/voice/README.md` |
| STUN and TURN servers | `js/config.js` |

If you used the phone way, put a changed file in a folder called `changes` with the same path, such as `changes/js/config.js`.

On some mobile networks friends may fail to join. If that happens, get an account with a TURN service and add its address, username and password to `js/config.js`.

### Desktop keys

W A S D or arrow keys move, Shift run, mouse look, left click throw, right click or F use (pick up, open doors, catch), Q ability, R change form, G put down, T torch, M map, C quick chat, V microphone, P pause, 1 to 3 choose an item.

Every key except 1 to 3 can be changed in Settings, under Controls.

### Libraries

Three.js 0.188.0 and PeerJS 1.5.5, both MIT. Noto Sans Sinhala and Abhaya Libre, SIL Open Font License. Licences are next to the files.
