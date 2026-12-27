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
    if (e.target.closest("select,input,textarea,button:not(.keys button)") || e.repeat || e.altKey || e.ctrlKey || e.metaKey || one("#zoom").open) return;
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

const finish = one("#finish");
if (finish) {
  const devices = [...document.querySelectorAll("#themes .switch button")];
  const preview = one("#themeView");
  let device = "iPhone";
  function renderTheme() {
    const name = finish.selectedOptions[0].text;
    const path = "assets/themes/" + device + "-" + finish.value + ".webp";
    preview.alt = name + " on " + device;
    preview.src = path;
    one("#fullTheme").href = path;
    one("#themeName").textContent = String(finish.selectedIndex + 1).padStart(2, "0")
      + " / " + finish.length + " · " + name;
    devices.forEach(b => b.setAttribute("aria-pressed", b.textContent === device));
  }
  devices.forEach(b => b.onclick = () => {
    device = b.textContent;
    renderTheme();
  });
  function stepTheme(by) {
    finish.selectedIndex = (finish.selectedIndex + by + finish.length) % finish.length;
    renderTheme();
  }
  finish.onchange = renderTheme;
  one("#prevTheme").onclick = () => stepTheme(-1);
  one("#nextTheme").onclick = () => stepTheme(1);
  renderTheme();
}
