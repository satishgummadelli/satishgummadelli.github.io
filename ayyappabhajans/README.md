# Ayyappa Bhajans

GitHub Pages serves this folder at `/ayyappabhajans/` alongside the existing blog.
No build step is needed. The three songs, their line-by-line singing cues, both
scripts, and their bilingual PDFs are in `songs/`.

## Try it locally

From the repository root, run `python3 -m http.server 8000` and open
`http://localhost:8000/ayyappabhajans/`. Click **Start rehearsal**, then copy
the devotee link into a separate tab in the same browser. Choose different scripts
in the two tabs and use **Next**, **Previous**, the song selector or any lyric line
in the lead tab. The rehearsal works in one browser and is intended for local
testing. Use Firebase for separate phones or browsers.

## Enable live rooms on phones

1. Create a Firebase project on the Spark plan, register a web app and enable
   **Authentication → Sign-in method → Anonymous**.
2. Create a **Realtime Database** in locked mode. Publish the contents of
   `database.rules.json` in its Rules tab. For a shared Firebase project, merge
   the `ayyappaBhajans` branch into the existing rules.
3. Enter the Firebase web app configuration in `firebase-config.js`, including
   the exact `databaseURL` from Realtime Database. Use the public web client
   configuration only. Add your GitHub Pages domain under Authentication's
   authorized domains if required by your project settings.
4. Publish this folder from the site's existing GitHub Pages branch. Open
   `https://satishgummadelli.github.io/ayyappabhajans/`, start a live room,
   and open the devotee link on a second device. Verify both song selection
   and line changes with different scripts selected.

The devotee link is read-only for other signed-in browser sessions. Firebase
authenticates browsers anonymously, and the database allows only the creator's
anonymous account to update the room. The shareable link contains a randomly
generated room ID. Keep the lead tab's own URL for resuming on the same
browser and keep using that browser profile so it retains the anonymous account.
Spark usage is subject to Firebase's quotas.
