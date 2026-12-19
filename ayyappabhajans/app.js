import { isLiveConfigured, newId, openRoom } from "./rooms.js";

const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const roomId = params.get("room");
const pinnedSong = params.get("song");
const nowPage = !pinnedSong && !roomId && params.get("rehearsal") !== "1";
const wantsControl = params.get("lead") === "1";
const rehearsal = !isLiveConfigured && params.get("rehearsal") === "1";
const labels = {
  en: { lead: "Ayyappa Swamulu", devotees: "Devotees", together: "Together" },
  te: { lead: "అయ్యప్ప స్వాములు", devotees: "భక్తులు", together: "కలిసి" }
};
let language = params.has("lang") ? (params.get("lang") === "te" ? "te" : "en")
  : (localStorage.getItem("bhakti-script") === "te" ? "te" : "en");
let songs, song, connection, state;
let writing = false;
let initialized = false;
let scrollTimer;
const mayControl = () => Boolean(wantsControl && state && state.owner === connection?.owner);

function cue(role) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 29 16");
  svg.setAttribute("class", "cue");
  svg.setAttribute("aria-hidden", "true");
  const people = role === "lead" ? [[6, 5]] : role === "devotees"
    ? [[4, 7], [12, 5], [20, 7]] : [[3, 5], [12, 7], [19, 5], [26, 7]];
  for (const [x, y] of people) {
    const head = document.createElementNS(svg.namespaceURI, "circle");
    head.setAttribute("cx", x);
    head.setAttribute("cy", y);
    head.setAttribute("r", "1.8");
    head.setAttribute("fill", "currentColor");
    const shoulders = document.createElementNS(svg.namespaceURI, "path");
    shoulders.setAttribute("d", `M${x-2.6} ${y+6} Q${x} ${y+1.1} ${x+2.6} ${y+6}`);
    shoulders.setAttribute("stroke", "currentColor");
    shoulders.setAttribute("fill", "none");
    shoulders.setAttribute("stroke-width", "1.3");
    svg.append(head, shoulders);
  }
  return svg;
}

function render() {
  const controller = mayControl();
  el("english").setAttribute("aria-pressed", String(language === "en"));
  el("telugu").setAttribute("aria-pressed", String(language === "te"));
  el("song-picker").hidden = false;
  el("song").disabled = writing;
  el("song").replaceChildren(...songs.map(item => new Option(item.title[language], item.id)));
  el("song").value = song.id;
  el("start").hidden = (!isLiveConfigured && !rehearsal) || Boolean(roomId || pinnedSong);
  el("share").hidden = !controller && !nowPage;
  el("sheet").hidden = Boolean(roomId && !state && !params.get("song"));
  el("song-announcement").hidden = !(nowPage || params.has("now"));
  el("song-announcement").textContent = language === "te" ? "ఇప్పుడు పాడుతున్న పాట" : "Now singing";
  el("now-singing").textContent = language === "te" ? "ఇప్పుడు పాడుతున్న పాట" : "Now Singing";
  el("now-singing").lang = language;
  el("now-singing").href = "./?lang=" + language;
  el("title").textContent = song.title[language];
  document.title = song.title[language] + " | Ayyappa Bhajans";
  el("sheet").lang = language;
  const roles = Object.keys(labels[language]).filter(role => song.lines.some(row => row.role === role));
  el("legend").replaceChildren(...roles.map(role => {
    const item = document.createElement("span");
    item.dataset.role = role;
    item.append(cue(role), document.createTextNode(labels[language][role]));
    return item;
  }));
  el("lyrics").replaceChildren(...song.verses.map((verse, index) => {
    const block = document.createElement("section");
    block.className = "verse";
    block.id = "verse-" + verse.start;
    if (verse.title) {
      const heading = document.createElement("h2");
      heading.textContent = verse.title[language];
      block.append(heading);
    }
    for (const row of song.lines.slice(verse.start, song.verses[index + 1]?.start ?? song.lines.length)) {
      const item = document.createElement("p");
      item.className = "lyric";
      item.dataset.role = row.role;
      item.append(cue(row.role), document.createTextNode(row[language]));
      block.append(item);
    }
    return block;
  }));
}

function report(message) {
  el("status").textContent = message;
}

function followVerse() {
  if (!state) return;
  const verse = song.verses.findLast(item => item.start <= state.line);
  if (verse?.start) el("verse-" + verse.start)?.scrollIntoView({block: "start"});
  else window.scrollTo(0, 0);
}

function receive(value) {
  const target = songs.find(item => item.id === value?.song);
  if (!target) {
    report("Waiting for the lead to select a song…");
    return;
  }
  if (!Number.isInteger(value.line) || !target.lines[value.line]) return;
  const changed = !state || target !== song;
  const moved = state?.line !== value.line;
  state = value;
  song = target;
  report("");
  if (changed) render();
  if (mayControl()) {
    if (changed) followVerse();
  } else if (changed || moved) followVerse();
}

async function send(songId, line) {
  const update = {owner: connection.owner, song: songId, line};
  await connection.write(update);
  if (rehearsal) receive(update);
}

window.addEventListener("scroll", () => {
  if (!mayControl() || writing) return;
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(async () => {
    if (!mayControl() || writing) return;
    const readingEdge = document.querySelector("header").getBoundingClientRect().bottom + 36;
    const current = song.verses.findLast(verse =>
      el("verse-" + verse.start)?.getBoundingClientRect().top <= readingEdge);
    const start = current?.start ?? 0;
    if (start === state.line) return;
    try { await send(song.id, start); }
    catch { report("Couldn’t send the scroll position. Check your connection."); }
  }, 160);
}, {passive: true});

async function refreshCurrentSong(force = false) {
  const source = "https://gist.githubusercontent.com/satishgummadelli/419636198736439ffeea762004055213/raw/now-singing.txt";
  try {
    const result = await fetch(source + "?revision=" + (force ? Date.now() : Math.floor(Date.now() / 20000)), {cache: "no-store"});
    if (!result.ok) throw Error("Current song unavailable");
    const id = (await result.text()).trim();
    const current = songs.find(item => item.id === id);
    if (!current) throw Error("Unknown current song");
    if (song !== current) {
      song = current;
      render();
      window.scrollTo(0, 0);
    }
    report("");
  } catch {
    report("Couldn’t refresh the current song. Showing the last available lyrics.");
  }
}

async function setup() {
  const result = await fetch("./songs/catalog.json?v=5", {cache: "no-cache"});
  if (!result.ok) throw Error("Catalog unavailable");
  songs = (await result.json()).map(item => ({
    ...item,
    verses: Array.isArray(item.verses) && item.verses.length ? item.verses : [{start: 0}]
  }));
  song = songs.find(item => item.id === params.get("song")) ?? songs[0];
  render();
  if (nowPage) {
    await refreshCurrentSong();
    window.setInterval(refreshCurrentSong, 20000);
    return;
  }
  if (!roomId) { if (rehearsal) el("start").textContent = "Start rehearsal"; report(""); return; }
  if (!/^[a-f0-9]{32}$/.test(roomId)) {
    report("This room link is invalid.");
    return;
  }
  if (!isLiveConfigured && !rehearsal) {
    report("Live song updates are unavailable. The shared song is shown below.");
    return;
  }
  report("Connecting to the room…");
  connection = await openRoom(roomId, wantsControl);
  connection.watch(async value => {
    if (!value && wantsControl && !initialized) {
      initialized = true;
      try { await send(song.id, 0); }
      catch { report("Couldn’t start the live room. You can still share the song from the library."); }
      return;
    }
    receive(value);
  }, () => report("Couldn’t connect to the live room."));
}

for (const [id, script] of [["english", "en"], ["telugu", "te"]]) {
  el(id).addEventListener("click", () => {
    language = script;
    localStorage.setItem("bhakti-script", script);
    const url = new URL(location.href);
    url.searchParams.set("lang", script);
    history.replaceState(null, "", url);
    if (song) { render(); if (state && !mayControl()) followVerse(); }
  });
}
el("song").addEventListener("change", async () => {
  const target = songs.find(item => item.id === el("song").value);
  if (!target) return;
  if (mayControl()) {
    if (writing) return;
    clearTimeout(scrollTimer);
    writing = true;
    render();
    try { await send(target.id, 0); }
    catch { report("Couldn’t update the live song. Try again."); }
    finally { writing = false; render(); }
  } else if (nowPage || roomId || pinnedSong) {
    const url = new URL("./", location.href);
    url.search = new URLSearchParams({song: target.id, lang: language});
    location.assign(url);
  } else {
    song = target;
    const url = new URL(location.href);
    url.searchParams.set("song", song.id);
    history.replaceState(null, "", url);
    report("");
    render();
    window.scrollTo(0, 0);
  }
});
el("start").addEventListener("click", () => {
  const room = new URLSearchParams({room: newId(), lead: "1", song: song.id, lang: language});
  if (rehearsal) room.set("rehearsal", "1");
  location.search = room;
});
el("now-singing").addEventListener("click", async event => {
  if (!nowPage || !song || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  report(language === "te" ? "పాటను చూస్తున్నాం…" : "Checking the current song…");
  await refreshCurrentSong(true);
  el("sheet").scrollIntoView({block: "start"});
});
el("share").addEventListener("click", async () => {
  const url = new URL(location.href);
  url.hash = "";
  url.search = nowPage ? "" : new URLSearchParams({song: song.id, now: "1"});
  if (mayControl()) {
    url.searchParams.set("room", roomId);
    if (rehearsal) url.searchParams.set("rehearsal", "1");
  }
  const text = "Ayyappa Bhajans • అయ్యప్ప భజనలు"
    + "\nOpen this link to follow the current song in తెలుగు or English.";
  try {
    if (navigator.share) {
      await navigator.share({ text, url: url.href });
      return;
    }
    await navigator.clipboard.writeText(text + "\n" + url.href);
    report("Link copied. Share it once in your group chat.");
  } catch (error) {
    if (error.name === "AbortError") return;
    const input = el("share-link");
    input.hidden = false;
    input.value = text + "\n" + url.href;
    input.select();
    report("Copy the link and message below.");
  }
});
setup().catch(error => {
  console.error("Ayyappa Bhajans:", error);
  if (song) {
    report("Couldn’t connect to the room. You can still read the lyrics below.");
    el("sheet").hidden = false;
  } else {
    report("Couldn’t load the songs. Please reload and try again.");
  }
});
