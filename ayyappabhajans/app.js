import { isLiveConfigured, newId, openRoom } from "./rooms.js";

const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const roomId = params.get("room");
const wantsControl = params.get("lead") === "1";
const labels = {
  en: { lead: "Ayyappa Swamulu", devotees: "Devotees", together: "Together" },
  te: { lead: "అయ్యప్ప స్వాములు", devotees: "భక్తులు", together: "కలిసి" }
};
let language = params.get("lang") === "te" || (!params.has("lang") && localStorage.getItem("bhakti-script") === "te") ? "te" : "en";
let songs, song, line = 0, connection, state;
let writing = false;
let initialized = false;
const mayControl = () => wantsControl && state?.owner === connection?.owner && Boolean(state);

function lyricContent(container, row) {
  const role = document.createElement("span");
  role.className = "role";
  role.textContent = labels[language][row.role];
  container.dataset.role = row.role;
  container.lang = language;
  container.replaceChildren(role, document.createTextNode(row[language]));
}

function render() {
  const controller = mayControl();
  const following = Boolean(roomId);
  el("english").setAttribute("aria-pressed", String(language === "en"));
  el("telugu").setAttribute("aria-pressed", String(language === "te"));
  el("headline").textContent = language === "te" ? "అయ్యప్ప భజనలు" : "Ayyappa Bhajans";
  el("headline").lang = language;
  el("title").textContent = song.title[language];
  el("title").lang = language;
  el("pdf").href = "./songs/" + encodeURIComponent(song.pdf);
  el("pdf").hidden = false;
  el("song-picker").hidden = following && !controller;
  el("song").disabled = writing;
  el("song").replaceChildren(...songs.map(item => new Option(item.title[language], item.id)));
  el("song").value = song.id;
  el("controls").hidden = !controller;
  el("previous").disabled = writing || line === 0;
  el("next").disabled = writing || line === song.lines.length - 1;
  el("position").textContent = (line + 1) + " / " + song.lines.length;
  el("share").hidden = !controller;
  el("current").hidden = !state;
  if (state) lyricContent(el("current"), song.lines[line]);
  el("lyrics").replaceChildren(...song.lines.map((row, index) => {
    const item = document.createElement("li");
    if (state && index === line) item.setAttribute("aria-current", "step");
    if (controller) {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.disabled = writing;
      lyricContent(jump, row);
      jump.addEventListener("click", () => update(song, index));
      item.append(jump);
    } else lyricContent(item, row);
    return item;
  }));
}

function report(message) {
  el("status").textContent = message;
}

async function update(target, index) {
  if (!mayControl() || writing || index < 0 || index >= target.lines.length) return;
  writing = true;
  render();
  try {
    const value = { owner: connection.owner, song: target.id, line: index };
    await connection.write(value);
    if (!isLiveConfigured) receive(value);
  } catch {
    report("Couldn’t send the update. Check your connection and try again.");
  } finally {
    writing = false;
    render();
  }
}

function receive(value) {
  const target = songs.find(item => item.id === value?.song);
  if (!target || !Number.isInteger(value.line) || !target.lines[value.line]) {
    report("Waiting for the lead singer to start this room…");
    return;
  }
  state = value;
  song = target;
  line = value.line;
  el("mode").textContent = mayControl() ? "Lead singer controls" : "Following the lead singer";
  report(isLiveConfigured ? "Live room · line " + (line + 1) : "Same-browser rehearsal · line " + (line + 1));
  render();
}

async function setup() {
  const result = await fetch("./songs/catalog.json");
  if (!result.ok) throw Error("Catalog unavailable");
  songs = await result.json();
  song = songs.find(item => item.id === params.get("song")) ?? songs[0];
  render();
  if (!roomId) {
    report(isLiveConfigured ? "Start a room to share the active line." : "Rehearse in two tabs on this browser. Live phone syncing needs Firebase setup.");
    el("start").textContent = isLiveConfigured ? "Start live room" : "Start rehearsal";
    el("start").hidden = false;
    return;
  }
  if (!/^[a-f0-9]{32}$/.test(roomId)) {
    report("Invalid room link. Open the song library to start a new room.");
    return;
  }
  report("Connecting to the room…");
  const share = new URL(location.href);
  share.search = new URLSearchParams({room: roomId}).toString();
  el("room-link").value = share.href;
  connection = await openRoom(roomId, wantsControl);
  connection.watch(async value => {
    if (!value && wantsControl && !initialized) {
      initialized = true;
      try {
        const initial = { owner: connection.owner, song: song.id, line: 0 };
        await connection.write(initial);
        if (!isLiveConfigured) receive(initial);
      } catch {
        report("Couldn’t create the room. Check Firebase configuration and database rules.");
      }
      return;
    }
    receive(value);
  }, () => report("Couldn’t join the room. Check the connection or ask the lead for a fresh link."));
}

for (const [id, script] of [["english", "en"], ["telugu", "te"]]) {
  el(id).addEventListener("click", () => {
    language = script;
    localStorage.setItem("bhakti-script", script);
    const url = new URL(location.href);
    url.searchParams.set("lang", script);
    history.replaceState(null, "", url);
    if (song) render();
  });
}
el("song").addEventListener("change", () => {
  const nextSong = songs.find(item => item.id === el("song").value);
  if (roomId) update(nextSong, 0);
  else { song = nextSong; line = 0; render(); }
});
el("start").addEventListener("click", () => {
  location.search = new URLSearchParams({room: newId(), lead: "1", song: song.id, lang: language});
});
el("previous").addEventListener("click", () => update(song, line - 1));
el("next").addEventListener("click", () => update(song, line + 1));
el("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(el("room-link").value);
    report("Devotee link copied.");
  } catch {
    el("room-link").select();
    report("Select and copy the devotee link.");
  }
});
setup().catch(() => report("Couldn’t load the songs or connect to the room. Check your connection and configuration."));
