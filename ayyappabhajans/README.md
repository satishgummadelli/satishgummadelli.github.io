# Ayyappa Bhajans

GitHub Pages serves this folder at `/ayyappabhajans/`. Select a song and tap
**Share song** to send a direct link. The recipient opens that song and chooses
Telugu script or English-letter pronunciation. Links to individual songs work
with GitHub Pages alone. Share a new song link when the selection changes.

The song catalogue pairs both scripts and keeps verse starts and singer cues.
The bilingual PDFs are retained in `songs/`. The mobile reader displays lyrics
directly on the page.

## Test locally

Run `python3 -m http.server 8000` from the repository root, then open
`http://localhost:8000/ayyappabhajans/`. Select a song, use **Share song**, and
open the shared URL in a second browser. Try different scripts in each.

## Enable automatic song changes on a shared live link

1. Create a Firebase project on the Spark plan, register a web app and enable
   **Authentication → Sign-in method → Anonymous**.
2. Create a **Realtime Database** in locked mode and publish
   `database.rules.json`. If sharing an existing database, merge its
   `ayyappaBhajans` branch into the current rules.
3. Enter the public Firebase web app configuration in `firebase-config.js`,
   including the exact `databaseURL`. Add the GitHub Pages domain to Firebase
   Authentication's authorized domains if required.
4. Publish the site, choose **Start live room**, then use **Share song**. Test
   with a separate phone. Keep the lead URL private. The lead changes only the
   active song, and each viewer reads the full lyrics in their chosen script.

Firebase authenticates browsers anonymously. Database rules allow only the
creator's account to change the active song. Firebase quotas apply.

In a live room, the lead's scroll position follows verse boundaries. A follower
who changes script stays on the shared verse. To rehearse without a Firebase
project, open `/ayyappabhajans/?rehearsal=1` and use the shared room link in a
second tab of the same browser. Cross-device scroll following needs Firebase.

## Change Now singing

Open `/ayyappabhajans/admin/` on your phone while signed into GitHub as the
repository owner. Copy a song ID, open the linked GitHub editor, paste it as
the only line in `songs/now-singing.txt`, and commit to the publishing branch.
GitHub repository permissions secure the edit. The public homepage checks the
current selection every 20 seconds. A shared song link remains pinned to the
song it names and offers the two script choices.
