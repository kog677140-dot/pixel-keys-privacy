const one = (s) => document.querySelector(s);
const menu = one("#menu");
menu.onclick = () => {
  const active = document.body.classList.toggle("expanded");
  menu.setAttribute("aria-expanded", active);
};
one("nav").onclick = () => {
  if (document.body.classList.contains("expanded")) menu.click();
};
if (one("#zoom")) {
  const zoom = one("#zoom");
  let activeCards;
  document.querySelectorAll(".device").forEach(group => {
    const strip = group.querySelector(".strip");
    const cards = [...strip.querySelectorAll("a")];
    function update() {
      const last = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
      group.querySelector(".previous").disabled = strip.scrollLeft < 2;
      group.querySelector(".next").disabled = last;
    }
    function move(dir) {
      const positions = cards.map(card => card.offsetLeft - cards[0].offsetLeft);
      if (dir < 0) positions.reverse();
      const target = positions.find(x => (x - strip.scrollLeft) * dir > 2);
      strip.scrollTo({ left: target ?? (dir > 0 ? strip.scrollWidth : 0) });
    }
    group.querySelector(".previous").onclick = () => move(-1);
    group.querySelector(".next").onclick = () => move(1);
    strip.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    cards.forEach(
      (a, i) =>
        (a.onclick = (e) => {
          e.preventDefault();
          activeCards = cards;
          show(i);
        }),
    );
  });
  let index;
  function show(i) {
    index = (i + activeCards.length) % activeCards.length;
    const img = activeCards[index].firstElementChild;
    const preview = zoom.querySelector("img");
    preview.src = img.src;
    preview.alt = img.alt;
    if (!zoom.open) zoom.showModal();
  }
  zoom.onclick = (e) => {
    if (e.target === zoom) zoom.close();
  };
  one("#back").onclick = () => show(index - 1);
  one("#forward").onclick = () => show(index + 1);
  zoom.onkeydown = (e) => {
    if (e.key === "ArrowRight") show(index + 1);
    if (e.key === "ArrowLeft") show(index - 1);
  };
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("expanded")) {
    menu.click();
    menu.focus();
  }
});

// A one-octave sample player. Audio is requested only after a key is pressed.
const piano = one(".keys");
if (piano) {
  const buttons = [...piano.children];
  const voices = new Map();
  const pitch = one("#pitch");
  function refresh() {
    const notes = new Set([...voices.values()].map(v => v.button));
    buttons.forEach(b => b.classList.toggle("lit", notes.has(b)));
    pitch.textContent = buttons.filter(b => notes.has(b)).map(b =>
      b.getAttribute("aria-label").split(",")[0].replace(" sharp ", "♯")).join(" ") || "C4 — C5";
  }
  function end(id) {
    const voice = voices.get(id);
    if (!voice) return;
    voices.delete(id);
    refresh();
    const {audio} = voice;
    let t = 0;
    const fade = setInterval(() => {
      audio.volume = Math.max(0, 0.65 * (1 - ++t / 9));
      if (t >= 9) { clearInterval(fade); audio.pause(); }
    }, 14);
  }
  function start(id, button) {
    if (voices.get(id)?.button === button) return;
    end(id);
    if (!button) return;
    const audio = new Audio("assets/" + button.dataset.note + ".mp3");
    audio.volume = 0.65;
    voices.set(id, {button, audio});
    refresh();
    audio.play().catch(() => {
      if (voices.get(id)?.audio === audio) { end(id); pitch.textContent = "Audio unavailable"; }
    });
  }
  piano.onpointerdown = e => {
    if (e.button !== 0 || !e.target.dataset.note) return;
    piano.setPointerCapture(e.pointerId);
    start(e.pointerId,e.target);
  };
  piano.onpointermove = e => {
    if (!piano.hasPointerCapture(e.pointerId)) return;
    start(e.pointerId, document.elementFromPoint(e.clientX,e.clientY)?.closest(".keys button"));
  };
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
    piano.addEventListener(type, e => end(e.pointerId));
  }
  piano.onclick = e => {
    if (e.detail !== 0 || !e.target.dataset.note) return;
    const key = Symbol();
    start(key,e.target);
    setTimeout(() => end(key), 550);
  };
  window.addEventListener("keydown", e => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || one("#zoom").open) return;
    const rect = piano.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) return;
    const button = buttons.find(b => b.dataset.key === e.key.toUpperCase());
    if (button) start(e.code, button);
  });
  window.addEventListener("keyup", e => end(e.code));
  window.addEventListener("blur", () => [...voices.keys()].forEach(end));
}

const search = one("#search");
if (search) {
  const rows = [...document.querySelectorAll(".doc details")];
  const headings = [...document.querySelectorAll(".doc h2")].filter(h => h.nextElementSibling?.matches("details"));
  search.oninput = () => {
    const query = search.value.trim().toLowerCase();
    rows.forEach(row => row.hidden = !row.textContent.toLowerCase().includes(query));
    headings.forEach(h => {
      let row = h.nextElementSibling;
      while (row?.matches("details[hidden]")) row = row.nextElementSibling;
      h.hidden = !!query && !row?.matches("details");
    });
    one("#empty").hidden = rows.some(row => !row.hidden);
  };
  document.querySelectorAll("aside a").forEach(link => link.onclick = () => {
    search.value = "";
    search.oninput();
  });
}

// Enable once the public listing resolves to studio.kogs.pixelkeys.
const storeAvailable = false;
if (storeAvailable) {
  const store = "https://apps.apple.com/app/id6852660308";
  function storeLink(label, suffix = "") {
    const link = document.createElement("a");
    link.href = store + suffix;
    link.textContent = label;
    return link;
  }
  const header = storeLink("Get the app ↗");
  header.className = "pill small";
  one(".bar .pill").replaceWith(header);
  const actions = one(".stage .actions");
  if (actions) {
    const download = storeLink("Download on the App Store ↗");
    download.className = "pill";
    actions.querySelector(".pill").replaceWith(download);
    const screenshots = actions.querySelector(".textbtn");
    screenshots.href = "#gallery";
    screenshots.textContent = "Screenshots ↓";
  }
  one(".foot .row").append(
    storeLink("App Store ↗"),
    storeLink("Rate this app ↗", "?action=write-review")
  );
}
