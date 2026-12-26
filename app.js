pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const $ = id => document.getElementById(id);
const say = t => $("msg").textContent = t;
const MAX = 20 * 1024 * 1024, local = {};
let songs = [], current, admin = null;
const src = p => local[p] || p;

async function gh(path, options = {}) {
  let r;
  try {
    r = await fetch("https://api.github.com/repos/" + admin.repo + path, { ...options, cache: "no-store",
      headers: { Authorization: "Bearer " + admin.token, Accept: "application/vnd.github+json" } });
  } catch { throw new Error("cannot reach GitHub. Check your internet, VPN or ad blocker."); }
  if (!r.ok) { const e = new Error((await r.json().catch(() => ({}))).message || r.status); e.status = r.status; throw e; }
  return r.json();
}
const put = (path, content, sha) => gh("/contents/" + path, { method: "PUT", body: JSON.stringify({ message: "Update " + path, content, sha }) });
const base64 = file => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(",")[1]); f.onerror = no; f.readAsDataURL(file); });

async function readList() {
  try {
    const f = await gh("/contents/songs.json");
    const bytes = Uint8Array.from(atob(f.content.replace(/\s/g, "")), c => c.charCodeAt(0));
    return { sha: f.sha, list: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch (e) { if (e.status === 404) return { list: [] }; throw e; }
}
async function change(edit) {
  const { sha, list } = await readList();
  const next = edit(list).sort((a, b) => a.title.localeCompare(b.title));
  await put("songs.json", await base64(new Blob([JSON.stringify(next, null, 1)])), sha);
  songs = next; draw();
}
async function upload(file, name) {
  if (file.size > MAX) throw new Error(file.name + " is over 20 MB");
  const path = "media/" + name + "." + file.name.split(".").pop().toLowerCase();
  await put(path, await base64(file));
  local[path] = URL.createObjectURL(file);
  return path;
}
async function removeFiles(paths) {
  try {
    const files = await gh("/contents/media");
    for (const f of files.filter(f => paths.includes(f.path)))
      await gh("/contents/" + f.path, { method: "DELETE", body: JSON.stringify({ message: "Delete " + f.path, sha: f.sha }) });
  } catch (e) { console.warn(e); }
}

function draw() {
  const q = $("search").value.toLowerCase(), colors = ["#ffc53d", "#ff4f8b", "#38d9c9", "#9b8cff"];
  const found = songs.filter(s => (s.title + (s.lyrics || "")).toLowerCase().includes(q));
  $("list").replaceChildren(...found.map((s, i) => {
    const b = document.createElement("button"), icon = document.createElement("i"), t = document.createElement("span");
    const name = document.createElement("b"), note = document.createElement("small");
    b.className = "song"; b.style.setProperty("--c", colors[i % 4]);
    name.textContent = s.title; note.textContent = s.beat ? "Lyrics with beat" : "Lyrics";
    t.append(name, note); b.append(icon, t); b.onclick = () => openSong(s);
    return b;
  }));
  if (!found.length) $("list").textContent = songs.length ? "No song matches that search." : "No songs yet.";
}

function playBeat(s) {
  $("player").hidden = !s.beat;
  if (!s.beat) { $("audio").pause(); return; }
  $("audio").src = src(s.beat);
  $("audio").play().catch(() => say("Press play to start the beat."));
}
async function openSong(s) {
  current = s; say("");
  playBeat(s); // must run directly from the tap, or the phone blocks sound
  $("rTitle").textContent = s.title;
  $("library").hidden = true; $("reader").hidden = false; $("tools").hidden = !admin;
  const box = $("pages"); box.replaceChildren(); scrollTo(0, 0);
  if (!s.pdf) { const p = document.createElement("pre"); p.textContent = s.lyrics; box.append(p); return; }
  box.textContent = "Loading PDF…";
  try {
    const doc = await pdfjsLib.getDocument({ url: src(s.pdf), isEvalSupported: false }).promise;
    if (current !== s) return;
    box.replaceChildren();
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const view = page.getViewport({ scale: 1400 / page.getViewport({ scale: 1 }).width });
      const c = document.createElement("canvas"); c.width = view.width; c.height = view.height;
      await page.render({ canvasContext: c.getContext("2d"), viewport: view }).promise;
      if (current !== s) return;
      box.append(c);
    }
  } catch { if (current === s) box.textContent = "PDF is not ready yet. A new upload takes about a minute. Then reopen the song."; }
}
function closeSong() {
  current = null; $("audio").pause(); $("player").hidden = true;
  $("reader").hidden = true; $("library").hidden = false;
}

function setAdmin(a) { admin = a; $("add").hidden = !a; $("tools").hidden = !a; if (a) $("login").hidden = true; }
$("adminBtn").onclick = () => { closeSong(); if (!admin) $("login").hidden = !$("login").hidden; };
$("login").onsubmit = async e => {
  e.preventDefault();
  admin = { repo: $("repo").value.trim(), token: $("pass").value.trim() };
  try {
    const info = await gh("");
    if (!info.permissions?.push) throw new Error("this token cannot write");
    songs = (await readList()).list; draw(); setAdmin(admin); $("pass").value = ""; say("Logged in.");
  } catch (err) { setAdmin(null); say("Login failed: " + err.message); }
};
$("logout").onclick = () => { setAdmin(null); say("Logged out."); };

$("add").onsubmit = async e => {
  e.preventDefault();
  const id = String(Date.now()), beat = $("beat").files[0];
  $("saveBtn").disabled = true; say("Uploading… keep this page open.");
  try {
    const song = { id, title: $("title").value.trim(), pdf: await upload($("pdf").files[0], id) };
    if (beat) song.beat = await upload(beat, id + "-beat");
    await change(list => list.concat(song));
    e.target.reset(); say("Uploaded. Other devices will see it in about a minute.");
  } catch (err) { say("Upload failed: " + err.message); }
  $("saveBtn").disabled = false;
};
$("newBeat").onchange = async e => {
  const file = e.target.files[0], s = current;
  if (!file) return;
  say("Uploading beat…");
  try {
    const beat = await upload(file, "beat-" + Date.now());
    await change(list => list.map(x => x.id === s.id ? { ...x, beat } : x));
    if (s.beat) await removeFiles([s.beat]);
    s.beat = beat; say("Beat saved.");
    if (current === s) playBeat(s);
  } catch (err) { say("Upload failed: " + err.message); }
  e.target.value = "";
};
$("del").onclick = async () => {
  const s = current;
  if (!confirm("Delete “" + s.title + "”?")) return;
  try {
    await change(list => list.filter(x => x.id !== s.id));
    await removeFiles([s.pdf, s.beat]); closeSong(); say("Song deleted.");
  } catch (err) { say("Could not delete: " + err.message); }
};
$("search").oninput = draw;
$("back").onclick = closeSong;
$("audio").onplay = () => $("disc").classList.add("spin");
$("audio").onpause = () => $("disc").classList.remove("spin");

let prompt_;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt_ = e; $("install").hidden = false; });
$("install").onclick = () => { prompt_.prompt(); $("install").hidden = true; };
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

fetch("songs.json", { cache: "no-store" }).then(r => r.ok ? r.json() : []).then(d => { if (!admin) { songs = d; draw(); } })
  .catch(() => say("Could not load songs. Check your internet."));
