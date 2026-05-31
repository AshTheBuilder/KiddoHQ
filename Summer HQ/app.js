const app = document.querySelector("#app");
const homeButton = document.querySelector("#homeButton");
const momButton = document.querySelector("#momButton");
const homeTemplate = document.querySelector("#homeTemplate");
const APP_DATA = window.APP_DATA;

let activeKidId = null;
let state = loadState();
let uiState = createUiState();

initializeApp();

function initializeApp() {
  if (!app || !homeButton || !momButton || !homeTemplate || !APP_DATA) {
    return;
  }

  homeButton.addEventListener("click", goHome);
  momButton.addEventListener("click", toggleMomModal);
  app.addEventListener("click", handleAppClick);
  app.addEventListener("change", handleAppChange);
  app.addEventListener("submit", handleAppSubmit);
  app.addEventListener("input", handleAppInput);
  render();
}

function goHome() {
  activeKidId = null;
  uiState = createUiState();
  render();
}

function toggleMomModal() {
  if (!activeKidId) {
    return;
  }

  uiState.momOpen = !uiState.momOpen;
  render();
}

function handleAppClick(event) {
  const button = event.target.closest("button");

  if (!button) {
    return;
  }

  if (button.dataset.kidSelect) {
    activeKidId = button.dataset.kidSelect;
    uiState = createUiState();
    render();
    return;
  }

  if (!activeKidId) {
    return;
  }

  if (button.dataset.openMom) {
    uiState.momOpen = true;
    render();
    return;
  }

  if (button.dataset.closeMom) {
    uiState.momOpen = false;
    render();
    return;
  }

  if (button.dataset.section) {
    setActiveSection(button.dataset.section);
    return;
  }

  if (button.dataset.anchor) {
    toggleAnchor(activeKidId, button.dataset.anchor);
    return;
  }

  if (button.dataset.mood) {
    setMood(activeKidId, button.dataset.mood);
    return;
  }

  if (button.dataset.reward) {
    redeemReward(activeKidId, button.dataset.reward);
    return;
  }

  if (button.dataset.worldTile) {
    selectWorldTile(activeKidId, button.dataset.worldTile);
    return;
  }

  if (button.dataset.questId && button.dataset.questStep) {
    toggleQuestStep(button.dataset.questId, Number(button.dataset.questStep));
    return;
  }

  if (button.dataset.arc) {
    toggleCreativeArc(button.dataset.arc);
    return;
  }

  if (button.dataset.wordRefresh) {
    refreshWordOfDay(activeKidId);
    return;
  }

  if (button.dataset.moodWrite) {
    uiState.moodModal.step = "write";
    render();
    return;
  }

  if (button.dataset.moodSkip || button.dataset.closeMood) {
    closeMoodModal();
    render();
  }
}

async function handleAppChange(event) {
  const target = event.target;

  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)) {
    return;
  }

  if (target instanceof HTMLInputElement && target.name === "finished") {
    const form = target.closest("form");
    const ratingField = form?.querySelector(".rating-field");
    if (ratingField) {
      ratingField.hidden = !target.checked;
    }
  }

  if (target instanceof HTMLInputElement && target.type === "file" && target.dataset.uploadTarget) {
    if (!target.files?.[0]) {
      uiState.uploadPreviews[target.dataset.uploadTarget] = "";
      render();
      return;
    }

    const image = await readFileAsDataUrl(target.files[0]);
    uiState.uploadPreviews[target.dataset.uploadTarget] = image;
    render();
  }
}

function handleAppInput(event) {
  void event;
}

function handleAppSubmit(event) {
  const form = event.target;

  if (!(form instanceof HTMLFormElement)) {
    return;
  }

  event.preventDefault();
  const formData = new FormData(form);

  if (form.id === "readingForm" && activeKidId) {
    void saveReading(activeKidId, formData);
    return;
  }

  if (form.id === "storyForm" && activeKidId) {
    void saveStory(activeKidId, formData);
    return;
  }

  if (form.id === "wordForm" && activeKidId) {
    saveWordUsage(activeKidId, formData);
    return;
  }

  if (form.id === "momForm") {
    savePraise(formData);
    return;
  }

  if (form.id === "moodNoteForm") {
    saveMoodNote(formData);
  }
}

function render() {
  document.body.dataset.theme = activeKidId || "home";
  homeButton.hidden = !activeKidId;
  momButton.hidden = !activeKidId;

  if (!activeKidId) {
    renderHome();
    return;
  }

  renderDashboard(activeKidId);
}

function renderHome() {
  app.innerHTML = "";
  app.appendChild(homeTemplate.content.cloneNode(true));
}

function renderDashboard(kidId) {
  ensureKidState(kidId);
  syncDailyState(kidId);
  ensureWordOfDay(kidId);

  const kid = APP_DATA.kids[kidId];
  const kidState = state.kids[kidId];
  const anchors = kid.anchors;
  const todayDone = getTodayCompletedCount(kidState, kidId);
  const dayComplete = todayDone === anchors.length;
  const availablePoints = kidState.totalPoints - kidState.spentPoints;

  app.innerHTML = `
    ${renderKidHeader(kidId, kidState)}

    <section class="section-grid ${kidId}-layout">
      ${kidId === "jack" ? renderJackMoodCard(kidState) : renderLivyMoodCard(kidState)}
      ${renderWordOfDayCard(kidId, kidState)}
      <section class="card section-card today-card ${kidId}-today" id="today">
        <div class="section-heading">
          <h3>${kidId === "jack" ? "Today's Quests" : "Today's Wins"}</h3>
          <div class="completion-badge ${dayComplete ? "done" : ""}">
            ${dayComplete ? "Complete" : `${todayDone}/${anchors.length}`}
          </div>
        </div>

        <div class="anchor-list ${kidId}-anchor-list">
          ${anchors.map((anchor) => renderAnchorCard(kidId, kidState, anchor)).join("")}
        </div>
      </section>

      ${renderAwardsSection(kidId, kidState)}
      ${renderUnlockablesSection(kidId, kidState, availablePoints)}
      ${renderReadingSection(kidId, kidState)}
    </section>
    ${uiState.momOpen ? renderMissionControl() : ""}
    ${uiState.moodModal.open ? renderMoodModal() : ""}
  `;

  syncSectionHighlight();
}

function renderSectionTabs(kidId) {
  const sections = kidId === "jack"
    ? [
        ["today", "Today's Quests"],
        ["world", "Awards"],
        ["reading", "Reading"]
      ]
    : [
        ["today", "Today's Wins"],
        ["world", "Awards"],
        ["reading", "Reading"]
      ];

  return sections
    .map(
      ([id, label]) => `
        <button
          class="tab-button ${uiState.activeSection === id ? "active" : ""}"
          type="button"
          data-section="${id}"
          aria-pressed="${uiState.activeSection === id}"
        >
          ${label}
        </button>
      `
    )
    .join("");
}

function renderMoodPanel(kidState) {
  return `
    <div class="mood-panel">
      <strong>Mood</strong>
      <div class="mood-options">
        ${APP_DATA.moods
          .map(
            (mood) => `
              <button
                class="mood-chip ${kidState.daily.mood === mood.id ? "selected" : ""}"
                type="button"
                data-mood="${mood.id}"
                aria-pressed="${kidState.daily.mood === mood.id}"
              >
                <span>${mood.emoji}</span>${mood.label}
              </button>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderKidHeader(kidId, kidState) {
  if (kidId === "jack") {
    return `
      <section class="simple-header jack-header">
        <div class="simple-header-row">
          <h2>Jack's Quest Base</h2>
          <div class="simple-header-meta">
            <span class="section-chip">Level ${getJackLevel(kidState.totalPoints)}</span>
            <span class="section-chip">${kidState.totalPoints} XP</span>
          </div>
        </div>
      </section>
    `;
  }

  return `
    <section class="simple-header livy-header">
      <div class="simple-header-row">
        <h2>Livy's Summer Edit</h2>
      </div>
    </section>
  `;
}

function renderJackMoodCard(kidState) {
  return `
    <section class="card section-card mood-card jack-mood-card" id="mood">
      <div class="section-heading">
        <h3>Mood Check-In</h3>
        <div class="section-chip">${capitalize(kidState.daily.mood || "Ready")}</div>
      </div>
      ${renderMoodPanel(kidState)}
    </section>
  `;
}

function renderLivyMoodCard(kidState) {
  return `
    <section class="card section-card mood-card livy-mood-card" id="mood">
      <div class="section-heading">
        <h3>Mood Check-In</h3>
        <div class="section-chip">${capitalize(kidState.daily.mood || "Ready")}</div>
      </div>
      ${renderMoodPanel(kidState)}
    </section>
  `;
}

function renderOliviaHeroMeta(kidState) {
  return `
    <div class="hero-meta editorial-meta">
      <span>${kidState.totalPoints} Points</span>
      <span>${kidState.streak} Day Streak</span>
    </div>
  `;
}

function renderJackHeroMeta(kidState) {
  return `
    <div class="jack-xp-panel">
      <div class="jack-xp-top">
        <span>Quest Level</span>
        <strong>Level ${getJackLevel(kidState.totalPoints)}</strong>
      </div>
      <div class="jack-xp-bar">
        <span style="width: ${getJackXpProgress(kidState.totalPoints)}%"></span>
      </div>
      <div class="hero-meta quest-meta">
        <span>${getJackXpProgress(kidState.totalPoints)} XP</span>
      </div>
    </div>
  `;
}

function renderOliviaHeroFocus(kidState) {
  const finishedBook = getLatestFinishedBook(kidState);
  const options = [
    finishedBook
      ? {
          label: "Finished book",
          title: finishedBook.book || "Reading win",
          caption: finishedBook.favorite ? "Favorite" : finishedBook.rating ? `${finishedBook.rating}/5` : "Saved",
          image: getEntryVisual(finishedBook)
        }
      : null,
    {
      label: "Today's edit",
      title: `${getTodayCompletedCount(kidState, "olivia")}/${APP_DATA.kids.olivia.anchors.length} complete`,
      caption: "Keep the edit moving",
      image: ""
    },
    {
      label: "Awards",
      title: `${getEarnedLivyAwards(kidState).length} earned`,
      caption: "Collect the ribbons",
      image: ""
    }
  ].filter(Boolean);

  const feature = options[getDailyRotationIndex(options.length, kidState.totalPoints)];
  return renderHeroFocusCard(feature, [
    renderMiniPill("Points", `${kidState.totalPoints}`),
    renderMiniPill("Reading", `${kidState.reading.books} books`),
    renderMiniPill("Awards", `${getEarnedLivyAwards(kidState).length}`)
  ]);
}

function renderJackHeroFocus(kidState) {
  const currentQuest = getCurrentJackDailyQuest(kidState);
  const latestBadge = getLatestBadge(kidState);
  const surprise = getJackSurprise(kidState);
  const options = [
    {
      label: "Quest level",
      title: `Level ${getJackLevel(kidState.totalPoints)}`,
      caption: `${getJackXpProgress(kidState.totalPoints)} XP to next`,
      image: "",
      noGraphic: true
    },
    currentQuest
      ? {
          label: "Current quest",
          title: currentQuest.title,
          caption: currentQuest.caption,
          image: "",
          noGraphic: true
        }
      : null,
    latestBadge
      ? {
          label: "Latest badge",
          title: latestBadge,
          caption: "Unlocked",
          image: "",
          noGraphic: true
        }
      : null,
    surprise
      ? {
          label: "Surprise",
          title: surprise.title,
          caption: surprise.caption,
          image: "",
          noGraphic: true
        }
      : null
  ].filter(Boolean);

  const feature = options[getDailyRotationIndex(options.length, kidState.completedDaysCount + kidState.totalPoints)];
  return renderHeroFocusCard(feature, [
    renderMiniPill("Level", `${getJackLevel(kidState.totalPoints)}`),
    renderMiniPill("Quest", currentQuest?.short || "Next"),
    renderMiniPill("Awards", `${getJackAwardCount(kidState)}`),
    renderMiniPill("Word", kidState.wordOfDay?.word || "Ready")
  ]);
}

function renderHeroFocusCard(feature, pills) {
  if (!feature) {
    return "";
  }

  return `
    <article class="hero-focus-card ${feature.image ? "with-image" : ""}">
      ${feature.image
        ? `<div class="hero-focus-image"><img src="${feature.image}" alt="${escapeHtml(feature.title)}" /></div>`
        : feature.noGraphic
          ? ""
          : `<div class="hero-focus-graphic"></div>`}
      <div class="hero-focus-copy">
        <span class="hero-focus-label">${escapeHtml(feature.label)}</span>
        <strong>${escapeHtml(feature.title)}</strong>
        <p>${escapeHtml(feature.caption)}</p>
        <div class="hero-focus-pills">
          ${pills.join("")}
        </div>
      </div>
    </article>
  `;
}

function renderMiniPill(label, value) {
  return `<span class="hero-mini-pill"><em>${escapeHtml(label)}</em>${escapeHtml(value)}</span>`;
}

function renderAnchorCard(kidId, kidState, anchor) {
  const done = Boolean(kidState.daily.completed[anchor.id]);
  const prompt = getAnchorPrompt(anchor, kidState.daily.date);

  return `
    <button
      class="anchor-item anchor-${anchor.id} ${done ? "done" : ""} ${kidId}-anchor"
      type="button"
      data-anchor="${anchor.id}"
      aria-pressed="${done}"
    >
      <span class="anchor-check">${done ? "✓" : ""}</span>
      <span class="anchor-copy">
        <span class="anchor-label">${anchor.label}</span>
        <span class="anchor-prompt">${escapeHtml(prompt)}</span>
      </span>
      <strong>+${anchor.points}</strong>
    </button>
  `;
}

function renderAwardsSection(kidId, kidState) {
  const count = kidId === "olivia" ? getEarnedLivyAwards(kidState).length : getJackAwardCount(kidState);
  return `
    <section class="card section-card world-card-panel ${kidId}-world" id="awards">
      <div class="section-heading">
        <h3>Awards</h3>
        <div class="section-chip">${count} earned</div>
      </div>
      ${renderStatusMessage("award", kidId)}
      <div class="feature-panel awards-panel">
        <div class="awards-grid">
          ${kidId === "olivia" ? renderLivyAwards(kidState) : renderJackBadges(kidState)}
        </div>
      </div>
    </section>
  `;
}

function renderUnlockablesSection(kidId, kidState, availablePoints) {
  return `
    <section class="card section-card unlockables-section" id="unlockables">
      <div class="section-heading">
        <h3>Unlockables</h3>
        <div class="section-chip">${availablePoints} ${kidId === "olivia" ? "Points" : "XP"}</div>
      </div>
      ${renderStatusMessage("rewards", kidId)}
      <div class="feature-panel unlockables-panel">
        ${kidId === "olivia" ? renderLivyUnlockables(kidState, availablePoints) : renderJackUnlockables(kidState, availablePoints)}
      </div>
    </section>
  `;
}

function renderReadingSection(kidId, kidState) {
  return `
    <section class="card section-card reading-card" id="reading">
      <div class="section-heading">
        <h3>Reading</h3>
        <div class="section-chip">${getTodayReadingMinutes(kidState)} min today</div>
      </div>
      ${renderStatusMessage("reading", kidId)}
      <div class="reading-summary-row">
        ${renderSnapshotItem("Minutes", `${kidState.reading.minutes}`)}
        ${renderSnapshotItem("Books", `${kidState.reading.books}`)}
      </div>
      <form class="stack-form reading-form" id="readingForm">
        <label>
          Minutes read
          <input name="minutes" type="number" min="0" />
        </label>
        <label>
          Book title
          <input name="book" type="text" maxlength="80" placeholder="Title" />
        </label>
        <label class="toggle-pill">
          <input name="finished" type="checkbox" />
          <span>Finished this book</span>
        </label>
        ${kidId === "olivia" ? renderOliviaReadingExtras() : ""}
        <button class="primary-button ${kidId === "jack" ? "jack-button" : ""}" type="submit">Save</button>
      </form>
      <div class="reading-stack ${kidId === "olivia" ? "olivia-reading-stack" : "jack-reading-stack"}">
        ${kidState.reading.log.length
          ? kidState.reading.log
              .slice()
              .reverse()
              .map((entry) => renderReadingCard(kidId, entry))
              .join("")
          : `<p class="empty-state">No books saved yet.</p>`}
      </div>
    </section>
  `;
}

function renderJackBadges(kidState) {
  const defs = APP_DATA.kids.jack.badges || [];

  return `
    <div class="badge-row">
      ${defs
        .map((badge) => {
          const progress = getJackAwardProgress(badge, kidState);
          const earned = isJackAwardEarned(badge.id, kidState);
          const pct = Math.max(8, Math.round((progress.current / progress.target) * 100));
          return `
            <article class="badge-tile ${earned ? "earned" : "locked"}">
              <div class="badge-ribbon" aria-hidden="true">${renderJackRibbonSvg(earned)}</div>
              <div class="badge-copy">
                <span>${earned ? "Award Earned" : escapeHtml(badge.subtitle || "Award")}</span>
                <strong>${escapeHtml(badge.name)}</strong>
                <p>${earned ? "Unlocked" : `${progress.current}/${progress.target}`}</p>
              </div>
              <div class="badge-progress"><span style="width:${Math.min(100, pct)}%"></span></div>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderJackRibbonSvg(earned) {
  return `
    <svg viewBox="0 0 64 64" role="presentation" focusable="false">
      <path d="M18 5h28l-6 18H24z" fill="${earned ? "#8fdcff" : "#d7e4ef"}"/>
      <path d="M22 23l-8 27 12-7 6 10 6-10 12 7-8-27z" fill="${earned ? "#5aa2ff" : "#a9bdcf"}"/>
      <circle cx="32" cy="24" r="13" fill="${earned ? "#f8fdff" : "#edf3f8"}" stroke="${earned ? "#4f91ff" : "#9eb1c2"}" stroke-width="2"/>
      <circle cx="32" cy="24" r="6.5" fill="${earned ? "#9ce8ff" : "#d7e1ea"}" opacity="0.95"/>
    </svg>
  `;
}

function renderJackUnlockables(kidState, availablePoints) {
  const rewards = APP_DATA.kids.jack.rewards || [];
  const ready = rewards.filter((reward) => !isRewardClaimed(kidState, reward) && availablePoints >= reward.cost);
  const locked = rewards.filter((reward) => !isRewardClaimed(kidState, reward) && availablePoints < reward.cost);

  return `
    <div class="unlockables-stack">
      <div class="unlockables-group">
        <div class="unlockables-heading">
          <strong>Ready to Claim</strong>
          <span>${ready.length}</span>
        </div>
        <div class="unlockables-list">
          ${ready.length
            ? ready.map((reward) => renderJackUnlockableCard(reward, availablePoints, true)).join("")
            : `<p class="empty-state">No unlockables ready yet.</p>`}
        </div>
      </div>
      <div class="unlockables-group">
        <div class="unlockables-heading">
          <strong>Locked</strong>
          <span>${locked.length}</span>
        </div>
        <div class="unlockables-list">
          ${locked.map((reward) => renderJackUnlockableCard(reward, availablePoints, false)).join("")}
        </div>
      </div>
    </div>
  `;
}

function renderJackUnlockableCard(reward, availablePoints, unlocked) {
  const pct = Math.max(8, Math.min(100, Math.round((availablePoints / reward.cost) * 100)));
  return `
    <article class="unlockable-card ${unlocked ? "unlocked" : "locked"}">
      <div class="unlockable-top">
        <strong>${escapeHtml(reward.title)}</strong>
        <span>${unlocked ? "UNLOCKED" : `${reward.cost} XP`}</span>
      </div>
      <div class="unlockable-progress">
        <span style="width:${unlocked ? 100 : pct}%"></span>
      </div>
      <div class="unlockable-bottom">
        <p>${unlocked ? "Ready to claim" : `${availablePoints}/${reward.cost} XP`}</p>
        ${unlocked
          ? `<button class="secondary-button jack-button small-button" type="button" data-reward="${reward.id}">Claim</button>`
          : ""}
      </div>
    </article>
  `;
}

function renderLivyUnlockables(kidState, availablePoints) {
  const rewards = APP_DATA.kids.olivia.rewards || [];
  const ready = rewards.filter((reward) => !isRewardClaimed(kidState, reward) && availablePoints >= reward.cost);
  const locked = rewards.filter((reward) => !isRewardClaimed(kidState, reward) && availablePoints < reward.cost);

  return `
    <div class="unlockables-stack livy-unlockables">
      <div class="unlockables-group">
        <div class="unlockables-heading">
          <strong>Ready to Claim</strong>
          <span>${ready.length}</span>
        </div>
        <div class="unlockables-list">
          ${ready.length
            ? ready.map((reward) => renderLivyUnlockableCard(reward, availablePoints, true)).join("")
            : `<p class="empty-state">No unlockables ready yet.</p>`}
        </div>
      </div>
      <div class="unlockables-group">
        <div class="unlockables-heading">
          <strong>Locked</strong>
          <span>${locked.length}</span>
        </div>
        <div class="unlockables-list">
          ${locked.map((reward) => renderLivyUnlockableCard(reward, availablePoints, false)).join("")}
        </div>
      </div>
    </div>
  `;
}

function renderLivyUnlockableCard(reward, availablePoints, unlocked) {
  const pct = Math.max(8, Math.min(100, Math.round((availablePoints / reward.cost) * 100)));
  return `
    <article class="unlockable-card livy-unlockable ${unlocked ? "unlocked" : "locked"}">
      <div class="unlockable-top">
        <strong>${escapeHtml(reward.title)}</strong>
        <span>${unlocked ? "UNLOCKED" : `${reward.cost} Points`}</span>
      </div>
      <div class="unlockable-progress">
        <span style="width:${unlocked ? 100 : pct}%"></span>
      </div>
      <div class="unlockable-bottom">
        <p>${unlocked ? "Ready to claim" : `${availablePoints}/${reward.cost} Points`}</p>
        ${unlocked
          ? `<button class="secondary-button small-button" type="button" data-reward="${reward.id}">Claim</button>`
          : ""}
      </div>
    </article>
  `;
}

function renderWorldTile(kidId, kidState, tile) {
  const level = getTileLevel(tile, kidState.totalPoints);
  const selected = kidState.selectedTile === tile.id;
  return `
    <button
      class="world-tile editorial-tile ${selected ? "selected" : ""}"
      type="button"
      data-world-tile="${tile.id}"
      aria-pressed="${selected}"
    >
      <span class="tile-icon">${tile.icon}</span>
      <h4>${escapeHtml(tile.name)}</h4>
      <p>Level ${level}</p>
      <div class="level-track">
        ${tile.thresholds.map((_, index) => `<span class="${index < level ? "filled" : ""}"></span>`).join("")}
      </div>
    </button>
  `;
}

function renderOliviaReadingExtras() {
  return `
    <div class="reading-detail-grid">
      <label class="rating-field" hidden>
        Rating
        <select name="rating">
          <option value="">-</option>
          <option value="1">1 star</option>
          <option value="2">2 stars</option>
          <option value="3">3 stars</option>
          <option value="4">4 stars</option>
          <option value="5">5 stars</option>
        </select>
      </label>
      <label class="toggle-pill">
        <input name="favorite" type="checkbox" />
        <span>New favorite</span>
      </label>
    </div>
  `;
}

function renderUploadField(target, preview, label) {
  return `
    <label class="upload-field">
      ${label}
      <input type="file" accept="image/*" data-upload-target="${target}" />
      ${preview ? `<div class="upload-preview"><img src="${preview}" alt="${escapeHtml(label)} preview" /></div>` : ""}
    </label>
  `;
}

function renderStatusMessage(area, kidId) {
  const notice = uiState.notice;
  if (!notice || notice.area !== area || notice.kidId !== kidId) {
    return "";
  }
  return `<span class="save-status">${escapeHtml(notice.text)}</span>`;
}

function renderWordOfDayCard(kidId, kidState) {
  const currentWord = kidState.wordOfDay;
  const claimedToday = Boolean(currentWord?.claimed && currentWord?.dateKey === getTodayKey());
  const rewardLabel = kidId === "olivia" ? "+20 points if used today" : "+15 XP if used today";
  const title = kidId === "olivia" ? "Word of the Day" : "Today's Quest Word";

  return `
    <section class="word-spotlight card ${kidId}-word-card">
      <div class="word-card-top">
        <div>
          <p class="eyebrow">${escapeHtml(title)}</p>
          <div class="word-title-row">
            <h3>${escapeHtml(currentWord.word)}</h3>
            ${currentWord.rarity ? `<span class="word-rarity">${escapeHtml(currentWord.rarity)}</span>` : ""}
          </div>
          <p class="word-definition">${escapeHtml(currentWord.definition)}</p>
        </div>
      </div>
      <div class="word-card-bottom">
        <strong class="word-reward">${escapeHtml(rewardLabel)}</strong>
        <form class="word-form" id="wordForm">
          <div class="word-actions">
            <button class="primary-button ${kidId === "jack" ? "jack-button" : ""}" type="submit" ${claimedToday ? "disabled" : ""}>
              ${claimedToday ? "Used today" : "I used it today"}
            </button>
            ${renderStatusMessage("word", kidId)}
          </div>
        </form>
      </div>
    </section>
  `;
}

function renderSummerWords(kidId, kidState) {
  if (!kidState.wordHistory?.length) {
    return `<p class="empty-state">No words saved yet.</p>`;
  }

  return kidState.wordHistory
    .slice()
    .reverse()
    .map(
      (entry) => `
        <article class="summer-word-item ${kidId}-summer-word-item">
          <span>${escapeHtml(entry.rarity || (kidId === "olivia" ? "Saved word" : "Quest word"))}</span>
          <strong>${escapeHtml(entry.word)}</strong>
          <p>${escapeHtml(entry.definition)}</p>
          ${entry.note ? `<em>${escapeHtml(entry.note)}</em>` : ""}
        </article>
      `
    )
    .join("");
}

function renderReadyUnlockables(kidId, kidState) {
  const ready = getReadyUnlockables(kidId, kidState);
  if (!ready.length) {
    return "";
  }

  return ready
    .map((reward) => `<article class="story-item"><strong>${escapeHtml(getKidDisplayName(kidId))} • ${escapeHtml(reward.title)}</strong><p>Ready to claim</p></article>`)
    .join("");
}

function renderCombinedWordHistory(oliviaState, jackState) {
  const entries = [
    ...oliviaState.wordHistory.map((entry) => ({ ...entry, kid: "Livy" })),
    ...jackState.wordHistory.map((entry) => ({ ...entry, kid: "Jack" }))
  ].sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  if (!entries.length) {
    return `<p class="empty-state">No words saved yet.</p>`;
  }

  return entries
    .map(
      (entry) => `
        <article class="story-item">
          <strong>${escapeHtml(entry.kid)} • ${escapeHtml(entry.word)}</strong>
          <p>${escapeHtml(entry.definition)}</p>
        </article>
      `
    )
    .join("");
}

function renderSnapshotItem(label, value) {
  return `
    <div class="era-preview-item">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "-")}</strong>
    </div>
  `;
}

function renderLivyAwards(kidState) {
  const defs = APP_DATA.kids.olivia.summerAwards || [];
  return defs
    .map((award) => {
      const progress = getLivyAwardProgress(award, kidState);
      const earned = isLivyAwardEarned(award.id, kidState);
      const pct = Math.max(8, Math.round((progress.current / progress.target) * 100));
      return `
        <article class="award-card ${earned ? "earned" : ""} ${uiState.notice?.awardId === award.id ? "celebrate" : ""}">
          <div class="award-ribbon" aria-hidden="true">${renderAwardRibbonSvg()}</div>
          <div class="award-copy">
            <span>${escapeHtml(award.subtitle)}</span>
            <strong>${escapeHtml(award.title)}</strong>
            <p>${earned ? "Award Earned" : `${progress.current}/${progress.target}`}</p>
          </div>
          <div class="award-progress">
            <span style="width:${Math.min(100, pct)}%"></span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderAwardRibbonSvg() {
  return `
    <svg viewBox="0 0 64 64" role="presentation" focusable="false">
      <defs>
        <linearGradient id="awardGold" x1="0" x2="1">
          <stop offset="0%" stop-color="#f7e9b7" />
          <stop offset="55%" stop-color="#e3b96a" />
          <stop offset="100%" stop-color="#f7d8a3" />
        </linearGradient>
      </defs>
      <path d="M18 5h28l-6 18H24z" fill="#d7a4b8"/>
      <path d="M22 23l-8 27 12-7 6 10 6-10 12 7-8-27z" fill="#d0a7b7"/>
      <circle cx="32" cy="24" r="13" fill="url(#awardGold)" stroke="#c79846" stroke-width="2"/>
      <circle cx="32" cy="24" r="6.5" fill="#fff8ea" opacity="0.9"/>
    </svg>
  `;
}

function renderReadingCard(kidId, entry) {
  const visual = getEntryVisual(entry);
  return `
    <article class="book-card ${kidId === "jack" ? "jack-book-card" : "olivia-book-card"}">
      <div class="book-cover">
        ${renderCompactVisual(visual, entry.book || "Book")}
      </div>
      <div class="book-card-copy">
        <strong>${escapeHtml(entry.book || "Reading Log")}</strong>
        <span>${entry.date}</span>
        <p>${entry.minutes} min</p>
        ${entry.finished ? `<span class="book-badge">Finished</span>` : ""}
        ${kidId === "olivia" && entry.finished && entry.rating ? `<span class="book-badge">Rating ${entry.rating}/5</span>` : ""}
        ${kidId === "olivia" && entry.favorite ? `<span class="book-badge favorite">Favorite</span>` : ""}
      </div>
    </article>
  `;
}

function renderCompactVisual(image, label) {
  return image
    ? `<img class="book-cover-image" src="${image}" alt="${escapeHtml(label)}" />`
    : `<div class="book-cover-placeholder"><span>${escapeHtml(getPlaceholderLetters(label))}</span></div>`;
}

function renderArchiveStats(kidId, kidState) {
  const questLabel = kidId === "jack" ? "Daily quests" : "Quests";
  const stats = [
    ["Reading", `${kidState.reading.minutes} min`],
    ["Books", `${kidState.reading.books}`],
    ["Days", `${kidState.completedDaysCount}`],
    ["Streak", `${kidState.streak}`],
    [questLabel, `${kidState.totalQuestsCompleted}`],
    ["Awards", `${kidId === "jack" ? getJackAwardCount(kidState) : getEarnedLivyAwards(kidState).length}`],
    ["Mood check-ins", `${kidState.moodHistory.length}`],
    ["Memories", `${kidState.story.length}`],
    ["Mood notes", `${kidState.moodNotes.length}`],
    ["Praise", `${kidState.praise.length}`]
  ];

  return stats
    .map(
      ([label, value]) => `
        <article class="mini-stat archive-stat">
          <span>${escapeHtml(label)}</span>
          <strong>${escapeHtml(value)}</strong>
        </article>
      `
    )
    .join("");
}

function renderArtifactWall(kidId, kidState) {
  const items = getArtifactItems(kidId, kidState);

  if (!items.length) {
    return `<p class="empty-state">Nothing collected yet.</p>`;
  }

  return items
    .map(
      (item, index) => `
        <article class="artifact-card ${kidId}-artifact ${kidId === "olivia" ? `artifact-variant-${index % 5}` : ""}">
          ${item.image ? `<img class="artifact-image" src="${item.image}" alt="${escapeHtml(item.title)}" />` : `<div class="artifact-badge">${escapeHtml(item.badge || getPlaceholderLetters(item.title))}</div>`}
          <div class="artifact-copy">
            <span>${escapeHtml(item.label)}</span>
            <strong>${escapeHtml(item.title)}</strong>
            <p>${escapeHtml(item.caption)}</p>
          </div>
        </article>
      `
    )
    .join("");
}

function renderMissionPreview(kidId, kidState) {
  const visiblePraise = kidState.praise.filter((entry) => entry.visible);
  const latestVisible = visiblePraise[visiblePraise.length - 1];

  return `
    <section class="card praise-strip">
      <div class="section-heading">
        <h3>Mama</h3>
        <button class="secondary-button small-button" type="button" data-open-mom="true">Open</button>
      </div>
      ${
        latestVisible
          ? `<p class="praise-copy">${escapeHtml(latestVisible.note)}</p><span class="praise-date">${latestVisible.date}</span>`
          : `<p class="empty-state">No live note.</p>`
      }
    </section>
  `;
}

function renderMissionControl() {
  const oliviaState = getKidState("olivia");
  const jackState = getKidState("jack");
  const moodNotes = [...oliviaState.moodNotes.map((entry) => ({ ...entry, kid: "Livy" })), ...jackState.moodNotes.map((entry) => ({ ...entry, kid: "Jack" }))]
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const recentArtifacts = [...getArtifactItems("olivia", oliviaState), ...getArtifactItems("jack", jackState)]
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 8);
  const readyClaimMarkup = `${renderReadyUnlockables("olivia", oliviaState)}${renderReadyUnlockables("jack", jackState)}`;
  const totalReady = getReadyUnlockables("olivia", oliviaState).length + getReadyUnlockables("jack", jackState).length;
  const wordHistoryMarkup = renderCombinedWordHistory(oliviaState, jackState);

  return `
    <section class="modal-backdrop">
      <div class="mom-modal mission-control-modal card" role="dialog" aria-modal="true" aria-label="Mission Control">
        <div class="section-heading">
          <h3>Mission Control</h3>
          <button class="ghost-button" type="button" data-close-mom="true">Close</button>
        </div>

        <div class="mission-overview-grid">
          ${renderMissionOverviewCard("Livy", oliviaState)}
          ${renderMissionOverviewCard("Jack", jackState)}
        </div>

        <form class="stack-form" id="momForm">
          <label>
            Kid
            <select name="kidId">
              <option value="${activeKidId || "olivia"}">${getKidDisplayName(activeKidId || "olivia")}</option>
              ${(activeKidId === "olivia")
                ? `<option value="jack">Jack</option>`
                : `<option value="olivia">Livy</option>`}
            </select>
          </label>
          <label>
            Praise
            <textarea name="note" rows="3" maxlength="180" placeholder="Add a note"></textarea>
          </label>
          <label class="toggle-pill">
            <input name="visible" type="checkbox" />
            <span>Show in app</span>
          </label>
          <button class="primary-button" type="submit">Save</button>
        </form>

        <div class="mission-stack">
          <div class="mission-block">
            <div class="section-heading">
              <h3>Mood Notes</h3>
              <div class="section-chip">${moodNotes.length}</div>
            </div>
            <div class="story-list">
              ${moodNotes.length
                ? moodNotes
                    .map(
                      (entry) => `
                        <article class="story-item">
                          <strong>${escapeHtml(entry.kid)} • ${entry.date} • ${capitalize(entry.mood)}</strong>
                          <p>${escapeHtml(entry.note)}</p>
                        </article>
                      `
                    )
                    .join("")
                : `<p class="empty-state">No mood notes yet.</p>`}
            </div>
          </div>

          <div class="mission-block">
            <div class="section-heading">
              <h3>Praise Notes</h3>
              <div class="section-chip">${oliviaState.praise.length + jackState.praise.length}</div>
            </div>
            <div class="story-list">
              ${renderPraiseList()}
            </div>
          </div>

          <div class="mission-block">
            <div class="section-heading">
              <h3>Ready to Claim</h3>
              <div class="section-chip">${totalReady}</div>
            </div>
            <div class="story-list">
              ${readyClaimMarkup || `<p class="empty-state">Nothing ready yet.</p>`}
            </div>
          </div>

          <div class="mission-block">
            <div class="section-heading">
              <h3>Summer Words</h3>
              <div class="section-chip">${oliviaState.wordHistory.length + jackState.wordHistory.length}</div>
            </div>
            <div class="story-list">
              ${wordHistoryMarkup}
            </div>
          </div>

          <div class="mission-block">
            <div class="section-heading">
              <h3>Recent Artifacts</h3>
              <div class="section-chip">${recentArtifacts.length}</div>
            </div>
            <div class="mission-artifact-grid">
              ${recentArtifacts.length
                ? recentArtifacts
                    .map(
                      (item) => `
                        <article class="mission-artifact-card">
                          ${item.image ? `<img src="${item.image}" alt="${escapeHtml(item.title)}" />` : `<div class="mission-artifact-badge">${escapeHtml(item.badge || getPlaceholderLetters(item.title))}</div>`}
                          <strong>${escapeHtml(item.title)}</strong>
                        </article>
                      `
                    )
                    .join("")
                : `<p class="empty-state">No artifacts yet.</p>`}
            </div>
          </div>

          <div class="mission-block">
            <div class="section-heading">
              <h3>Livy Archive</h3>
              <div class="section-chip">${getArtifactItems("olivia", oliviaState).length}</div>
            </div>
            ${renderMamaArchive("olivia", oliviaState)}
          </div>

          <div class="mission-block">
            <div class="section-heading">
              <h3>Jack Archive</h3>
              <div class="section-chip">${getArtifactItems("jack", jackState).length}</div>
            </div>
            ${renderMamaArchive("jack", jackState)}
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderMissionOverviewCard(name, kidState) {
  const kidId = name === "Livy" ? "olivia" : name.toLowerCase();
  const readyCount = getReadyUnlockables(kidId, kidState).length;
  return `
    <article class="mission-overview-card">
      <div class="section-heading compact">
        <h4>${name}</h4>
        <div class="section-chip">${kidState.completedDaysCount} days</div>
      </div>
      <div class="mission-overview-stats">
        <span>${kidState.totalPoints} ${APP_DATA.kids[kidId].xpName}</span>
        <span>${kidState.reading.books} books</span>
        <span>${readyCount} ready</span>
      </div>
      <p>${escapeHtml(buildSummerSummary(kidId, kidState)[0])}</p>
    </article>
  `;
}

function renderPraiseList() {
  const entries = ["olivia", "jack"]
    .flatMap((kidId) => getKidState(kidId).praise.map((entry) => ({ ...entry, kid: getKidDisplayName(kidId) })))
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  if (!entries.length) {
    return `<p class="empty-state">No praise yet.</p>`;
  }

  return entries
    .map(
      (entry) => `
        <article class="story-item">
          <strong>${escapeHtml(entry.kid)} • ${entry.date}${entry.visible ? " • Live" : ""}</strong>
          <p>${escapeHtml(entry.note)}</p>
        </article>
      `
    )
    .join("");
}

function renderMamaArchive(kidId, kidState) {
  return `
    <div class="mama-archive-stack">
      <div class="archive-stats">
        ${renderArchiveStats(kidId, kidState)}
      </div>
      <div class="archive-block">
        <h4 class="subhead">What I Did This Summer</h4>
        <ul class="summary-list">
          ${buildSummerSummary(kidId, kidState).map((item) => `<li>${item}</li>`).join("")}
        </ul>
      </div>
      <div class="archive-block">
        <h4 class="subhead">Summer Artifacts</h4>
        <div class="artifact-wall ${kidId}-artifact-wall">
          ${renderArtifactWall(kidId, kidState)}
        </div>
      </div>
      <div class="archive-block">
        <h4 class="subhead">Reading Summary</h4>
        <div class="reading-stack archive-reading-stack">
          ${kidState.reading.log.length
            ? kidState.reading.log
                .slice()
                .reverse()
                .map((entry) => renderReadingCard(kidId, entry))
                .join("")
            : `<p class="empty-state">No reads yet.</p>`}
        </div>
      </div>
      <div class="archive-block">
        <h4 class="subhead">Timeline</h4>
        <div class="timeline">
          ${buildTimeline(kidId, kidState)
            .map(
              (entry) => `
                <article class="timeline-item">
                  <strong>${entry.date}</strong>
                  <p>${escapeHtml(entry.text)}</p>
                </article>
              `
            )
            .join("")}
        </div>
      </div>
    </div>
  `;
}

function renderMoodModal() {
  if (uiState.moodModal.step === "saved") {
    return `
      <section class="modal-backdrop">
        <div class="mom-modal mood-modal card" role="dialog" aria-modal="true" aria-label="Saved for Mama">
          <div class="section-heading">
            <h3>Saved for Mama.</h3>
            <button class="ghost-button" type="button" data-close-mood="true">Close</button>
          </div>
        </div>
      </section>
    `;
  }

  if (uiState.moodModal.step === "write") {
    return `
      <section class="modal-backdrop">
        <div class="mom-modal mood-modal card" role="dialog" aria-modal="true" aria-label="Want Mama to know">
          <div class="section-heading">
            <h3>Want Mama to know?</h3>
            <button class="ghost-button" type="button" data-close-mood="true">Close</button>
          </div>
          <form class="stack-form" id="moodNoteForm">
            <label>
              Note
              <textarea name="note" rows="4" maxlength="180" placeholder="What do you want Mama to know?"></textarea>
            </label>
            <button class="primary-button" type="submit">Send to Mama</button>
          </form>
        </div>
      </section>
    `;
  }

  return `
    <section class="modal-backdrop">
      <div class="mom-modal mood-modal card" role="dialog" aria-modal="true" aria-label="Want Mama to know">
        <div class="section-heading">
          <h3>Want Mama to know?</h3>
          <button class="ghost-button" type="button" data-close-mood="true">Close</button>
        </div>
        <p class="modal-kid">You can write a quick note, or skip it.</p>
        <div class="modal-actions">
          <button class="primary-button" type="button" data-mood-write="true">Write a note</button>
          <button class="secondary-button" type="button" data-mood-skip="true">Skip</button>
        </div>
      </div>
    </section>
  `;
}

function setActiveSection(sectionId) {
  uiState.activeSection = sectionId;
  const target = document.getElementById(sectionId);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  syncSectionHighlight();
}

function syncSectionHighlight() {
  app.querySelectorAll("[data-section]").forEach((button) => {
    const active = button.dataset.section === uiState.activeSection;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function toggleAnchor(kidId, anchorId) {
  ensureKidState(kidId);
  const kidState = state.kids[kidId];
  const anchor = APP_DATA.kids[kidId].anchors.find((item) => item.id === anchorId);

  if (!anchor) {
    return;
  }

  const isDone = Boolean(kidState.daily.completed[anchorId]);
  kidState.daily.completed[anchorId] = !isDone;
  kidState.totalPoints += isDone ? -anchor.points : anchor.points;
  kidState.lifetimeAnchorCounts[anchorId] = Math.max(0, (kidState.lifetimeAnchorCounts[anchorId] || 0) + (isDone ? -1 : 1));
  updateQuestCount(kidState, isDone ? -1 : 1);
  updateStreakIfNeeded(kidId);
  const newAwards = kidId === "olivia" ? syncLivyAwards(kidState) : syncJackAwards(kidState);
  persist();
  if (newAwards.length) {
    kidId === "olivia" ? setAwardNotice(newAwards[0]) : setNotice("jack", "award", "Award Earned");
  }
  renderDashboard(kidId);
}

function toggleQuestStep(questId, stepIndex) {
  ensureKidState("jack");
  const steps = state.kids.jack.skillQuests[questId];

  if (!steps || typeof steps[stepIndex] === "undefined") {
    return;
  }

  steps[stepIndex] = !steps[stepIndex];
  persist();
  renderDashboard("jack");
}

function toggleCreativeArc(arcName) {
  ensureKidState("olivia");
  const kidState = state.kids.olivia;
  const item = kidState.creativeArcs.find((arc) => arc.name === arcName);

  if (!item) {
    return;
  }

  const wasActive = item.active;
  item.active = !item.active;
  if (!wasActive && !item.everActivated) {
    item.everActivated = true;
    kidState.totalPoints += 10;
  }
  kidState.story.push({
    id: createId("arc"),
    date: prettyDate(),
    dateKey: getTodayKey(),
    prompt: "Creative Arc",
    note: `${item.active ? "Started" : "Paused"} ${item.name}`,
    photo: "",
    kind: "creative"
  });
  const newAwards = syncLivyAwards(kidState);
  persist();
  setNotice("olivia", "era", item.active ? "Arc saved" : "Arc updated");
  if (newAwards.length) {
    setAwardNotice(newAwards[0]);
  }
  renderDashboard("olivia");
}

function refreshWordOfDay(kidId) {
  ensureKidState(kidId);
  const kidState = state.kids[kidId];
  const today = getTodayKey();

  if (kidState.wordOfDay?.claimed && kidState.wordOfDay?.dateKey === today) {
    return;
  }

  const refreshCount = (kidState.wordOfDay?.refreshCount || 0) + 1;
  kidState.wordOfDay = {
    ...createEmptyWordState(),
    ...pickWordOfTheDay(kidId, refreshCount),
    dateKey: today,
    refreshCount
  };
  persist();
  renderDashboard(kidId);
}

function updateQuestCount(kidState, delta) {
  kidState.totalQuestsCompleted = Math.max(0, kidState.totalQuestsCompleted + delta);
}

function setMood(kidId, moodId) {
  ensureKidState(kidId);
  const kidState = state.kids[kidId];
  const today = getTodayKey();
  kidState.daily.mood = moodId;
  upsertByDate(kidState.moodHistory, today, {
    date: prettyDate(),
    dateKey: today,
    mood: moodId
  });
  persist();

  if (moodId === "wobbly" || moodId === "stormy") {
    uiState.moodModal = {
      open: true,
      kidId,
      moodId,
      step: "prompt"
    };
  } else {
    closeMoodModal();
  }

  renderDashboard(kidId);
}

function closeMoodModal() {
  uiState.moodModal = {
    open: false,
    kidId: "",
    moodId: "",
    step: "prompt"
  };
}

function selectWorldTile(kidId, tileId) {
  ensureKidState(kidId);
  const kidState = state.kids[kidId];

  if (kidId === "jack") {
    const tile = APP_DATA.kids.jack.tiles.find((item) => item.id === tileId);
    if (!tile || kidState.completedDaysCount < tile.unlockDays) {
      return;
    }
  }

  kidState.selectedTile = tileId;
  persist();
  renderDashboard(kidId);
}

async function saveReading(kidId, formData) {
  const minutes = Number(formData.get("minutes")) || 0;
  const book = String(formData.get("book") || "").trim();
  const finished = formData.get("finished") === "on";
  const rating = Number(formData.get("rating")) || 0;
  const favorite = formData.get("favorite") === "on";
  if (!minutes && !book && !finished) {
    return;
  }

  const kidState = state.kids[kidId];
  const today = getTodayKey();
  const cover = await fetchBookCover(book);
  const readingPoints = minutes + (finished ? 25 : 0) + (kidId === "olivia" && favorite ? 10 : 0);

  kidState.reading.minutes += minutes;
  if (finished) {
    kidState.reading.books += 1;
  }
  kidState.totalPoints += readingPoints;

  kidState.reading.log.push({
    id: createId("read"),
    date: prettyDate(),
    dateKey: today,
    minutes,
    book,
    finished,
    rating: kidId === "olivia" && finished ? rating : 0,
    favorite: kidId === "olivia" ? favorite : false,
    cover,
    photo: ""
  });

  const newAwards = kidId === "olivia" ? syncLivyAwards(kidState) : syncJackAwards(kidState);
  uiState.uploadPreviews.reading = "";
  persist();
  setNotice(kidId, "reading", "Saved");
  if (newAwards.length) {
    kidId === "olivia" ? setAwardNotice(newAwards[0]) : setNotice("jack", "award", "Award Earned");
  }
  renderDashboard(kidId);
}

async function saveStory(kidId, formData) {
  const prompt = String(formData.get("prompt") || "").trim();
  const note = String(formData.get("note") || "").trim();
  const photo = kidId === "olivia" ? uiState.uploadPreviews.story || "" : "";

  if (!note && !photo) {
    return;
  }

  state.kids[kidId].story.push({
    id: createId("story"),
    date: prettyDate(),
    dateKey: getTodayKey(),
    prompt,
    note,
    photo,
    kind: inferStoryKind(kidId, prompt, note)
  });

  const newAwards = kidId === "olivia" ? syncLivyAwards(state.kids[kidId]) : [];
  uiState.uploadPreviews.story = "";
  persist();
  setNotice(kidId, "archive", "Saved");
  if (newAwards.length) {
    setAwardNotice(newAwards[0]);
  }
  renderDashboard(kidId);
}

function saveWordUsage(kidId, formData) {
  ensureKidState(kidId);
  const kidState = state.kids[kidId];
  const today = getTodayKey();
  const currentWord = kidState.wordOfDay;

  if (!currentWord?.word || currentWord.dateKey !== today || currentWord.claimed) {
    return;
  }

  const note = String(formData.get("usage") || "").trim();
  const points = kidId === "olivia" ? 20 : 15;

  kidState.totalPoints += points;
  kidState.wordOfDay = {
    ...currentWord,
    claimed: true,
    note,
    completedDate: prettyDate(),
    pointsAwarded: points
  };
  kidState.wordHistory.push({
    id: createId("word"),
    date: prettyDate(),
    dateKey: today,
    word: currentWord.word,
    definition: currentWord.definition,
    rarity: currentWord.rarity,
    note,
    points,
    text: `${kidId === "olivia" ? "Used" : "Completed"} ${currentWord.word}`
  });

  persist();
  setNotice(kidId, "word", "Saved");
  renderDashboard(kidId);
}

function savePraise(formData) {
  const kidId = String(formData.get("kidId") || activeKidId || "olivia");
  const note = String(formData.get("note") || "").trim();
  const visible = formData.get("visible") === "on";

  if (!note) {
    return;
  }

  ensureKidState(kidId);
  state.kids[kidId].praise.push({
    date: prettyDate(),
    dateKey: getTodayKey(),
    note,
    visible
  });

  persist();
  renderDashboard(activeKidId || kidId);
}

function saveMoodNote(formData) {
  const note = String(formData.get("note") || "").trim();
  const kidId = uiState.moodModal.kidId;
  const mood = uiState.moodModal.moodId;

  if (!kidId || !note) {
    return;
  }

  state.kids[kidId].moodNotes.push({
    date: prettyDate(),
    dateKey: getTodayKey(),
    mood,
    note
  });

  persist();
  uiState.moodModal.step = "saved";
  renderDashboard(kidId);
}

function redeemReward(kidId, rewardId) {
  const kid = APP_DATA.kids[kidId];
  const reward = kid.rewards.find((entry) => entry.id === rewardId);
  const kidState = state.kids[kidId];
  const available = kidState.totalPoints - kidState.spentPoints;

  if (!reward || available < reward.cost) {
    return;
  }

  kidState.spentPoints += reward.cost;
  kidState.rewardsClaimed.push({
    id: reward.id,
    date: prettyDate(),
    dateKey: getTodayKey(),
    title: reward.title,
    cost: reward.cost
  });

  persist();
  setNotice(kidId, "rewards", "Claimed");
  renderDashboard(kidId);
}

function updateStreakIfNeeded(kidId) {
  const kidState = state.kids[kidId];
  const today = getTodayKey();
  const allDone = getTodayCompletedCount(kidState, kidId) === APP_DATA.kids[kidId].anchors.length;

  if (!allDone || kidState.lastFullCompletionDate === today) {
    return;
  }

  if (!kidState.lastFullCompletionDate) {
    kidState.streak += 1;
  } else {
    const diff = daysBetween(kidState.lastFullCompletionDate, today);
    kidState.streak = diff === 1 ? kidState.streak + 1 : 1;
  }

  kidState.lastFullCompletionDate = today;

  if (!kidState.completedDates.includes(today)) {
    kidState.completedDates.push(today);
    kidState.completedDaysCount += 1;
    kidState.questHistory.push({
      date: prettyDate(),
      dateKey: today,
      text: kidId === "jack" ? "Cleared the daily quest board" : "Closed out the daily edit"
    });
  }
}

function ensureKidState(kidId) {
  if (!state.kids[kidId]) {
    state.kids[kidId] = createKidState(kidId);
  }

  migrateKidState(state.kids[kidId], kidId);
  persist();
}

function getKidState(kidId) {
  ensureKidState(kidId);
  return state.kids[kidId];
}

function syncDailyState(kidId) {
  const kidState = state.kids[kidId];
  const today = getTodayKey();

  if (kidState.daily.date === today) {
    return;
  }

  kidState.daily = {
    date: today,
    mood: "",
    completed: buildDailyCompletionState(kidId)
  };

  persist();
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(APP_DATA.storageKey));
    if (saved && typeof saved === "object") {
      return { kids: saved.kids || {} };
    }
  } catch (error) {
    console.warn("Could not load Summer HQ state", error);
  }

  return { kids: {} };
}

function persist() {
  try {
    localStorage.setItem(APP_DATA.storageKey, JSON.stringify(state));
  } catch (error) {
    console.warn("Could not save Summer HQ state", error);
  }
}

function createKidState(kidId) {
  const kid = APP_DATA.kids[kidId];
  return {
    totalPoints: 0,
    spentPoints: 0,
    streak: 0,
    completedDaysCount: 0,
    totalQuestsCompleted: 0,
    completedDates: [],
    lastFullCompletionDate: null,
    selectedTile: "",
    unlockedZones: [],
    zoneHistory: [],
    questHistory: [],
    moodHistory: [],
    moodNotes: [],
    awardsEarned: [],
    awardHistory: [],
    wordHistory: [],
    lifetimeAnchorCounts: Object.fromEntries(APP_DATA.kids[kidId].anchors.map((anchor) => [anchor.id, 0])),
    wordOfDay: createEmptyWordState(),
    daily: {
      date: getTodayKey(),
      mood: "",
      completed: buildDailyCompletionState(kidId)
    },
    reading: {
      minutes: 0,
      books: 0,
      log: []
    },
    story: [],
    praise: [],
    rewardsClaimed: [],
    creativeArcs: kidId === "olivia"
      ? kid.creativeArcs.map((name) => ({ name, active: false, everActivated: false }))
      : [],
    skillQuests: kidId === "jack"
      ? Object.fromEntries(
          Object.entries(kid.skillQuests).map(([questId, quest]) => [questId, quest.steps.map(() => false)])
        )
      : {}
  };
}

function migrateKidState(kidState, kidId) {
  kidState.totalPoints ||= 0;
  kidState.spentPoints ||= 0;
  kidState.streak ||= 0;
  kidState.completedDaysCount ||= 0;
  kidState.totalQuestsCompleted ||= 0;
  kidState.completedDates ||= [];
  kidState.unlockedZones ||= [];
  kidState.zoneHistory ||= [];
  kidState.questHistory ||= [];
  kidState.moodHistory ||= [];
  kidState.moodNotes ||= [];
  kidState.awardsEarned ||= [];
  kidState.awardHistory ||= [];
  kidState.wordHistory ||= [];
  kidState.lifetimeAnchorCounts ||= {};
  kidState.wordOfDay ||= createEmptyWordState();
  kidState.story ||= [];
  kidState.praise ||= [];
  kidState.rewardsClaimed ||= [];
  kidState.selectedTile ||= "";
  kidState.reading ||= { minutes: 0, books: 0, log: [] };
  kidState.reading.log ||= [];
  if (kidState.settings) {
    delete kidState.settings;
  }
  kidState.daily ||= { date: getTodayKey(), mood: "", completed: {} };
  kidState.daily.completed = Object.fromEntries(
    APP_DATA.kids[kidId].anchors.map((anchor) => [
      anchor.id,
      Boolean(kidState.daily.completed?.[anchor.id] ?? kidState.daily.completed?.[mapLegacyAnchorId(anchor.id)])
    ])
  );
  APP_DATA.kids[kidId].anchors.forEach((anchor) => {
    kidState.lifetimeAnchorCounts[anchor.id] ||= 0;
  });
  kidState.totalQuestsCompleted = Math.max(
    kidState.totalQuestsCompleted,
    Object.values(kidState.daily.completed).filter(Boolean).length
  );

  kidState.story = kidState.story.map((entry) => ({
    photo: "",
    kind: inferStoryKind(kidId, entry.prompt || "", entry.note || ""),
    ...entry
  }));

  kidState.reading.log = kidState.reading.log.map((entry) => ({
    photo: "",
    ...entry
  }));

  if (kidId === "olivia") {
    if (!Array.isArray(kidState.creativeArcs) || kidState.creativeArcs.length === 0) {
      kidState.creativeArcs = APP_DATA.kids.olivia.creativeArcs.map((name) => ({ name, active: false, everActivated: false }));
    } else {
      kidState.creativeArcs = kidState.creativeArcs.map((arc) => ({
        everActivated: false,
        ...arc
      }));
    }
  }

  if (kidId === "jack") {
    kidState.skillQuests ||= {};
    Object.entries(APP_DATA.kids.jack.skillQuests).forEach(([questId, quest]) => {
      const current = kidState.skillQuests[questId];
      kidState.skillQuests[questId] = Array.isArray(current) && current.length === quest.steps.length
        ? current.map(Boolean)
        : quest.steps.map((_, index) => Boolean(current?.[index]));
    });
  }
}

async function fetchBookCover(title) {
  if (!title) {
    return makePlaceholderCover(title);
  }

  try {
    const query = encodeURIComponent(title);
    const response = await fetch(`https://openlibrary.org/search.json?title=${query}&limit=1`);
    if (!response.ok) {
      return makePlaceholderCover(title);
    }

    const data = await response.json();
    const first = data.docs?.[0];
    if (first?.cover_i) {
      return {
        type: "url",
        url: `https://covers.openlibrary.org/b/id/${first.cover_i}-M.jpg`
      };
    }
  } catch (error) {
    console.warn("Book cover lookup failed", error);
  }

  return makePlaceholderCover(title);
}

function makePlaceholderCover(title) {
  return {
    type: "placeholder",
    label: title || "Book"
  };
}

function upsertByDate(list, dateKey, value) {
  const index = list.findIndex((item) => item.dateKey === dateKey);
  if (index >= 0) {
    list[index] = { ...list[index], ...value };
  } else {
    list.push(value);
  }
}

function buildSummerSummary(kidId, kidState) {
  const awardLine = kidId === "jack"
    ? `I earned ${getJackAwardCount(kidState)} awards.`
    : `I earned ${getEarnedLivyAwards(kidState).length} awards.`;
  return [
    `I read ${kidState.reading.minutes} minutes.`,
    `I finished ${kidState.reading.books} books.`,
    `I completed ${kidState.completedDaysCount} summer days.`,
    awardLine,
    `I saved ${kidState.story.length} summer memories.`,
    `I completed ${kidState.totalQuestsCompleted} quests.`
  ];
}

function buildTimeline(kidId, kidState) {
  const items = [];

  kidState.reading.log.forEach((entry) => {
    items.push({
      date: entry.date,
      dateKey: entry.dateKey,
      text: entry.finished && entry.book ? `Finished ${entry.book}` : `Logged ${entry.minutes} min${entry.book ? ` with ${entry.book}` : ""}`
    });
  });

  kidState.story.forEach((entry) => {
    items.push({
      date: entry.date,
      dateKey: entry.dateKey,
      text: entry.note || `${entry.prompt} saved`
    });
  });

  kidState.questHistory.forEach((entry) => items.push(entry));
  kidState.awardHistory?.forEach((entry) => items.push(entry));
  kidState.wordHistory?.forEach((entry) => items.push({
    date: entry.date,
    dateKey: entry.dateKey,
    text: entry.text || `Used ${entry.word}`
  }));

  return items
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 30);
}

function getArtifactItems(kidId, kidState) {
  const readingArtifacts = kidState.reading.log.map((entry) => ({
    id: entry.id || createId("legacy-read"),
    label: "Reading",
    title: entry.book || "Reading",
    caption: entry.finished ? "Finished" : `${entry.minutes} min`,
    date: entry.date,
    dateKey: entry.dateKey,
    image: kidId === "olivia" ? getEntryVisual(entry) : "",
    badge: ""
  }));

  const memoryArtifacts = kidState.story.map((entry) => ({
    id: entry.id || createId("legacy-story"),
    label: entry.kind === "creative" ? "Creative" : entry.kind === "build" ? "Build" : "Memory",
    title: entry.prompt || "Memory",
    caption: entry.note || "Saved",
    date: entry.date,
    dateKey: entry.dateKey,
    image: kidId === "olivia" ? entry.photo || "" : "",
    badge: ""
  }));

  const badgeArtifacts = kidId === "jack"
    ? getEarnedJackAwards(kidState).map((badge) => ({
        id: `badge-${badge.id}`,
        label: "Award",
        title: badge.title,
        caption: "Quest proof",
        date: badge.date,
        dateKey: badge.dateKey,
        image: "",
        badge: badge.title
      }))
    : [];

  const awardArtifacts = kidId === "olivia"
    ? getEarnedLivyAwards(kidState).map((award) => ({
        id: `award-${award.id}`,
        label: "Award",
        title: award.title,
        caption: "Recognition",
        date: award.date,
        dateKey: award.dateKey,
        image: "",
        badge: "AW"
      }))
    : [];

  return [...memoryArtifacts, ...readingArtifacts, ...badgeArtifacts, ...awardArtifacts]
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 24);
}

function getTodayCompletedCount(kidState, kidId) {
  return APP_DATA.kids[kidId].anchors.filter((anchor) => kidState.daily.completed[anchor.id]).length;
}

function isRewardClaimed(kidState, reward) {
  return (kidState.rewardsClaimed || []).some((entry) => entry.id === reward.id || entry.title === reward.title);
}

function getReadyUnlockables(kidId, kidState) {
  const rewards = APP_DATA.kids[kidId].rewards || [];
  const availablePoints = kidState.totalPoints - kidState.spentPoints;
  return rewards.filter((reward) => !isRewardClaimed(kidState, reward) && availablePoints >= reward.cost);
}

function getTodayReadingMinutes(kidState) {
  const today = getTodayKey();
  return kidState.reading.log
    .filter((entry) => entry.dateKey === today)
    .reduce((total, entry) => total + entry.minutes, 0);
}

function getUnlockedZoneCount(kidId, kidState) {
  if (kidId !== "jack") {
    return APP_DATA.kids.olivia.tiles.filter((tile) => getTileLevel(tile, kidState.totalPoints) > 1).length;
  }

  return APP_DATA.kids.jack.tiles.filter((tile) => kidState.completedDaysCount >= tile.unlockDays).length;
}

function getJackLevel(points) {
  return Math.floor(points / 100) + 1;
}

function getJackXpProgress(points) {
  return points % 100;
}

function getJackStatusText(kidState) {
  return `Level ${getJackLevel(kidState.totalPoints)}`;
}

function getEarnedJackAwards(kidState) {
  return (kidState.awardsEarned || []).filter((award) => award.kidId === "jack");
}

function isJackAwardEarned(awardId, kidState) {
  return getEarnedJackAwards(kidState).some((award) => award.id === awardId);
}

function getJackAwardMetrics(kidState) {
  return {
    outside: kidState.lifetimeAnchorCounts?.outside || 0,
    movement: kidState.lifetimeAnchorCounts?.movement || 0,
    room: kidState.lifetimeAnchorCounts?.room || 0,
    create: kidState.lifetimeAnchorCounts?.create || 0,
    guitar: kidState.lifetimeAnchorCounts?.guitar || 0,
    solo: kidState.lifetimeAnchorCounts?.solo || 0,
    completedDays: kidState.completedDaysCount || 0,
    readingBooks: kidState.reading.books || 0
  };
}

function getJackAwardProgress(award, kidState) {
  const metrics = getJackAwardMetrics(kidState);
  const current = Math.min(metrics[award.metric] || 0, award.target);
  return { current, target: award.target };
}

function syncJackAwards(kidState) {
  const defs = APP_DATA.kids.jack.badges || [];
  const metrics = getJackAwardMetrics(kidState);
  const newlyEarned = [];

  defs.forEach((award) => {
    if (!isJackAwardEarned(award.id, kidState) && (metrics[award.metric] || 0) >= award.target) {
      const earnedEntry = {
        id: award.id,
        kidId: "jack",
        title: award.name,
        subtitle: award.subtitle,
        date: prettyDate(),
        dateKey: getTodayKey()
      };
      kidState.awardsEarned.push(earnedEntry);
      kidState.awardHistory.push({
        date: earnedEntry.date,
        dateKey: earnedEntry.dateKey,
        text: `Award Earned: ${award.name}`
      });
      newlyEarned.push(earnedEntry);
    }
  });

  return newlyEarned;
}

function getCurrentJackDailyQuest(kidState) {
  const nextAnchor = APP_DATA.kids.jack.anchors.find((anchor) => !kidState.daily.completed[anchor.id]);
  if (nextAnchor) {
    return {
      title: nextAnchor.label,
      short: nextAnchor.label.split(" ")[0],
      caption: getAnchorPrompt(nextAnchor, kidState.daily.date)
    };
  }

  return {
    title: "Today's Quests",
    short: "Done",
    caption: "All quests complete"
  };
}

function getJackAwardCount(kidState) {
  return getEarnedJackAwards(kidState).length;
}

function getLatestBadge(kidState) {
  const badges = getEarnedJackAwards(kidState);
  return badges[badges.length - 1]?.title || "";
}

function getLatestFinishedBook(kidState) {
  return kidState.reading.log.slice().reverse().find((entry) => entry.finished) || null;
}

function getLivyReadingSnapshot(kidState) {
  const latest = kidState.reading.log[kidState.reading.log.length - 1];
  const current = latest?.book || "Nothing yet";

  return {
    current
  };
}

function getLatestStory(kidState) {
  return kidState.story[kidState.story.length - 1] || null;
}

function getLatestPhotoArtifact(kidId, kidState) {
  return getArtifactItems(kidId, kidState).find((item) => item.image) || null;
}

function getEarnedLivyAwards(kidState) {
  return kidState.awardsEarned || [];
}

function isLivyAwardEarned(awardId, kidState) {
  return getEarnedLivyAwards(kidState).some((award) => award.id === awardId);
}

function getLivyAwardMetrics(kidState) {
  const creativeEntries = kidState.story.filter((entry) => entry.kind === "creative").length;

  return {
    books: kidState.reading.books,
    creativeEntries,
    clarinetSessions: kidState.lifetimeAnchorCounts?.clarinet || 0,
    streak: kidState.streak,
    readingMinutes: kidState.reading.minutes,
    soloSessions: kidState.lifetimeAnchorCounts?.solo || 0,
    wordUses: kidState.wordHistory?.length || 0,
    completedDays: kidState.completedDaysCount || 0
  };
}

function getLivyAwardProgress(award, kidState) {
  const metrics = getLivyAwardMetrics(kidState);
  const current = Math.min(metrics[award.metric] || 0, award.target);
  return {
    current,
    target: award.target
  };
}

function syncLivyAwards(kidState) {
  const defs = APP_DATA.kids.olivia.summerAwards || [];
  const metrics = getLivyAwardMetrics(kidState);
  const newlyEarned = [];

  defs.forEach((award) => {
    const alreadyEarned = isLivyAwardEarned(award.id, kidState);
    if (!alreadyEarned && (metrics[award.metric] || 0) >= award.target) {
      const earnedEntry = {
        id: award.id,
        title: award.title,
        subtitle: award.subtitle,
        date: prettyDate(),
        dateKey: getTodayKey()
      };
      kidState.awardsEarned.push(earnedEntry);
      kidState.awardHistory.push({
        date: earnedEntry.date,
        dateKey: earnedEntry.dateKey,
        text: `Award Earned: ${award.title}`
      });
      newlyEarned.push(earnedEntry);
    }
  });

  return newlyEarned;
}

function getJackSurprise(kidState) {
  const surprises = [
    { title: "Mystery Quest", short: "Mystery", caption: "Hidden mission" },
    { title: "Bonus XP", short: "XP", caption: "+10 vibe" },
    { title: "Quest Streak", short: "Streak", caption: "Keep the streak going" },
    { title: "Secret Badge", short: "Badge", caption: "Keep exploring" },
    { title: "Mama Challenge", short: "Mama", caption: "Ask for a mission" }
  ];
  return surprises[getDailyRotationIndex(surprises.length, kidState.totalPoints + kidState.completedDaysCount)];
}

function renderJackSurpriseChips(surprise) {
  const labels = [surprise.title, "Bonus XP", "Secret Badge"];
  return labels
    .map((label, index) => `<span class="jack-surprise-chip ${index === 0 ? "active" : ""}">${escapeHtml(label)}</span>`)
    .join("");
}

function getTileLevel(tile, points) {
  return tile.thresholds.reduce((level, threshold) => (points >= threshold ? level + 1 : level), 0);
}

function getAnchorPrompt(anchor, dateKey) {
  const base = dateKey.split("-").join("").split("").reduce((sum, char) => sum + Number(char), 0);
  return anchor.prompts[base % anchor.prompts.length];
}

function getEntryVisual(entry) {
  if (entry.photo) {
    return entry.photo;
  }
  if (entry.cover?.type === "url") {
    return entry.cover.url;
  }
  return "";
}

function createEmptyWordState() {
  return {
    dateKey: "",
    refreshCount: 0,
    word: "",
    definition: "",
    rarity: "",
    claimed: false,
    note: "",
    completedDate: "",
    pointsAwarded: 0
  };
}

function ensureWordOfDay(kidId) {
  const kidState = state.kids[kidId];
  const today = getTodayKey();

  if (kidState.wordOfDay?.dateKey === today && kidState.wordOfDay?.word) {
    return;
  }

  kidState.wordOfDay = {
    ...createEmptyWordState(),
    ...pickWordOfTheDay(kidId, 0),
    dateKey: today,
    refreshCount: 0
  };
  persist();
}

function pickWordOfTheDay(kidId, refreshCount) {
  const words = APP_DATA.kids[kidId].wordBank || [];
  if (!words.length) {
    return createEmptyWordState();
  }

  const dayValue = Number(getTodayKey().replaceAll("-", ""));
  const index = Math.abs(dayValue + refreshCount * 3 + (kidId === "olivia" ? 7 : 13)) % words.length;
  const word = words[index];
  const rarityRoll = Math.abs(dayValue + refreshCount + index) % 9;

  return {
    word: word.word,
    definition: word.definition,
    rarity: getWordRarityLabel(kidId, rarityRoll)
  };
}

function getWordRarityLabel(kidId, rarityRoll) {
  if (rarityRoll === 0) {
    return "Rare Word";
  }
  if (rarityRoll === 4) {
    return kidId === "jack" ? "Bonus XP Word" : "Mystery Word";
  }
  if (rarityRoll === 7) {
    return kidId === "jack" ? "Mystery Word" : "";
  }
  return "";
}

function buildDailyCompletionState(kidId) {
  return Object.fromEntries(APP_DATA.kids[kidId].anchors.map((anchor) => [anchor.id, false]));
}

function mapLegacyAnchorId(anchorId) {
  const legacyMap = {
    create: "creative",
    dressed: "hygiene",
    clarinet: "instrument",
    guitar: "instrument"
  };
  return legacyMap[anchorId] || anchorId;
}

function inferStoryKind(kidId, prompt, note) {
  const text = `${prompt} ${note}`.toLowerCase();
  if (kidId === "jack" && /(build|lego|fort|map|quest)/.test(text)) {
    return "build";
  }
  if (kidId === "olivia" && /(creative|made|podcast|photo|sketch|playlist|artifact)/.test(text)) {
    return "creative";
  }
  return "memory";
}

function getKidDisplayName(kidId) {
  return kidId === "olivia" ? "Livy" : "Jack";
}

function getDailyRotationIndex(length, seed) {
  if (!length) {
    return 0;
  }
  const dayValue = Number(getTodayKey().replaceAll("-", ""));
  return Math.abs(dayValue + seed) % length;
}

function getPlaceholderLetters(title) {
  return title
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("") || "BK";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value) {
  return escapeHtml(String(value ?? ""));
}

function getTodayKey() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const localNow = new Date(now.getTime() - offset * 60000);
  return localNow.toISOString().slice(0, 10);
}

function prettyDate() {
  return new Date().toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });
}

function daysBetween(dateA, dateB) {
  const first = new Date(dateA);
  const second = new Date(dateB);
  return Math.round((second.getTime() - first.getTime()) / 86400000);
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function createUiState() {
  return {
    momOpen: false,
    activeSection: "today",
    notice: null,
    uploadPreviews: {
      story: "",
      reading: ""
    },
    moodModal: {
      open: false,
      kidId: "",
      moodId: "",
      step: "prompt"
    }
  };
}

function setNotice(kidId, area, text) {
  uiState.notice = { kidId, area, text };
}

function setAwardNotice(award) {
  uiState.notice = {
    kidId: "olivia",
    area: "award",
    text: "Award Earned",
    awardId: award.id
  };
}
