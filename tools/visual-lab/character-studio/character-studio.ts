import "./character-studio.css";

const FRAME_W = 272;
const FRAME_H = 304;
const FRAME_COUNT = 6;
const FRAME_DELAY = 100;
const assets = {
  male: new URL("./assets/male.webp", import.meta.url).href,
  femaleHospitality: new URL(
    "./assets/female-hospitality.webp",
    import.meta.url,
  ).href,
  maleOffice: new URL("./assets/male-office.webp", import.meta.url).href,
  attendant: new URL("./assets/npc.webp", import.meta.url).href,
  walk: new URL("./assets/walk-sheet.webp", import.meta.url).href,
  shadow: new URL("./assets/contact-shadow.webp", import.meta.url).href,
};
const subjects = {
  male: { name: "Nam", outfit: "" },
  female: { name: "Nữ", outfit: "" },
  attendant: { name: "Nhân viên tòa nhà", outfit: "Đồng phục, bộ đàm." },
};
type Subject = keyof typeof subjects;

const maleWardrobe = {
  casual: "Áo khoác thường ngày",
  office: "Blazer, sơ mi và cà vạt công sở",
};
const hairstyles = { tied: "Tóc buộc cao", loose: "Tóc bob thả" };
const outfits = {
  office: "Áo blazer công sở",
  casual: "Áo bomber thường ngày",
};
type Hair = keyof typeof hairstyles;
type Outfit = keyof typeof outfits;
type FemaleOutfit = Outfit | "hospitality";
const hospitalityLabel = "Đồng phục phục vụ quán cà phê";
const wardrobe: Record<Hair, Record<Outfit, string>> = {
  tied: {
    office: new URL("./assets/female-tied-office.webp", import.meta.url).href,
    casual: new URL("./assets/female-tied-casual.webp", import.meta.url).href,
  },
  loose: {
    office: new URL("./assets/female-loose-office.webp", import.meta.url).href,
    casual: new URL("./assets/female-loose-casual.webp", import.meta.url).href,
  },
};

const cameraViews = {
  original: "Góc 3/4 từ phải",
  opposite: "Góc 3/4 từ trái",
};
const expressions = {
  neutral: "Thư thái",
  smile: "Mỉm cười",
  surprised: "Ngạc nhiên",
};
type View = keyof typeof cameraViews;
type Expression = keyof typeof expressions;
// Fixed authored renders use real camera positions and expression geometry.
// The remaining wardrobe combinations only support the default view/pose.
const facePreviews: Record<View, Record<Expression, string>> = {
  original: {
    neutral: wardrobe.tied.office,
    smile: new URL(
      "./assets/female-office-original-smile.webp",
      import.meta.url,
    ).href,
    surprised: new URL(
      "./assets/female-office-original-surprised.webp",
      import.meta.url,
    ).href,
  },
  opposite: {
    neutral: new URL(
      "./assets/female-office-opposite-neutral.webp",
      import.meta.url,
    ).href,
    smile: new URL(
      "./assets/female-office-opposite-smile.webp",
      import.meta.url,
    ).href,
    surprised: new URL(
      "./assets/female-office-opposite-surprised.webp",
      import.meta.url,
    ).href,
  },
};

let studioCount = 0;

/** Owns one preview subtree. Call the returned cleanup when removing the lab. */
export function mountCharacterStudio(host: HTMLElement): () => void {
  const group = `lt-character-${++studioCount}`;
  const root = document.createElement("section");
  root.className = "lt-character-studio";
  root.setAttribute("aria-labelledby", `${group}-heading`);
  root.innerHTML = `
    <header>
      <h2 id="${group}-heading">Studio nhân vật</h2>
      <p>So sánh ba nhân vật trưởng thành ở cùng góc nhìn.</p>
    </header>
    <fieldset class="lt-character-choices">
      <legend>Chọn nhân vật</legend>
      ${Object.entries(subjects)
        .map(
          ([key, subject]) => `<label>
          <input type="radio" name="${group}" value="${key}" ${key === "male" ? "checked" : ""}>
          <span>${subject.name}</span>
        </label>`,
        )
        .join("")}
    </fieldset>
    <div class="lt-character-wardrobe" data-male-wardrobe hidden>
      <label>Phối đồ cho nhân vật nam
        <select id="${group}-male-outfit">
          <option value="casual">${maleWardrobe.casual}</option>
          <option value="office">${maleWardrobe.office}</option>
        </select>
      </label>
    </div>
    <div class="lt-character-wardrobe" data-female-wardrobe hidden>
      <label data-female-hair>Kiểu tóc
        <select id="${group}-hair">
          <option value="tied">${hairstyles.tied}</option>
          <option value="loose">${hairstyles.loose}</option>
        </select>
      </label>
      <label>Trang phục
        <select id="${group}-outfit">
          <option value="office">${outfits.office}</option>
          <option value="casual">${outfits.casual}</option>
          <option value="hospitality">${hospitalityLabel}</option>
        </select>
      </label>
    </div>
    <div class="lt-character-wardrobe" data-face-options hidden>
      <label>Góc nhìn
        <select id="${group}-view">
          <option value="original">${cameraViews.original}</option>
          <option value="opposite">${cameraViews.opposite}</option>
        </select>
      </label>
      <label>Biểu cảm
        <select id="${group}-expression">
          <option value="neutral">${expressions.neutral}</option>
          <option value="smile">${expressions.smile}</option>
          <option value="surprised">${expressions.surprised}</option>
        </select>
      </label>
    </div>
    <p data-face-note hidden>Để đổi góc nhìn và biểu cảm, hãy chọn tóc buộc cao và áo blazer công sở.</p>
    <figure class="lt-character-figure">
      <div class="lt-character-frame">
        <img class="lt-character-shadow" src="${assets.shadow}" alt="" width="96" height="48">
        <img class="lt-character-portrait" src="${assets.male}" alt="" width="${FRAME_W}" height="${FRAME_H}">
        <canvas class="lt-character-motion" width="${FRAME_W}" height="${FRAME_H}" aria-hidden="true" hidden></canvas>
      </div>
      <figcaption aria-live="polite"></figcaption>
    </figure>
    <div class="lt-character-actions">
      <button type="button" aria-describedby="${group}-motion-note" aria-pressed="false">Phát thử bước đi</button>
      <p id="${group}-motion-note"></p>
    </div>`;
  host.append(root);

  const portrait = root.querySelector<HTMLImageElement>(
    ".lt-character-portrait",
  )!;
  const wardrobeOptions = root.querySelector<HTMLElement>(
    "[data-female-wardrobe]",
  )!;
  const maleWardrobeOptions = root.querySelector<HTMLElement>(
    "[data-male-wardrobe]",
  )!;
  const maleOutfitInput = root.querySelector<HTMLSelectElement>(
    `#${group}-male-outfit`,
  )!;
  const femaleHairControl =
    root.querySelector<HTMLElement>("[data-female-hair]")!;
  const hairInput = root.querySelector<HTMLSelectElement>(`#${group}-hair`)!;
  const outfitInput = root.querySelector<HTMLSelectElement>(
    `#${group}-outfit`,
  )!;
  const faceOptions = root.querySelector<HTMLElement>("[data-face-options]")!;
  const faceNote = root.querySelector<HTMLElement>("[data-face-note]")!;
  const viewInput = root.querySelector<HTMLSelectElement>(`#${group}-view`)!;
  const exprInput = root.querySelector<HTMLSelectElement>(
    `#${group}-expression`,
  )!;
  const canvas = root.querySelector<HTMLCanvasElement>("canvas")!;
  const ctx = canvas.getContext("2d");
  const caption = root.querySelector<HTMLElement>("figcaption")!;
  const note = root.querySelector<HTMLElement>(".lt-character-actions p")!;
  const button = root.querySelector<HTMLButtonElement>("button")!;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const walk = new Image();
  let active: Subject = "male";
  let maleOutfit: Outfit = "casual";
  let hair: Hair = "tied";
  let outfit: FemaleOutfit = "office";
  let view: View = "original";
  let expression: Expression = "neutral";

  function supportsFacePreview() {
    return active === "female" && hair === "tied" && outfit === "office";
  }
  function supportsWalk() {
    return active === "male" && maleOutfit === "casual";
  }

  let error = false;
  let disposed = false;
  let playing = false;
  let timer: number | undefined;
  let currentFrame = 0;
  let playRevision = 0;

  function refresh() {
    portrait.alt = `Nhân vật: ${subjects[active].name}`;
    const faceSupported = supportsFacePreview();
    const hospitality = active === "female" && outfit === "hospitality";
    const asset =
      active === "female"
        ? outfit === "hospitality"
          ? assets.femaleHospitality
          : faceSupported
            ? facePreviews[view][expression]
            : wardrobe[hair][outfit]
        : active === "male" && maleOutfit === "office"
          ? assets.maleOffice
          : assets[active];
    faceOptions.hidden = !faceSupported;
    faceNote.hidden = active !== "female" || faceSupported;
    faceNote.textContent = hospitality
      ? "Đồng phục này chỉ có tóc búi thấp, một góc nhìn và tư thế đứng."
      : "Để đổi góc nhìn và biểu cảm, hãy chọn tóc buộc cao và áo blazer công sở.";
    femaleHairControl.hidden = hospitality;
    if (portrait.getAttribute("src") !== asset) portrait.src = asset;
    wardrobeOptions.hidden = active !== "female";
    maleWardrobeOptions.hidden = active !== "male";
    caption.textContent =
      active === "female"
        ? outfit === "hospitality"
          ? "Nữ. Tóc búi thấp, sơ mi và tạp dề phục vụ quán cà phê."
          : `Nữ. ${hairstyles[hair]}, ${outfits[outfit].toLowerCase()}.${faceSupported ? ` ${cameraViews[view]}. ${expressions[expression]}.` : ""}`
        : active === "male"
          ? `Nam. ${maleWardrobe[maleOutfit]}, tóc ngắn.`
          : `${subjects[active].name}. ${subjects[active].outfit}`;
    portrait.hidden = playing;
    canvas.hidden = !playing;
    button.disabled = !supportsWalk() || reduceMotion.matches || error || !ctx;
    button.setAttribute("aria-pressed", String(playing));
    button.textContent = playing ? "Dừng bước đi" : "Phát thử bước đi";
    note.textContent =
      active === "male" && maleOutfit === "office"
        ? "Trang phục công sở hiện chỉ có tư thế đứng. Chọn áo khoác thường ngày để xem bước đi."
        : reduceMotion.matches
          ? "Bản xem động tắt vì thiết bị đang bật chế độ giảm chuyển động."
          : error || !ctx
            ? "Không tải được bản xem động trên trình duyệt này."
            : active !== "male"
              ? "Nhân vật này hiện chỉ có ảnh ở tư thế đứng."
              : "Bản thử sáu khung hình, ở một góc nhìn. Chưa dùng trong gameplay.";
  }

  function draw(frame: number) {
    if (!ctx) return;
    ctx.clearRect(0, 0, FRAME_W, FRAME_H);
    ctx.drawImage(
      walk,
      (frame % 3) * FRAME_W,
      Math.floor(frame / 3) * FRAME_H,
      FRAME_W,
      FRAME_H,
      0,
      0,
      FRAME_W,
      FRAME_H,
    );
    canvas.dataset.frame = String(frame);
  }

  function stop() {
    playRevision += 1;
    window.clearInterval(timer);
    timer = undefined;
    playing = false;
    if (!disposed) refresh();
  }

  function onPick(event: Event) {
    const input = event.target;
    if (input === maleOutfitInput) {
      if (active !== "male") return;
      if (
        maleOutfitInput.value === "office" ||
        maleOutfitInput.value === "casual"
      )
        maleOutfit = maleOutfitInput.value;
      // Invalidate in-flight image decode as well as a playing casual clip.
      stop();
      return;
    }
    if (input === viewInput || input === exprInput) {
      if (!supportsFacePreview()) return;
      if (viewInput.value === "original" || viewInput.value === "opposite")
        view = viewInput.value;
      if (
        exprInput.value === "neutral" ||
        exprInput.value === "smile" ||
        exprInput.value === "surprised"
      )
        expression = exprInput.value;
      refresh();
      return;
    }
    if (input === hairInput || input === outfitInput) {
      if (active !== "female") return;
      if (
        outfit !== "hospitality" &&
        (hairInput.value === "tied" || hairInput.value === "loose")
      )
        hair = hairInput.value;
      if (
        outfitInput.value === "office" ||
        outfitInput.value === "casual" ||
        outfitInput.value === "hospitality"
      )
        outfit = outfitInput.value;
      refresh();
      return;
    }
    if (
      !(input instanceof HTMLInputElement) ||
      input.name !== group ||
      !input.checked
    )
      return;
    if (
      input.value !== "male" &&
      input.value !== "female" &&
      input.value !== "attendant"
    )
      return;
    active = input.value;
    stop();
  }

  async function onPlay() {
    if (playing) {
      stop();
      return;
    }
    if (!supportsWalk() || reduceMotion.matches || !ctx || error) return;
    const revision = ++playRevision;
    if (!walk.src) walk.src = assets.walk;
    try {
      await walk.decode();
      if (
        walk.naturalWidth !== FRAME_W * 3 ||
        walk.naturalHeight !== FRAME_H * 2
      )
        throw new Error("Unexpected sprite dimensions");
    } catch {
      if (!disposed) {
        error = true;
        stop();
      }
      return;
    }
    if (
      disposed ||
      revision !== playRevision ||
      !supportsWalk() ||
      reduceMotion.matches ||
      playing ||
      document.hidden
    )
      return;
    playing = true;
    currentFrame = 0;
    draw(currentFrame);
    timer = window.setInterval(() => {
      currentFrame = (currentFrame + 1) % FRAME_COUNT;
      draw(currentFrame);
    }, FRAME_DELAY);
    refresh();
  }
  function onVisibility() {
    if (document.hidden) stop();
  }

  root.addEventListener("change", onPick);
  button.addEventListener("click", onPlay);
  reduceMotion.addEventListener("change", stop);
  document.addEventListener("visibilitychange", onVisibility);
  refresh();
  return () => {
    disposed = true;
    stop();
    root.removeEventListener("change", onPick);
    button.removeEventListener("click", onPlay);
    reduceMotion.removeEventListener("change", stop);
    document.removeEventListener("visibilitychange", onVisibility);
    root.remove();
  };
}
