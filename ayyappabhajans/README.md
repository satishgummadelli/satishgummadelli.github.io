# Ayyappa Bhajans

GitHub Pages serves this folder at `/ayyappabhajans/`. Tap
**Share Now Singing** once to send the homepage link. The homepage follows the
current selection and each reader chooses Telugu script or English-letter pronunciation.

The song catalogue pairs both scripts and keeps verse starts and singer cues.
The bilingual PDFs are retained in `songs/`. The mobile reader displays lyrics
directly on the page.

## Test locally

Run `python3 -m http.server 8000` from the repository root, then open
`http://localhost:8000/ayyappabhajans/`. Use **Share Now Singing** and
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
4. Publish the site, choose **Start live room**, then use **Share Now Singing**. Test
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
Gist owner. Copy a song ID, open the linked Gist editor, paste it as the only
line in `now-singing.txt`, and save. The song ID is publicly readable via its
link, and the owner's GitHub account controls edits. The homepage checks the
setting every 20 seconds. The permanent homepage link follows the current choice.
Older song-specific links still open the song named in the URL.

Use **Choose song** to read any song independently. **Now Singing** returns to the current selection.
