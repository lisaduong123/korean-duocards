/* ==========================================================================
   한국어 마스터 — app.js
   Toàn bộ logic: chuyển tab, flashcard + Spaced Repetition, Cloze test,
   Tra cứu từ vựng, AI chấm điểm qua Gemini API, đồng bộ Google Apps Script.
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. DỮ LIỆU TỪ VỰNG GỐC
   -------------------------------------------------------------------------- */
const VOCAB_DATA = [
  { id: 1,  kr: "안녕하세요", romaja: "annyeonghaseyo", vi: "Xin chào",
    example: "안녕하세요, 만나서 반갑습니다.", exampleVi: "Xin chào, rất vui được gặp bạn.", blankWord: "안녕하세요" },
  { id: 2,  kr: "감사합니다", romaja: "gamsahamnida", vi: "Cảm ơn",
    example: "도와주셔서 감사합니다.", exampleVi: "Cảm ơn vì đã giúp đỡ tôi.", blankWord: "감사합니다" },
  { id: 3,  kr: "사랑해요", romaja: "saranghaeyo", vi: "Yêu bạn / Anh yêu em",
    example: "나는 당신을 사랑해요.", exampleVi: "Tôi yêu bạn.", blankWord: "사랑해요" },
  { id: 4,  kr: "학교", romaja: "hakgyo", vi: "Trường học",
    example: "저는 매일 학교에 가요.", exampleVi: "Tôi đến trường mỗi ngày.", blankWord: "학교" },
  { id: 5,  kr: "친구", romaja: "chingu", vi: "Bạn bè",
    example: "그는 저의 가장 친한 친구예요.", exampleVi: "Anh ấy là bạn thân nhất của tôi.", blankWord: "친구" },
  { id: 6,  kr: "물", romaja: "mul", vi: "Nước",
    example: "저는 물을 마시고 싶어요.", exampleVi: "Tôi muốn uống nước.", blankWord: "물" },
  { id: 7,  kr: "음식", romaja: "eumsik", vi: "Đồ ăn / Món ăn",
    example: "이 음식은 정말 맛있어요.", exampleVi: "Món ăn này thực sự rất ngon.", blankWord: "음식" },
  { id: 8,  kr: "가족", romaja: "gajok", vi: "Gia đình",
    example: "저는 가족과 함께 살아요.", exampleVi: "Tôi sống cùng gia đình.", blankWord: "가족" },
  { id: 9,  kr: "시간", romaja: "sigan", vi: "Thời gian",
    example: "시간이 얼마나 걸려요?", exampleVi: "Mất bao lâu thời gian?", blankWord: "시간" },
  { id: 10, kr: "오늘", romaja: "oneul", vi: "Hôm nay",
    example: "오늘 날씨가 좋아요.", exampleVi: "Hôm nay thời tiết đẹp.", blankWord: "오늘" },
  { id: 11, kr: "내일", romaja: "naeil", vi: "Ngày mai",
    example: "내일 다시 만나요.", exampleVi: "Ngày mai gặp lại nhé.", blankWord: "내일" },
  { id: 12, kr: "행복하다", romaja: "haengbokhada", vi: "Hạnh phúc",
    example: "저는 지금 정말 행복해요.", exampleVi: "Bây giờ tôi thực sự hạnh phúc.", blankWord: "행복해요" },
  { id: 13, kr: "공부하다", romaja: "gongbuhada", vi: "Học tập",
    example: "저는 한국어를 공부해요.", exampleVi: "Tôi học tiếng Hàn.", blankWord: "공부해요" },
  { id: 14, kr: "일하다", romaja: "ilhada", vi: "Làm việc",
    example: "아버지는 회사에서 일해요.", exampleVi: "Bố tôi làm việc ở công ty.", blankWord: "일해요" },
  { id: 15, kr: "먹다", romaja: "meokda", vi: "Ăn",
    example: "저는 아침을 먹어요.", exampleVi: "Tôi ăn sáng.", blankWord: "먹어요" },
  { id: 16, kr: "가다", romaja: "gada", vi: "Đi",
    example: "저는 집에 가요.", exampleVi: "Tôi đi về nhà.", blankWord: "가요" },
  { id: 17, kr: "예쁘다", romaja: "yeppeuda", vi: "Đẹp / Xinh",
    example: "그녀는 정말 예뻐요.", exampleVi: "Cô ấy thực sự rất xinh.", blankWord: "예뻐요" },
  { id: 18, kr: "맛있다", romaja: "masitda", vi: "Ngon",
    example: "이 커피는 맛있어요.", exampleVi: "Cà phê này ngon.", blankWord: "맛있어요" },
  { id: 19, kr: "날씨", romaja: "nalssi", vi: "Thời tiết",
    example: "오늘 날씨가 어때요?", exampleVi: "Thời tiết hôm nay thế nào?", blankWord: "날씨" },
  { id: 20, kr: "여행", romaja: "yeohaeng", vi: "Du lịch",
    example: "저는 여행을 좋아해요.", exampleVi: "Tôi thích du lịch.", blankWord: "여행" }
];

/* --------------------------------------------------------------------------
   1b. THƯ VIỆN (LIBRARY) & DECK CÁ NHÂN
   Basic Deck = VOCAB_DATA ở trên (chỉ xem/học, không sửa được).
   Personal Decks = do người dùng tự tạo, lưu trên Google Sheet qua GAS
   (sheet "Decks Cá Nhân"), gắn theo email đã đăng nhập Google — cần đăng
   nhập mới tạo/quản lý được, tránh làm app.js phình to theo thời gian.
   -------------------------------------------------------------------------- */
const BASIC_DECK_ID = "basic";
const ACTIVE_DECK_KEY = "koreanApp_activeDeckId_v1";

let personalDecks = [];
let decksLoaded = false;

function loadActiveDeckId() {
  return localStorage.getItem(ACTIVE_DECK_KEY) || BASIC_DECK_ID;
}

function saveActiveDeckId(deckId) {
  localStorage.setItem(ACTIVE_DECK_KEY, deckId);
}

let activeDeckId = loadActiveDeckId();

function getAllDecks() {
  return [
    { id: BASIC_DECK_ID, name: "Basic Deck", isBasic: true, cards: VOCAB_DATA },
    ...personalDecks
  ];
}

function getDeckById(deckId) {
  return getAllDecks().find(d => d.id === deckId) || null;
}

function getActiveDeck() {
  return getDeckById(activeDeckId) || getDeckById(BASIC_DECK_ID);
}

function getActiveDeckCards() {
  return getActiveDeck().cards;
}

/**
 * Chuẩn hoá câu ví dụ của 1 thẻ về dạng mảng [{example, exampleVi, blankWord}], bất kể thẻ là:
 *  - Basic Deck (VOCAB_DATA): 1 câu ví dụ duy nhất ở dạng field đơn `example`/`exampleVi`/`blankWord`.
 *  - Deck cá nhân: tối đa 5 câu ví dụ ở dạng mảng `examples`, mỗi câu tự mang `blankWord` riêng
 *    (vì tiếng Hàn chia động từ/tính từ theo ngữ cảnh — dạng gốc như "회자되다" hầu như không xuất
 *    hiện y nguyên trong câu thật, mỗi câu có thể chia thành 1 dạng khác nhau).
 */
function getCardExamples(card) {
  if (Array.isArray(card.examples)) return card.examples;
  if (card.example) return [{ example: card.example, exampleVi: card.exampleVi, blankWord: card.blankWord }];
  return [];
}

/** Gọi Google Apps Script và đọc JSON trả về (khác sendProgressToGAS: cần đọc kết quả nên không dùng no-cors). */
async function callGAS(payload) {
  const response = await fetchWithTimeout(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  }, 45000, "Google Apps Script");
  return response.json();
}

async function fetchWithTimeout(url, options, timeoutMs, serviceName) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) {
      throw new Error(`${serviceName} không phản hồi trong ${Math.ceil(timeoutMs / 1000)} giây.`);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchPersonalDecks() {
  const user = firebaseAuth.currentUser;
  if (!user) {
    personalDecks = [];
    decksLoaded = true;
    return;
  }
  try {
    const idToken = await user.getIdToken();
    const result = await callGAS({ mode: "listDecks", idToken });
    personalDecks = result.success ? result.decks : [];
    if (!result.success) console.warn("Không tải được deck cá nhân:", result.error);
  } catch (err) {
    console.warn("Lỗi khi tải deck cá nhân:", err);
    personalDecks = [];
  } finally {
    decksLoaded = true;
  }
}

async function loadLearningSources() {
  const list = document.getElementById("sourceHistoryList");
  if (!firebaseAuth.currentUser) {
    learningSources = [];
    excludedSourceWords = [];
    selectedLearningSourceId = "";
    list.innerHTML = "<p class=\"hint-text\">Đăng nhập Google để lưu và xem bài học.</p>";
    document.getElementById("btnAnalyzeSource").disabled = true;
    document.getElementById("btnNewSource").disabled = true;
    document.getElementById("sourceLoginHint").textContent = "Đăng nhập Google trong tab Tôi để dùng bài học cá nhân.";
    renderSelectedLearningSource(null);
    return;
  }

  document.getElementById("btnAnalyzeSource").disabled = false;
  document.getElementById("btnNewSource").disabled = false;
  document.getElementById("sourceLoginHint").textContent = "Bài học và tiến độ từ vựng được lưu riêng theo tài khoản Google của bạn.";
  list.innerHTML = "<p class=\"hint-text\">Đang tải bài học...</p>";
  try {
    const idToken = await firebaseAuth.currentUser.getIdToken();
    const result = await callGAS({ mode: "listLearningSources", idToken });
    if (!result.success) throw new Error(result.error || "Không tải được bài học.");
    learningSources = result.sources || [];
    excludedSourceWords = result.excludedWords || [];
    renderLearningSources();
  } catch (err) {
    list.textContent = "Không tải được bài học: " + err.message;
  }
}

async function createPersonalDeck(name) {
  const user = firebaseAuth.currentUser;
  if (!user) return null;
  const idToken = await user.getIdToken();
  const result = await callGAS({ mode: "createDeck", idToken, deckName: name });
  if (!result.success) {
    showToast("⚠️ Không tạo được deck: " + (result.error || "Lỗi không rõ"));
    return null;
  }
  const deck = { id: result.deckId, name: result.name, cards: [] };
  personalDecks.push(deck);
  return deck;
}

async function deletePersonalDeck(deckId) {
  const user = firebaseAuth.currentUser;
  if (!user) return;
  const idToken = await user.getIdToken();
  const result = await callGAS({ mode: "deleteDeck", idToken, deckId });
  if (!result.success) {
    showToast("⚠️ Không xoá được deck: " + (result.error || "Lỗi không rõ"));
    return;
  }
  const deck = personalDecks.find(d => d.id === deckId);
  if (deck) {
    deck.cards.forEach(c => delete srsProgress[c.id]);
    saveSrsProgress(srsProgress);
  }
  personalDecks = personalDecks.filter(d => d.id !== deckId);
  if (activeDeckId === deckId) {
    activeDeckId = BASIC_DECK_ID;
    saveActiveDeckId(activeDeckId);
  }
}

async function addCardToDeck(deckId, cardData, sourceLink = {}) {
  const user = firebaseAuth.currentUser;
  if (!user) return null;
  const deck = personalDecks.find(d => d.id === deckId);
  if (!deck) return null;

  const idToken = await user.getIdToken();
  const examples = cardData.examples || [];
  const result = await callGAS({
    mode: "addCard", idToken, deckId, deckName: deck.name,
    kr: cardData.kr, romaja: cardData.romaja || "", vi: cardData.vi,
    examples, sourceId: sourceLink.sourceId || "", extractionId: sourceLink.extractionId || ""
  });
  if (!result.success) {
    showToast("⚠️ Không thêm được thẻ: " + (result.error || "Lỗi không rõ"));
    return null;
  }

  const card = {
    id: result.cardId, kr: cardData.kr, romaja: cardData.romaja || "", vi: cardData.vi,
    examples, sourceId: sourceLink.sourceId || "", extractionId: sourceLink.extractionId || ""
  };
  if (!result.alreadyExists) deck.cards.push(card);
  else card.alreadyExists = true;
  return card;
}

async function updateCardInDeck(deckId, cardId, cardData) {
  const user = firebaseAuth.currentUser;
  if (!user) return;
  const deck = personalDecks.find(d => d.id === deckId);
  const card = deck && deck.cards.find(c => c.id === cardId);
  if (!card) return;

  const idToken = await user.getIdToken();
  const examples = cardData.examples || [];
  const result = await callGAS({
    mode: "updateCard", idToken, deckId, cardId,
    kr: cardData.kr, romaja: cardData.romaja || "", vi: cardData.vi,
    examples
  });
  if (!result.success) {
    showToast("⚠️ Không cập nhật được thẻ: " + (result.error || "Lỗi không rõ"));
    return;
  }

  card.kr = cardData.kr;
  card.romaja = cardData.romaja || "";
  card.vi = cardData.vi;
  card.examples = examples;
}

async function deleteCardFromDeck(deckId, cardId) {
  const user = firebaseAuth.currentUser;
  if (!user) return;
  const idToken = await user.getIdToken();
  const result = await callGAS({ mode: "deleteCard", idToken, deckId, cardId });
  if (!result.success) {
    showToast("⚠️ Không xoá được thẻ: " + (result.error || "Lỗi không rõ"));
    return;
  }
  const deck = personalDecks.find(d => d.id === deckId);
  if (deck) deck.cards = deck.cards.filter(c => c.id !== cardId);
  delete srsProgress[cardId];
  saveSrsProgress(srsProgress);
}

/* --------------------------------------------------------------------------
   2. THUẬT TOÁN SPACED REPETITION (SRS) CƠ BẢN
   Mỗi từ có 1 "level" (0 -> 6). Level càng cao, khoảng cách ôn tập càng dài.
   -------------------------------------------------------------------------- */
const SRS_INTERVALS_DAYS = [0, 0.0007, 1, 3, 7, 15, 30]; // level 1 ~ 1 phút để test nhanh
const SRS_STORAGE_KEY = "koreanApp_srsProgress_v1";

function loadSrsProgress() {
  try {
    const raw = localStorage.getItem(SRS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error("Lỗi đọc dữ liệu SRS:", e);
    return {};
  }
}

function saveSrsProgress(progress) {
  try {
    localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    console.error("Lỗi lưu dữ liệu SRS:", e);
  }
}

let srsProgress = loadSrsProgress();

function getCardState(id) {
  if (!srsProgress[id]) {
    srsProgress[id] = { level: 0, due: Date.now(), reviews: 0 };
  }
  return srsProgress[id];
}

function isDue(id) {
  const state = getCardState(id);
  if (state.hidden) return false; // từ đã ẩn khỏi flashcard không bao giờ tới hạn ôn
  return state.due <= Date.now();
}

function isCardHidden(id) {
  return !!getCardState(id).hidden;
}

/** Ẩn/hiện lại một thẻ trong flashcard (lưu trên trình duyệt như tiến độ ôn tập). */
function setCardHidden(id, hidden) {
  const state = getCardState(id);
  if (hidden) {
    state.hidden = true;
  } else {
    delete state.hidden;
    state.due = Date.now();
  }
  saveSrsProgress(srsProgress);
}

function isBasicDeckCard(id) {
  return VOCAB_DATA.some(v => v.id === id);
}

function markRemembered(id) {
  const state = getCardState(id);
  state.level = Math.min(state.level + 1, SRS_INTERVALS_DAYS.length - 1);
  state.reviews += 1;
  const intervalDays = SRS_INTERVALS_DAYS[state.level];
  state.due = Date.now() + intervalDays * 24 * 60 * 60 * 1000;
  saveSrsProgress(srsProgress);
  // Chỉ đồng bộ lên sheet chung với thẻ thuộc Basic Deck (ID ổn định, giống nhau ở mọi người) —
  // thẻ deck cá nhân không đồng bộ vì ID/nội dung là riêng theo từng người, dễ gây nhầm lẫn.
  if (isBasicDeckCard(id)) sendProgressToGAS(id, "remember", state.level);
}

function markForgotten(id) {
  const state = getCardState(id);
  state.level = 0;
  state.reviews += 1;
  state.due = Date.now() + 5 * 1000; // ôn lại gần như ngay lập tức (5 giây)
  saveSrsProgress(srsProgress);
  if (isBasicDeckCard(id)) sendProgressToGAS(id, "forget", state.level);
}

function getVocabStatusLabel(id) {
  const state = getCardState(id);
  if (state.hidden) return { text: "Đã ẩn", cls: "status-mastered" };
  if (state.reviews === 0) return { text: "Mới", cls: "status-new" };
  if (state.level >= 4) return { text: "Đã thuộc", cls: "status-mastered" };
  return { text: "Đang học", cls: "status-learning" };
}

/* --------------------------------------------------------------------------
   3. STATE CHUNG
   -------------------------------------------------------------------------- */
let currentTab = "flashcard";
let flashQueue = [];
let flashIndex = 0;
let isFlipped = false;

let clozeQueue = [];
let clozeIndex = 0;
let clozeAnswered = false;
let learningSources = [];
let excludedSourceWords = [];
let selectedLearningSourceId = "";
let currentPracticeSource = null;
let practiceLines = [];
let practiceGenerating = false;

/* --------------------------------------------------------------------------
   4. TIỆN ÍCH CHUNG
   -------------------------------------------------------------------------- */
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]);
}

function updateStatsPill() {
  const cards = getActiveDeckCards();
  const dueCount = cards.filter(v => isDue(v.id)).length;
  const masteredCount = cards.filter(v => getCardState(v.id).level >= 4 || isCardHidden(v.id)).length;
  document.getElementById("statDue").textContent = dueCount;
  document.getElementById("statLearned").textContent = masteredCount;
}

function updateActiveDeckLabels() {
  const deckName = getActiveDeck().name;
  const text = `📚 Đang học: ${deckName}`;
  const clozeLabel = document.getElementById("clozeActiveDeckLabel");
  const lookupLabel = document.getElementById("lookupActiveDeckLabel");
  if (clozeLabel) clozeLabel.textContent = text;
  if (lookupLabel) lookupLabel.textContent = text;
  renderDeckSelector();
}

/* --------------------------------------------------------------------------
   5. CHUYỂN TAB
   -------------------------------------------------------------------------- */
function initTabs() {
  const tabButtons = document.querySelectorAll(".tab-btn");

  tabButtons.forEach((btn, index) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab, index);
    });
  });

  moveIndicatorTo(0);
  window.addEventListener("resize", () => {
    const activeIndex = [...tabButtons].findIndex(btn => btn.dataset.tab === currentTab);
    if (activeIndex >= 0) moveIndicatorTo(activeIndex);
  });
}

function moveIndicatorTo(index) {
  const nav = document.querySelector(".tab-nav");
  const indicator = document.getElementById("tabIndicator");
  const button = nav.querySelectorAll(".tab-btn")[index];
  if (!button) return;

  const navRect = nav.getBoundingClientRect();
  const buttonRect = button.getBoundingClientRect();
  const baseLeft = Number.parseFloat(getComputedStyle(indicator).left) || 0;
  indicator.style.width = `${buttonRect.width}px`;
  indicator.style.transform = `translateX(${buttonRect.left - navRect.left - baseLeft}px)`;
}

function switchTab(tabName, index) {
  currentTab = tabName;

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });

  document.querySelectorAll(".tab-panel").forEach(panel => {
    panel.classList.toggle("active", panel.id === `panel-${tabName}`);
  });

  moveIndicatorTo(index);

  if (tabName === "flashcard") {
    refreshFlashQueue();
  } else if (tabName === "cloze") {
    refreshClozeQueue();
  } else if (tabName === "lookup") {
    updateActiveDeckLabels();
    renderVocabList();
  } else if (tabName === "library") {
    showDeckListView();
  } else if (tabName === "sources") {
    loadLearningSources();
  }
}

/* --------------------------------------------------------------------------
   6. TAB 1 — FLASHCARD + SRS
   -------------------------------------------------------------------------- */
/* ---- Chiều học flashcard (dùng chung cho tab Flashcard và flashcard trong bài học) ---- */
const FLASH_DIRECTION_STORAGE_KEY = "koreanApp_flashDirection";
const FLASH_DIRECTIONS = ["ko-vi", "vi-ko", "random"];
let flashDirs = []; // chiều đã chốt cho từng thẻ trong hàng đợi tab Flashcard (cần cho chế độ ngẫu nhiên)

function loadFlashDirection() {
  try {
    const saved = localStorage.getItem(FLASH_DIRECTION_STORAGE_KEY);
    return FLASH_DIRECTIONS.includes(saved) ? saved : "ko-vi";
  } catch (err) {
    return "ko-vi";
  }
}

let flashDirection = loadFlashDirection();

function setFlashDirection(value) {
  if (!FLASH_DIRECTIONS.includes(value)) return;
  flashDirection = value;
  try {
    localStorage.setItem(FLASH_DIRECTION_STORAGE_KEY, value);
  } catch (err) {
    // Không lưu được thì vẫn dùng trong phiên này.
  }
  document.getElementById("flashDirection").value = value;
  document.getElementById("lessonFlashDirection").value = value;
  flashDirs = [];
  lessonFlash.dirs = [];
  renderFlashcard();
  const deck = personalDecks.find(item => item.id === lessonFlash.deckId);
  if (deck) showLessonFlashcard(deck);
}

/** Chiều của thẻ thứ index; chế độ ngẫu nhiên bốc một lần rồi giữ nguyên cho thẻ đó (lật hay vẽ lại không đổi). */
function resolveCardDirection(dirs, index) {
  if (flashDirection !== "random") return flashDirection;
  if (!dirs[index]) dirs[index] = Math.random() < 0.5 ? "ko-vi" : "vi-ko";
  return dirs[index];
}

/** Điền 2 mặt thẻ theo chiều học. ids: { front, hint, romaja, back } là id phần tử. */
function fillCardFaces(ids, card, direction) {
  const reversed = direction === "vi-ko";
  const front = document.getElementById(ids.front);
  front.textContent = reversed ? card.vi : card.kr;
  front.lang = reversed ? "vi" : "ko";
  front.classList.toggle("card-front-vi", reversed);
  document.getElementById(ids.hint).textContent = reversed
    ? "Nhớ từ tiếng Hàn rồi nhấn để lật"
    : "Nhớ nghĩa tiếng Việt rồi nhấn để lật";
  document.getElementById(ids.romaja).textContent = card.romaja || "";
  const back = document.getElementById(ids.back);
  back.textContent = reversed ? card.kr : card.vi;
  back.lang = reversed ? "ko" : "vi";
}

/** Câu ví dụ ở mặt sau thẻ: tiếng Hàn và bản dịch tiếng Việt. */
function fillCardExample(el, example) {
  el.replaceChildren();
  el.style.display = example ? "block" : "none";
  if (!example) return;
  const ko = document.createElement("span");
  ko.className = "card-example-ko";
  ko.lang = "ko";
  ko.textContent = example.example;
  el.appendChild(ko);
  if (example.exampleVi) {
    const vi = document.createElement("span");
    vi.className = "card-example-vi";
    vi.lang = "vi";
    vi.textContent = example.exampleVi;
    el.appendChild(vi);
  }
}

function refreshFlashQueue() {
  updateActiveDeckLabels();
  flashQueue = getActiveDeckCards().filter(v => isDue(v.id));
  flashIndex = 0;
  flashDirs = [];
  isFlipped = false;
  renderFlashcard();
  updateStatsPill();
}

function renderFlashcard() {
  const zone = document.getElementById("flashcardZone");
  const actions = document.getElementById("flashActions");
  const emptyState = document.getElementById("flashEmptyState");
  const flashcardEl = document.getElementById("flashcard");
  const totalCards = getActiveDeckCards().length;

  if (flashQueue.length === 0 || flashIndex >= flashQueue.length) {
    zone.style.display = "none";
    actions.style.display = "none";
    emptyState.style.display = "block";
    document.getElementById("flashProgressFill").style.width = "100%";
    document.getElementById("flashProgressLabel").textContent = `${totalCards} / ${totalCards}`;

    const emptyTitle = document.getElementById("flashEmptyTitle");
    const emptyText = document.getElementById("flashEmptyText");
    const reviewBtn = document.getElementById("btnReviewAllAgain");
    if (totalCards === 0) {
      emptyTitle.textContent = "Deck này chưa có thẻ nào";
      emptyText.textContent = "Vào tab Thư viện để thêm flashcard cho deck này nhé.";
      reviewBtn.style.display = "none";
    } else {
      emptyTitle.textContent = "Tuyệt vời! Bạn đã ôn hết thẻ hôm nay";
      emptyText.textContent = "Quay lại sau để tiếp tục ôn tập theo lịch lặp lại ngắt quãng.";
      reviewBtn.style.display = "inline-flex";
    }
    return;
  }

  zone.style.display = "flex";
  actions.style.display = "flex";
  emptyState.style.display = "none";

  const card = flashQueue[flashIndex];
  const state = getCardState(card.id);

  isFlipped = false;
  flashcardEl.classList.remove("flipped");

  fillCardFaces({ front: "cardKr", hint: "cardHint", romaja: "cardRomaja", back: "cardVi" }, card,
    resolveCardDirection(flashDirs, flashIndex));
  const firstExample = getCardExamples(card)[0];
  fillCardExample(document.getElementById("cardExample"), firstExample);

  const levelBadge = document.getElementById("cardLevelBadge");
  if (state.reviews === 0) levelBadge.textContent = "Mới";
  else levelBadge.textContent = `Cấp độ ${state.level}`;

  const total = totalCards;
  const done = total - flashQueue.length + flashIndex;
  document.getElementById("flashProgressFill").style.width = `${(done / total) * 100}%`;
  document.getElementById("flashProgressLabel").textContent = `${done} / ${total}`;
}

function flipFlashcard() {
  isFlipped = !isFlipped;
  document.getElementById("flashcard").classList.toggle("flipped", isFlipped);
}

function nextFlashcard() {
  flashIndex += 1;
  renderFlashcard();
  updateStatsPill();
}

function initFlashcardTab() {
  document.getElementById("flashcard").addEventListener("click", flipFlashcard);
  document.getElementById("flashDirection").value = flashDirection;
  document.getElementById("lessonFlashDirection").value = flashDirection;
  document.getElementById("flashDirection").addEventListener("change", e => setFlashDirection(e.target.value));
  document.getElementById("lessonFlashDirection").addEventListener("change", e => setFlashDirection(e.target.value));

  document.getElementById("flashDeckSelector").addEventListener("change", (e) => {
    changeActiveDeck(e.target.value);
  });

  document.getElementById("btnRemember").addEventListener("click", () => {
    if (flashQueue.length === 0) return;
    const card = flashQueue[flashIndex];
    markRemembered(card.id);
    showToast(`✓ Đã ghi nhớ "${card.kr}"`);
    nextFlashcard();
  });

  document.getElementById("btnForget").addEventListener("click", () => {
    if (flashQueue.length === 0) return;
    const card = flashQueue[flashIndex];
    markForgotten(card.id);
    showToast(`Sẽ ôn lại "${card.kr}" sớm hơn`);
    nextFlashcard();
  });

  document.getElementById("btnReviewAllAgain").addEventListener("click", () => {
    getActiveDeckCards().forEach(v => {
      const state = getCardState(v.id);
      state.due = Date.now();
    });
    saveSrsProgress(srsProgress);
    refreshFlashQueue();
  });
}

/* --------------------------------------------------------------------------
   7. TAB 2 — CLOZE TEST (ĐIỀN TỪ)
   -------------------------------------------------------------------------- */
function refreshClozeQueue() {
  updateActiveDeckLabels();
  // Mỗi câu ví dụ của mỗi thẻ trở thành 1 câu hỏi riêng — thẻ có nhiều câu ví dụ
  // (deck cá nhân, tối đa 5) sẽ xuất hiện nhiều lần với câu khác nhau. blankWord lấy
  // theo TỪNG câu (không dùng chung từ gốc của thẻ) vì tiếng Hàn chia động từ/tính từ
  // theo ngữ cảnh — mỗi câu có thể chứa 1 dạng chia khác nhau của cùng 1 từ.
  const items = getActiveDeckCards().flatMap(card =>
    getCardExamples(card)
      .filter(ex => ex.example && ex.example.trim() && ex.blankWord && ex.example.includes(ex.blankWord))
      .map(ex => ({ cardId: card.id, kr: card.kr, example: ex.example, exampleVi: ex.exampleVi, blankWord: ex.blankWord }))
  );
  clozeQueue = shuffleArray(items);
  clozeIndex = 0;
  clozeAnswered = false;
  renderClozeQuestion();
}

function buildClozeOptions(correctWord) {
  const allBlankWords = getActiveDeckCards().flatMap(card =>
    [...getCardExamples(card).map(ex => ex.blankWord).filter(Boolean), card.kr].filter(Boolean)
  );
  const candidates = [...new Set(allBlankWords)].filter(word => word !== correctWord);
  const endings = ["습니다", "ㅂ니다", "어요", "아요", "해요", "했어요", "입니다", "예요", "다", "요"];
  const endingOf = word => endings.find(ending => word.endsWith(ending)) || "";
  const initialSyllable = word => word.charAt(0);
  const similarity = word => {
    const lengthDifference = Math.abs(word.length - correctWord.length);
    let score = Math.max(0, 4 - lengthDifference * 2);
    if (initialSyllable(word) === initialSyllable(correctWord)) score += 4;
    if (endingOf(word) && endingOf(word) === endingOf(correctWord)) score += 3;
    if (word.includes(correctWord.slice(0, 2)) || correctWord.includes(word.slice(0, 2))) score += 2;
    return score;
  };
  const distractors = shuffleArray(candidates)
    .sort((left, right) => similarity(right) - similarity(left))
    .slice(0, 3);
  return shuffleArray([correctWord, ...distractors]);
}

function renderClozeQuestion() {
  const total = clozeQueue.length;

  document.getElementById("btnClozeNext").style.display = "none";
  document.getElementById("clozeFeedback").textContent = "";
  document.getElementById("clozeFeedback").className = "cloze-feedback";

  if (clozeIndex >= total) {
    document.getElementById("clozeSentence").innerHTML = total === 0
      ? "Deck này chưa có câu ví dụ nào để làm bài điền từ."
      : "🎉 Bạn đã hoàn thành toàn bộ bài tập điền từ!";
    document.getElementById("clozeTranslation").textContent = total === 0
      ? "Vào tab Thư viện để thêm thẻ có kèm câu ví dụ."
      : "";
    document.getElementById("clozeOptions").innerHTML = "";
    document.getElementById("clozeProgressFill").style.width = "100%";
    document.getElementById("clozeProgressLabel").textContent = `${total} / ${total}`;

    if (total > 0) {
      const restartBtn = document.createElement("button");
      restartBtn.className = "btn btn-primary btn-block";
      restartBtn.textContent = "Làm lại từ đầu";
      restartBtn.addEventListener("click", refreshClozeQueue);
      document.getElementById("clozeOptions").appendChild(restartBtn);
    }
    return;
  }

  clozeAnswered = false;
  const item = clozeQueue[clozeIndex];
  const sentenceEl = document.getElementById("clozeSentence");
  const blankIndex = item.example.indexOf(item.blankWord);
  sentenceEl.replaceChildren(
    document.createTextNode(item.example.slice(0, blankIndex)),
    Object.assign(document.createElement("span"), {
      className: "cloze-blank",
      id: "clozeBlankSpan",
      textContent: "_____"
    }),
    document.createTextNode(item.example.slice(blankIndex + item.blankWord.length))
  );
  document.getElementById("clozeTranslation").textContent = item.exampleVi;

  const options = buildClozeOptions(item.blankWord);
  const optionsWrap = document.getElementById("clozeOptions");
  optionsWrap.innerHTML = "";

  options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "cloze-option-btn";
    btn.textContent = opt;
    btn.addEventListener("click", () => handleClozeAnswer(opt, item.blankWord, btn));
    optionsWrap.appendChild(btn);
  });

  document.getElementById("clozeProgressFill").style.width = `${(clozeIndex / total) * 100}%`;
  document.getElementById("clozeProgressLabel").textContent = `${clozeIndex} / ${total}`;
}

function handleClozeAnswer(selected, correct, btnEl) {
  if (clozeAnswered) return;
  clozeAnswered = true;

  const allButtons = document.querySelectorAll(".cloze-option-btn");
  allButtons.forEach(b => (b.disabled = true));

  const blankSpan = document.getElementById("clozeBlankSpan");
  const feedbackEl = document.getElementById("clozeFeedback");

  if (selected === correct) {
    btnEl.classList.add("correct");
    if (blankSpan) {
      blankSpan.textContent = correct;
      blankSpan.classList.add("filled-correct");
    }
    feedbackEl.textContent = "✓ Chính xác! Làm tốt lắm.";
    feedbackEl.classList.add("ok");
  } else {
    btnEl.classList.add("wrong");
    allButtons.forEach(b => {
      if (b.textContent === correct) b.classList.add("correct");
    });
    if (blankSpan) {
      blankSpan.textContent = correct;
      blankSpan.classList.add("filled-wrong");
    }
    feedbackEl.textContent = `✕ Chưa đúng. Đáp án đúng là "${correct}".`;
    feedbackEl.classList.add("bad");
  }

  document.getElementById("btnClozeNext").style.display = "inline-flex";
}

function initClozeTab() {
  document.getElementById("btnClozeNext").addEventListener("click", () => {
    clozeIndex += 1;
    renderClozeQuestion();
  });
}

/* --------------------------------------------------------------------------
   8. TAB 3 — TRA CỨU & AI CHẤM ĐIỂM
   -------------------------------------------------------------------------- */
function renderVocabList(filterText = "") {
  const listEl = document.getElementById("vocabList");
  listEl.innerHTML = "";

  const query = filterText.trim().toLowerCase();
  const filtered = getActiveDeckCards().filter(v =>
    v.kr.toLowerCase().includes(query) ||
    v.vi.toLowerCase().includes(query) ||
    (v.romaja || "").toLowerCase().includes(query)
  );

  if (filtered.length === 0) {
    listEl.innerHTML = `<p style="color:var(--color-text-soft); font-size:14px;">Không tìm thấy từ vựng phù hợp.</p>`;
    return;
  }

  filtered.forEach(v => {
    const status = getVocabStatusLabel(v.id);
    const item = document.createElement("div");
    item.className = "vocab-item";
    item.innerHTML = `
      <div>
        <div class="vocab-item-kr">${escapeHtml(v.kr)}</div>
        <div class="vocab-item-romaja">${escapeHtml(v.romaja)}</div>
        <span class="vocab-item-status ${status.cls}">${status.text}</span>
      </div>
      <div class="vocab-item-vi">${escapeHtml(v.vi)}</div>
    `;
    listEl.appendChild(item);
  });
}

function initLookupTab() {
  document.getElementById("searchVocab").addEventListener("input", (e) => {
    renderVocabList(e.target.value);
  });

  // Câu ví dụ ngẫu nhiên
  pickRandomSampleSentence();
  document.getElementById("btnRandomSentence").addEventListener("click", pickRandomSampleSentence);

  // Nút chấm điểm AI
  document.getElementById("btnGrade").addEventListener("click", handleGradeTranslation);
}

/* --------------------------------------------------------------------------
   8b2. TAB 5 — TÔI (tài khoản Google, Gemini API Key, cài đặt/vá dữ liệu)
   -------------------------------------------------------------------------- */
const AI_PROVIDER_STORAGE_KEY = "koreanApp_aiProvider_v1";
const POE_API_KEY_STORAGE_KEY = "koreanApp_poeKey_v1";
const POE_MODEL_STORAGE_KEY = "koreanApp_poeModel_v1";
const DEFAULT_POE_MODEL = "ChatGPT-4o-Latest";

function getAISettings() {
  return {
    provider: localStorage.getItem(AI_PROVIDER_STORAGE_KEY) || "gemini",
    geminiKey: localStorage.getItem("koreanApp_geminiKey") || "",
    poeKey: localStorage.getItem(POE_API_KEY_STORAGE_KEY) || "",
    poeModel: localStorage.getItem(POE_MODEL_STORAGE_KEY) || DEFAULT_POE_MODEL
  };
}

function getAIKeyForCurrentProvider() {
  const settings = getAISettings();
  if (settings.provider === "poe") return settings.poeKey;
  if (settings.provider === "gemini-poe-fallback") {
    return settings.geminiKey && settings.poeKey ? settings.geminiKey : "";
  }
  return settings.geminiKey;
}

function getAIKeyErrorMessage() {
  const settings = getAISettings();
  if (settings.provider === "poe") return "Hãy lưu Poe API Key trong tab Tôi trước.";
  if (settings.provider === "gemini-poe-fallback") return "Chế độ dự phòng cần cả Gemini API Key và Poe API Key.";
  return "Hãy lưu Gemini API Key trong tab Tôi trước.";
}

function getAIProviderLabel() {
  const provider = getAISettings().provider;
  if (provider === "poe") return "Poe";
  if (provider === "gemini-poe-fallback") return "Gemini (Poe dự phòng)";
  return "Gemini";
}

function getAIRetryMessage(attempt, delayMs, provider) {
  if (provider === "poe-fallback") return "Gemini đang bận; chuyển sang Poe dự phòng...";
  if (provider.startsWith("gemini-model:")) return `Model Gemini đang bận; chuyển sang ${provider.slice("gemini-model:".length)}...`;
  if (provider === "gemini") return `Mọi model Gemini đang bận; thử lại vòng ${attempt}/4 sau ${Math.ceil(delayMs / 1000)} giây.`;
  return `Poe đang bận; tự thử lại lần ${attempt}/4 sau ${Math.ceil(delayMs / 1000)} giây.`;
}

function initMeTab() {
  const settings = getAISettings();
  const providerSelect = document.getElementById("aiProviderSelect");
  providerSelect.value = settings.provider;
  providerSelect.addEventListener("change", () => {
    localStorage.setItem(AI_PROVIDER_STORAGE_KEY, providerSelect.value);
    showToast("✓ Đã đổi chế độ AI");
  });

  const apiKeyInput = document.getElementById("apiKeyInput");
  apiKeyInput.value = settings.geminiKey;

  document.getElementById("btnSaveKey").addEventListener("click", () => {
    const key = apiKeyInput.value.trim();
    if (!key) {
      showToast("Vui lòng nhập API Key trước khi lưu");
      return;
    }
    localStorage.setItem("koreanApp_geminiKey", key);
    showToast("✓ Đã lưu API Key");
  });

  document.getElementById("poeApiKeyInput").value = settings.poeKey;
  document.getElementById("poeModelInput").value = settings.poeModel;
  document.getElementById("btnSavePoeKey").addEventListener("click", () => {
    const key = document.getElementById("poeApiKeyInput").value.trim();
    const model = document.getElementById("poeModelInput").value.trim();
    if (!key) {
      showToast("Hãy nhập Poe API Key trước khi lưu.");
      return;
    }
    if (!model) {
      showToast("Hãy nhập Poe model ID.");
      return;
    }
    localStorage.setItem(POE_API_KEY_STORAGE_KEY, key);
    localStorage.setItem(POE_MODEL_STORAGE_KEY, model);
    showToast("✓ Đã lưu Poe key và model trên trình duyệt này");
  });

  // Đồng bộ Google (Sign-In)
  document.getElementById("btnGoogleSignIn").addEventListener("click", signInWithGoogle);
  document.getElementById("btnGoogleSignOut").addEventListener("click", signOutGoogle);
  updateGoogleSyncUI();

  // Vá dữ liệu câu ví dụ cũ
  document.getElementById("btnRepairBlankWords").addEventListener("click", handleRepairBlankWords);
}

let currentSampleSentence = null;

function flattenExamplesForCards(cards) {
  return cards.flatMap(card =>
    getCardExamples(card)
      .filter(ex => ex.example && ex.example.trim())
      .map(ex => ({ id: card.id, example: ex.example, exampleVi: ex.exampleVi }))
  );
}

function pickRandomSampleSentence() {
  let pool = flattenExamplesForCards(getActiveDeckCards());
  if (pool.length === 0) pool = flattenExamplesForCards(VOCAB_DATA);
  const randomItem = pool[Math.floor(Math.random() * pool.length)];
  currentSampleSentence = randomItem;
  document.getElementById("sampleSentenceBox").textContent = randomItem.example;
}

/* --------------------------------------------------------------------------
   8b. TAB 4 — THƯ VIỆN (LIBRARY / DECKS)
   -------------------------------------------------------------------------- */
let editingDeckId = null; // deck đang được quản lý thẻ (trong deckDetailView)
let editingCardId = null; // null = đang thêm thẻ mới, có giá trị = đang sửa thẻ đó

function initLibraryTab() {
  document.getElementById("btnCreateDeck").addEventListener("click", async () => {
    const input = document.getElementById("newDeckNameInput");
    const name = input.value.trim();
    if (!name) {
      showToast("Vui lòng nhập tên deck");
      return;
    }
    const deck = await createPersonalDeck(name);
    if (deck) {
      input.value = "";
      showToast(`✓ Đã tạo deck "${name}"`);
      renderDeckGrid();
    }
  });

  document.getElementById("btnBackToDecks").addEventListener("click", showDeckListView);

  document.getElementById("btnSaveCard").addEventListener("click", handleSaveCard);
  document.getElementById("btnGenerateAllExamples").addEventListener("click", handleGenerateAllExamples);

  setupAiAutoFill();
}

function normalizeKoreanWord(word) {
  return (word || "").normalize("NFC").toLowerCase().replace(/\s+/g, "").trim();
}

function parseGeminiJson(rawText) {
  const cleanText = rawText.replace(/```(?:json)?/gi, "").trim();
  const start = cleanText.indexOf("{");
  const end = cleanText.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("AI trả về JSON không hợp lệ.");
  return JSON.parse(cleanText.slice(start, end + 1));
}

async function handleAnalyzeSource() {
  const apiKey = getAIKeyForCurrentProvider();
  const content = document.getElementById("sourceTextInput").value.trim();
  const titleInput = document.getElementById("sourceTitleInput");
  const status = document.getElementById("sourceImportStatus");
  const button = document.getElementById("btnAnalyzeSource");
  if (!firebaseAuth.currentUser) return showToast("⚠️ Đăng nhập Google trước khi tạo bài học");
  if (!apiKey) return showToast("⚠️ " + getAIKeyErrorMessage());
  if (!content) return showToast("⚠️ Hãy nhập đoạn văn hoặc hội thoại trước");
  if (content.length > 20000) return showToast("⚠️ Nội dung tối đa 20.000 ký tự");

  const knownWords = [...new Map(
    [...getAllDecks().filter(deck => !deck.sourceId).flatMap(deck => deck.cards.map(card => card.kr)), ...excludedSourceWords]
      .filter(Boolean)
      .map(word => [normalizeKoreanWord(word), word])
  ).values()];
  const prompt = `Đọc nội dung tiếng Hàn dưới đây và tìm tối đa 12 từ hoặc cụm từ đáng học, KHÔNG có trong danh sách loại trừ.
Từ tiếng Hàn có thể bị chia; hãy trả về dạng từ điển trong "kr" và đúng dạng xuất hiện trong đoạn ở "surface".
Chỉ lấy từ/cụm thực sự có trong nguồn, ưu tiên từ hữu ích, tránh tên riêng và từ chức năng quá cơ bản.
Tuyệt đối không trả về và không tạo ví dụ cho bất kỳ từ/cụm nào trong danh sách loại trừ.
Mỗi từ cần romaja, nghĩa Việt ngắn, một ngữ cảnh trích nguyên văn ngắn từ nguồn và đúng 1 câu ví dụ mới bám sát chủ đề/văn phong nguồn. Ví dụ gồm example, exampleVi, blankWord; blankWord phải xuất hiện nguyên dạng trong example.
Danh sách cần loại trừ (đã có trong deck, đã bỏ qua ở nguồn trước hoặc người học đã biết nhuần nhuyễn): ${JSON.stringify(knownWords)}
Nguồn:
${content}

Trả về JSON duy nhất dạng {"words":[{"kr":"...","romaja":"...","vi":"...","surface":"...","context":"...","examples":[{"example":"...","exampleVi":"...","blankWord":"..."}]}]}.`;

  button.disabled = true;
  status.textContent = `Bước 1/2: Đang gửi nội dung tới ${getAIProviderLabel()} để phân tích...`;
  const startedAt = Date.now();
  let retryMessage = "";
  const progressTimer = setInterval(() => {
    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    status.textContent = retryMessage
      ? `${retryMessage} Đã chờ ${elapsedSeconds} giây.`
      : `Bước 1/2: ${getAIProviderLabel()} đang phân tích... Đã chờ ${elapsedSeconds} giây.`;
  }, 5000);
  try {
    const parsed = parseGeminiJson(await callGeminiText(apiKey, prompt, 4, (attempt, delayMs, provider) => {
      retryMessage = getAIRetryMessage(attempt, delayMs, provider);
      status.textContent = retryMessage;
    }));
    const known = new Set(knownWords.map(normalizeKoreanWord));
    const seen = new Set();
    const words = (Array.isArray(parsed.words) ? parsed.words : []).filter(word => {
      const key = normalizeKoreanWord(word.kr);
      if (!key || !word.vi || known.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map(word => ({
      ...word,
      examples: (Array.isArray(word.examples) ? word.examples : []).filter(example =>
        example.example && example.exampleVi && example.blankWord && example.example.includes(example.blankWord)
      ).slice(0, 2)
    })).filter(word => word.examples.length > 0).slice(0, 12);

    status.textContent = `Đang lưu bài học và tạo bộ từ vựng...`;
    const idToken = await firebaseAuth.currentUser.getIdToken();
    const result = await callGAS({
      mode: "saveLearningSource", idToken, title: titleInput.value.trim(), content, words
    });
    if (!result.success) throw new Error(result.error || "Không lưu được bài học.");
    document.getElementById("sourceTextInput").value = "";
    titleInput.value = "";
    status.textContent = `Đã tạo bài học với ${result.savedCount} từ vựng.`;
    document.getElementById("sourceImportBlock").style.display = "none";
    await fetchPersonalDecks();
    await loadLearningSources();
    const savedSource = learningSources.find(source => source.id === result.sourceId);
    if (savedSource) {
      selectLearningSource(savedSource);
      showToast(`✓ Đã tạo bài học "${savedSource.title}"`);
    }
  } catch (err) {
    status.textContent = isTemporaryAIError(err)
      ? "AI đang quá tải hoặc phản hồi quá lâu. Bài học chưa được lưu; nội dung vẫn còn trong ô để thử lại sau. Chi tiết: " + err.message
      : err.message.includes("Google Apps Script")
        ? "AI đã xử lý xong nhưng Google Apps Script không phản hồi. Bài học chưa được xác nhận là đã lưu; kiểm tra deployment GAS rồi thử lại. Chi tiết: " + err.message
        : "Không thể phân tích/tạo bài học: " + err.message;
  } finally {
    clearInterval(progressTimer);
    button.disabled = false;
  }
}

async function updateExtractionStatus(extractionId, status) {
  const idToken = await firebaseAuth.currentUser.getIdToken();
  const result = await callGAS({ mode: "updateExtraction", idToken, extractionId, status });
  if (!result.success) throw new Error(result.error || "Không cập nhật được trạng thái.");
}

function refreshExcludedSourceWords() {
  const words = learningSources.flatMap(source => source.words)
    .filter(word => word.status === "skipped" || word.status === "known")
    .map(word => word.kr)
    .filter(Boolean);
  excludedSourceWords = [...new Map(words.map(word => [normalizeKoreanWord(word), word])).values()];
}

async function setExtractedWordStatus(source, word, nextStatus) {
  await updateExtractionStatus(word.id, nextStatus);
  word.status = nextStatus;
  refreshExcludedSourceWords();
  renderLearningSources();
}

function renderLearningSources() {
  const list = document.getElementById("sourceHistoryList");
  list.replaceChildren();
  if (!learningSources.length) {
    selectedLearningSourceId = "";
    list.innerHTML = "<p class=\"hint-text\">Chưa có bài học. Bấm “Bài học mới” để bắt đầu.</p>";
    renderSelectedLearningSource(null);
    return;
  }

  const sortedSources = [...learningSources].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (!sortedSources.some(source => source.id === selectedLearningSourceId)) {
    selectedLearningSourceId = sortedSources[0].id;
  }
  sortedSources.forEach(source => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lesson-list-item";
    button.classList.toggle("active", source.id === selectedLearningSourceId);
    button.setAttribute("aria-current", source.id === selectedLearningSourceId ? "true" : "false");
    const title = document.createElement("strong");
    title.textContent = source.title;
    const meta = document.createElement("span");
    meta.textContent = `${formatLessonDate(source.createdAt)} · ${source.words.length} từ`;
    button.append(title, meta);
    button.addEventListener("click", () => selectLearningSource(source));
    list.appendChild(button);
  });
  const selectedSource = sortedSources.find(source => source.id === selectedLearningSourceId);
  renderSelectedLearningSource(selectedSource);
  if (selectedSource && !selectedSource.deckId) ensureSourceVocabularyDeck(selectedSource);
}

function formatLessonDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Ngày không xác định";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function selectLearningSource(source) {
  selectedLearningSourceId = source.id;
  currentPracticeSource = source;
  document.getElementById("sourceImportBlock").style.display = "none";
  renderLearningSources();
}

function renderSelectedLearningSource(source) {
  const empty = document.getElementById("sourceLessonEmpty");
  const detail = document.getElementById("sourceLessonDetail");
  empty.style.display = source ? "none" : "block";
  detail.style.display = source ? "flex" : "none";
  if (!source) {
    lessonFlash = { deckId: "", queue: [], index: 0 };
    currentPracticeSource = null;
    practiceLines = [];
    renderPracticeDialogue();
    return;
  }

  currentPracticeSource = source;
  document.getElementById("sourceLessonDate").textContent = formatLessonDate(source.createdAt);
  document.getElementById("sourceLessonTitle").textContent = source.title;
  document.getElementById("sourceLessonContent").textContent = source.content;
  const lessonDeck = getLessonDeck(source);
  document.getElementById("sourceDeckStatus").textContent = source.deckId
    ? `Deck riêng · ${lessonDeck ? lessonDeck.cards.length : source.words.length} từ vựng`
    : "Đang chuẩn bị deck riêng cho bài học...";
  document.getElementById("lessonAddWord").style.display = source.deckId ? "" : "none";
  if (lessonAddSourceId !== source.id) {
    lessonAddSourceId = source.id;
    resetLessonAddForm();
  }
  document.getElementById("btnStudySourceDeck").textContent = source.deckId ? "Mở ở tab Flashcard" : "Đang tạo deck...";
  document.getElementById("btnStudySourceDeck").disabled = !source.deckId;

  renderLessonWordList(source);

  renderLessonFlashcard(source);

  document.getElementById("practiceSourceTitle").textContent = source.title;
  document.getElementById("btnGeneratePractice").textContent = source.dialogue.length ? "Tạo hội thoại mới" : "Tạo hội thoại";
  practiceLines = Array.isArray(source.dialogue) ? source.dialogue : [];
  document.getElementById("practiceStatus").textContent = practiceLines.length
    ? "Hội thoại đã lưu cùng bài học."
    : "Chưa tạo hội thoại. Có thể tạo riêng khi bạn sẵn sàng; nội dung bài học đã được lưu.";
  renderPracticeDialogue();
}

function renderLessonWordList(source) {
  const wordList = document.getElementById("sourceVocabularyList");
  wordList.replaceChildren();
  const deck = getLessonDeck(source);
  const customCards = deck ? deck.cards.filter(card => !card.extractionId) : [];
  source.words.forEach(word => wordList.appendChild(renderExtractedWord(source, word)));
  customCards.forEach(card => wordList.appendChild(renderCustomLessonWord(source, card)));
  if (!source.words.length && !customCards.length) {
    const noWords = document.createElement("p");
    noWords.className = "hint-text";
    noWords.textContent = "Bài học này chưa có từ vựng.";
    wordList.appendChild(noWords);
  }
}

/** Thẻ do người dùng tự thêm vào deck bài học (không đến từ phần AI tách từ). */
function renderCustomLessonWord(source, card) {
  const item = document.createElement("div");
  item.className = "source-word-item";
  const copy = document.createElement("div");
  copy.className = "source-word-copy";
  const term = document.createElement("strong");
  term.textContent = `${card.kr} · ${card.vi}`;
  copy.appendChild(term);
  if (card.romaja) {
    const romaja = document.createElement("p");
    romaja.textContent = card.romaja;
    copy.appendChild(romaja);
  }
  const example = getCardExamples(card)[0];
  if (example) {
    const exampleLine = document.createElement("p");
    exampleLine.className = "source-word-example";
    exampleLine.textContent = example.exampleVi ? `${example.example} (${example.exampleVi})` : example.example;
    copy.appendChild(exampleLine);
  }
  item.appendChild(copy);
  const controls = document.createElement("div");
  controls.className = "source-word-controls";
  const status = document.createElement("span");
  status.className = "source-word-status";
  status.textContent = "Bạn tự thêm";
  controls.appendChild(status);
  appendLessonCardControls(controls, source, card, status);
  item.appendChild(controls);
  return item;
}

/* ---- Ô "Thêm từ" trong trang bài học: AI tự điền phiên âm, nghĩa, câu ví dụ rồi lưu vào deck của bài ---- */
let lessonAddSourceId = "";
let lessonAddExamples = [];
let lessonAddTimer = null;
let lessonAddFilledKr = "";
let lessonAddBusy = false;
let lessonAddRun = 0;

function setLessonAddStatus(text, isError = false) {
  const status = document.getElementById("lessonAddStatus");
  status.textContent = text;
  status.className = isError ? "hint-text status-error-text" : "hint-text";
}

function resetLessonAddForm() {
  clearTimeout(lessonAddTimer);
  lessonAddRun += 1;
  lessonAddBusy = false;
  document.getElementById("btnLessonAddExamples").disabled = false;
  lessonAddFilledKr = "";
  lessonAddExamples = [];
  ["lessonAddKr", "lessonAddRomaja", "lessonAddVi"].forEach(id => { document.getElementById(id).value = ""; });
  renderLessonAddExamples();
  setLessonAddStatus(`Gõ từ tiếng Hàn rồi ngừng một chút, ${getAIProviderLabel()} sẽ tự điền phiên âm, nghĩa và câu ví dụ. Bạn sửa lại được trước khi lưu.`);
}

function renderLessonAddExamples() {
  const container = document.getElementById("lessonAddExamples");
  container.replaceChildren();
  lessonAddExamples.forEach((example, index) => {
    const row = document.createElement("div");
    row.className = "lesson-add-example";
    const kr = document.createElement("textarea");
    kr.className = "input-field";
    kr.rows = 1;
    kr.placeholder = `Câu ví dụ ${index + 1}`;
    kr.value = example.example;
    kr.addEventListener("input", () => { example.example = kr.value; });
    const vi = document.createElement("input");
    vi.type = "text";
    vi.className = "input-field";
    vi.placeholder = "Dịch tiếng Việt";
    vi.value = example.exampleVi;
    vi.addEventListener("input", () => { example.exampleVi = vi.value; });
    row.append(kr, vi);
    container.appendChild(row);
  });
}

async function autoFillLessonWord(force = false) {
  const krInput = document.getElementById("lessonAddKr");
  const kr = krInput.value.trim();
  if (!kr || (!force && kr === lessonAddFilledKr)) return;
  const apiKey = getAIKeyForCurrentProvider();
  if (!apiKey) {
    setLessonAddStatus("⚠️ " + getAIKeyErrorMessage() + " Bạn vẫn có thể tự nhập phiên âm và nghĩa rồi lưu.", true);
    return;
  }
  lessonAddFilledKr = kr;
  const runId = ++lessonAddRun;
  const stillCurrent = () => runId === lessonAddRun && krInput.value.trim() === kr;
  const exampleButton = document.getElementById("btnLessonAddExamples");
  exampleButton.disabled = true;
  lessonAddBusy = true;
  const problems = [];
  try {
    if (!force) {
      setLessonAddStatus("🤖 AI đang điền phiên âm và nghĩa...");
      try {
        const info = await aiFillWordInfo(apiKey, kr);
        if (!stillCurrent()) return;
        if (info.romaja) document.getElementById("lessonAddRomaja").value = info.romaja;
        if (info.vi) document.getElementById("lessonAddVi").value = info.vi;
      } catch (err) {
        if (!stillCurrent()) return;
        problems.push("điền phiên âm/nghĩa thất bại: " + err.message);
      }
    }

    setLessonAddStatus("🤖 AI đang tạo câu ví dụ... (có thể mất vài chục giây)");
    try {
      const examples = await aiGenerateExampleSentences(apiKey, kr, MAX_EXAMPLES_PER_CARD, (attempt, delayMs, provider) => {
        if (stillCurrent()) setLessonAddStatus(getAIRetryMessage(attempt, delayMs, provider));
      });
      if (!stillCurrent()) return;
      lessonAddExamples = examples.map(item => ({ ...item }));
      renderLessonAddExamples();
      if (!examples.length) problems.push("AI không trả về câu ví dụ hợp lệ, bấm “Tạo lại câu ví dụ” để thử lại");
    } catch (err) {
      if (!stillCurrent()) return;
      problems.push("tạo câu ví dụ thất bại: " + err.message);
    }

    if (problems.length) setLessonAddStatus("⚠️ " + problems.join("; ") + ".", true);
    else setLessonAddStatus(`✓ AI đã điền xong, ${lessonAddExamples.length} câu ví dụ. Kiểm tra lại rồi bấm Lưu.`);
  } finally {
    if (runId === lessonAddRun) {
      exampleButton.disabled = false;
      lessonAddBusy = false;
    }
  }
}

async function saveLessonWord() {
  const source = learningSources.find(item => item.id === selectedLearningSourceId);
  const deck = getLessonDeck(source);
  if (!source || !deck) {
    showToast("⚠️ Deck của bài học chưa sẵn sàng");
    return;
  }
  const kr = document.getElementById("lessonAddKr").value.trim();
  const romaja = document.getElementById("lessonAddRomaja").value.trim();
  const vi = document.getElementById("lessonAddVi").value.trim();
  if (!kr || !vi) {
    showToast("⚠️ Cần có từ tiếng Hàn và nghĩa tiếng Việt");
    return;
  }
  if (deck.cards.some(card => (card.kr || "").trim().toLowerCase() === kr.toLowerCase())) {
    showToast(`⚠️ "${kr}" đã có trong deck của bài này`);
    return;
  }
  if (lessonAddBusy && !confirm("AI vẫn đang tạo câu ví dụ. Lưu luôn mà không đợi?")) return;

  const examples = lessonAddExamples
    .map(item => ({ example: item.example.trim(), exampleVi: (item.exampleVi || "").trim(), blankWord: item.blankWord || kr }))
    .filter(item => item.example);
  const saveButton = document.getElementById("btnLessonAddSave");
  saveButton.disabled = true;
  saveButton.textContent = "Đang lưu...";
  try {
    const card = await addCardToDeck(deck.id, { kr, romaja, vi, examples }, { sourceId: source.id });
    if (!card) return;
    showToast(`✓ Đã thêm "${kr}" vào deck bài học`);
    if (lessonFlash.deckId === deck.id) {
      lessonFlash.queue.push(card);
      showLessonFlashcard(deck);
    }
    document.getElementById("sourceDeckStatus").textContent = `Deck riêng · ${deck.cards.length} từ vựng`;
    renderLessonWordList(source);
    resetLessonAddForm();
  } catch (err) {
    showToast("⚠️ Không lưu được từ: " + err.message);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Lưu vào deck bài học";
  }
}

/* ---- Flashcard ngay trong trang bài học (dùng deck riêng của bài, chung tiến độ SRS với tab Flashcard) ---- */
let lessonFlash = { deckId: "", queue: [], index: 0, dirs: [] };
let lessonDecksReloading = false;

function getLessonDeck(source) {
  return source && source.deckId ? personalDecks.find(deck => deck.id === source.deckId) || null : null;
}

/** Dựng hàng đợi thẻ tới hạn khi đổi bài học; giữ nguyên vị trí nếu chỉ vẽ lại cùng bài. */
function renderLessonFlashcard(source, forceRebuild = false) {
  const status = document.getElementById("lessonFlashStatus");
  const parts = ["lessonFlashProgress", "lessonFlashZone", "lessonFlashActions", "lessonFlashManage", "lessonFlashEmpty"]
    .map(id => document.getElementById(id));
  const setStatus = text => {
    status.textContent = text;
    status.style.display = text ? "block" : "none";
  };

  const deck = getLessonDeck(source);
  if (!deck) {
    lessonFlash = { deckId: "", queue: [], index: 0 };
    parts.forEach(el => { el.style.display = "none"; });
    if (!source || !source.deckId) {
      setStatus("Flashcard sẽ hiện ở đây khi deck của bài học được tạo xong.");
    } else if (!lessonDecksReloading) {
      setStatus("Đang tải thẻ của bài học...");
      lessonDecksReloading = true;
      fetchPersonalDecks().finally(() => {
        lessonDecksReloading = false;
        const current = learningSources.find(item => item.id === selectedLearningSourceId);
        if (!current || current.id !== source.id) return;
        if (getLessonDeck(current)) renderLessonFlashcard(current, true);
        else setStatus("Không tải được thẻ của bài học. Hãy tải lại danh sách bài học.");
      });
    }
    return;
  }
  setStatus("");

  if (forceRebuild || lessonFlash.deckId !== deck.id) {
    lessonFlash = { deckId: deck.id, queue: deck.cards.filter(card => isDue(card.id)), index: 0, dirs: [] };
  }
  showLessonFlashcard(deck);
}

function showLessonFlashcard(deck) {
  const total = deck.cards.length;
  const { queue, index } = lessonFlash;
  const progress = document.getElementById("lessonFlashProgress");
  const zone = document.getElementById("lessonFlashZone");
  const actions = document.getElementById("lessonFlashActions");
  const empty = document.getElementById("lessonFlashEmpty");
  document.getElementById("lessonFlashcard").classList.remove("flipped");

  if (index >= queue.length) {
    progress.style.display = total ? "" : "none";
    zone.style.display = "none";
    actions.style.display = "none";
    document.getElementById("lessonFlashManage").style.display = "none";
    empty.style.display = "block";
    document.getElementById("lessonFlashProgressFill").style.width = "100%";
    document.getElementById("lessonFlashProgressLabel").textContent = `${total} / ${total}`;
    const reviewAll = document.getElementById("btnLessonReviewAll");
    if (!total) {
      document.getElementById("lessonFlashEmptyTitle").textContent = "Bài học này chưa có thẻ nào";
      document.getElementById("lessonFlashEmptyText").textContent = "Deck của bài chưa có từ vựng để học.";
      reviewAll.style.display = "none";
    } else if (!deck.cards.some(card => !isCardHidden(card.id))) {
      document.getElementById("lessonFlashEmptyTitle").textContent = "Bạn đã ẩn hết từ của bài này";
      document.getElementById("lessonFlashEmptyText").textContent = "Bấm “Hiện lại trong flashcard” ở Danh sách từ bên dưới để học lại từ bạn muốn.";
      reviewAll.style.display = "none";
    } else {
      document.getElementById("lessonFlashEmptyTitle").textContent = "Đã ôn hết thẻ của bài này";
      document.getElementById("lessonFlashEmptyText").textContent = "Quay lại sau để ôn tiếp theo lịch lặp lại ngắt quãng.";
      reviewAll.style.display = "inline-flex";
    }
    return;
  }

  progress.style.display = "";
  zone.style.display = "flex";
  actions.style.display = "flex";
  document.getElementById("lessonFlashManage").style.display = "flex";
  empty.style.display = "none";

  const card = queue[index];
  const state = getCardState(card.id);
  fillCardFaces({ front: "lessonCardKr", hint: "lessonCardHint", romaja: "lessonCardRomaja", back: "lessonCardVi" }, card,
    resolveCardDirection(lessonFlash.dirs, index));
  const firstExample = getCardExamples(card)[0];
  fillCardExample(document.getElementById("lessonCardExample"), firstExample);
  document.getElementById("lessonCardLevelBadge").textContent = state.reviews === 0 ? "Mới" : `Cấp độ ${state.level}`;

  const done = total - queue.length + index;
  document.getElementById("lessonFlashProgressFill").style.width = `${total ? (done / total) * 100 : 0}%`;
  document.getElementById("lessonFlashProgressLabel").textContent = `${done} / ${total}`;
}

function answerLessonFlashcard(remembered) {
  const deck = personalDecks.find(item => item.id === lessonFlash.deckId);
  const card = lessonFlash.queue[lessonFlash.index];
  if (!deck || !card) return;
  if (remembered) {
    markRemembered(card.id);
    showToast(`✓ Đã ghi nhớ "${card.kr}"`);
  } else {
    markForgotten(card.id);
    showToast(`Sẽ ôn lại "${card.kr}" sớm hơn`);
  }
  lessonFlash.index += 1;
  showLessonFlashcard(deck);
  updateStatsPill();
}

function getSelectedLessonSource() {
  return learningSources.find(item => item.id === selectedLearningSourceId) || null;
}

/** Sau khi ẩn/hiện/xoá thẻ: cập nhật số từ, danh sách từ và thống kê. */
function refreshLessonAfterCardChange(source, deck) {
  if (!source) return;
  document.getElementById("sourceDeckStatus").textContent = `Deck riêng · ${deck.cards.length} từ vựng`;
  renderLessonWordList(source);
  updateStatsPill();
}

function hideCurrentLessonCard() {
  const deck = personalDecks.find(item => item.id === lessonFlash.deckId);
  const card = lessonFlash.queue[lessonFlash.index];
  if (!deck || !card) return;
  setCardHidden(card.id, true);
  lessonFlash.queue.splice(lessonFlash.index, 1);
  lessonFlash.dirs.splice(lessonFlash.index, 1);
  showToast(`🙈 Đã ẩn "${card.kr}". Hiện lại được ở Danh sách từ.`);
  showLessonFlashcard(deck);
  refreshLessonAfterCardChange(getSelectedLessonSource(), deck);
}

async function deleteLessonCard(card) {
  const source = getSelectedLessonSource();
  const deck = getLessonDeck(source);
  if (!deck || !card) return;
  const afterDelete = card.extractionId
    ? "Trong Danh sách từ, nó quay về trạng thái \"Chờ duyệt\"."
    : "Từ bạn tự thêm sẽ bị xoá hẳn khỏi bài học.";
  if (!confirm(`Xoá "${card.kr}" khỏi deck của bài học?\nTừ này sẽ không còn trong flashcard. ${afterDelete}`)) return;
  await deleteCardFromDeck(deck.id, card.id);
  if (deck.cards.some(item => item.id === card.id)) return; // xoá thất bại, deleteCardFromDeck đã báo lỗi

  const queueIndex = lessonFlash.queue.findIndex(item => item.id === card.id);
  if (lessonFlash.deckId === deck.id && queueIndex >= 0) {
    lessonFlash.queue.splice(queueIndex, 1);
    lessonFlash.dirs.splice(queueIndex, 1);
    if (queueIndex < lessonFlash.index) lessonFlash.index -= 1;
  }
  source.words.forEach(word => {
    if (word.cardId === card.id) {
      word.status = "pending";
      word.cardId = "";
      word.deckId = "";
    }
  });
  showToast(`🗑 Đã xoá "${card.kr}" khỏi deck bài học`);
  if (lessonFlash.deckId === deck.id) showLessonFlashcard(deck);
  refreshLessonAfterCardChange(source, deck);
}

/** Nút ẩn/hiện lại và xoá cho một từ đã có thẻ trong deck bài học (dùng ở Danh sách từ). */
function appendLessonCardControls(controls, source, card, statusEl) {
  const hidden = isCardHidden(card.id);
  if (hidden) statusEl.textContent += " · Đã ẩn khỏi flashcard";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "btn btn-tertiary btn-sm";
  toggle.textContent = hidden ? "Hiện lại trong flashcard" : "Ẩn khỏi flashcard";
  toggle.addEventListener("click", () => {
    setCardHidden(card.id, !hidden);
    showToast(hidden ? `Đã đưa "${card.kr}" lại vào flashcard` : `🙈 Đã ẩn "${card.kr}" khỏi flashcard`);
    const deck = getLessonDeck(source);
    renderLessonFlashcard(source, true);
    if (deck) refreshLessonAfterCardChange(source, deck);
  });
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "btn btn-tertiary btn-sm";
  remove.textContent = "Xoá khỏi deck";
  remove.addEventListener("click", () => deleteLessonCard(card));
  controls.append(toggle, remove);
}

function reviewAllLessonCards() {
  const deck = personalDecks.find(item => item.id === lessonFlash.deckId);
  if (!deck) return;
  lessonFlash = { deckId: deck.id, queue: shuffleArray(deck.cards.filter(card => !isCardHidden(card.id))), index: 0, dirs: [] };
  showLessonFlashcard(deck);
}

async function ensureSourceVocabularyDeck(source) {
  if (!firebaseAuth.currentUser || source.deckId) return;
  const button = document.getElementById("btnStudySourceDeck");
  const status = document.getElementById("sourceDeckStatus");
  const isSelected = () => selectedLearningSourceId === source.id;
  if (isSelected()) {
    button.disabled = true;
    status.textContent = "Đang tạo deck từ vựng cho bài học...";
  }
  try {
    const idToken = await firebaseAuth.currentUser.getIdToken();
    const result = await callGAS({ mode: "ensureSourceDeck", idToken, sourceId: source.id });
    if (!result.success) throw new Error(result.error || "Không tạo được deck từ vựng.");
    source.deckId = result.deckId;
    await fetchPersonalDecks();
    renderLearningSources();
  } catch (err) {
    if (isSelected()) {
      status.textContent = `Không tạo được deck tự động. Hãy cập nhật/deploy Google Apps Script mới nhất rồi tải lại bài học. Chi tiết: ${err.message}`;
      button.textContent = "Thử tạo lại deck";
    }
  } finally {
    if (isSelected() && !source.deckId) button.disabled = false;
  }
}

async function studySourceVocabulary() {
  const source = learningSources.find(item => item.id === selectedLearningSourceId);
  if (!source) return;
  if (!source.deckId) return ensureSourceVocabularyDeck(source);
  const deck = personalDecks.find(item => item.id === source.deckId);
  if (!deck) {
    await fetchPersonalDecks();
  }
  if (!personalDecks.some(item => item.id === source.deckId)) {
    showToast("⚠️ Không tải được deck từ vựng. Hãy tải lại bài học hoặc kiểm tra Google Apps Script.");
    return;
  }
  activeDeckId = source.deckId;
  saveActiveDeckId(activeDeckId);
  const flashTabIndex = [...document.querySelectorAll(".tab-btn")].findIndex(button => button.dataset.tab === "flashcard");
  switchTab("flashcard", flashTabIndex);
}

function renderExtractedWord(source, word) {
  const item = document.createElement("div");
  item.className = "source-word-item";
  const copy = document.createElement("div");
  copy.className = "source-word-copy";
  const term = document.createElement("strong");
  term.textContent = `${word.kr} · ${word.vi}`;
  const context = document.createElement("p");
  context.textContent = `${word.surface || word.kr} — ${word.context || ""}`;
  copy.append(term, context);
  const example = word.examples && word.examples[0];
  if (example) {
    const exampleLine = document.createElement("p");
    exampleLine.className = "source-word-example";
    exampleLine.textContent = `${example.example} (${example.exampleVi})`;
    copy.appendChild(exampleLine);
  }
  item.appendChild(copy);

  const controls = document.createElement("div");
  controls.className = "source-word-controls";
  const status = document.createElement("span");
  status.className = "source-word-status";
  const labels = {
    pending: "Chờ duyệt",
    skipped: "Bỏ qua ở các nguồn sau",
    known: "Đã biết, loại khỏi gợi ý",
    added: "Đã thêm",
    already_in_deck: "Đã có trong deck"
  };
  status.textContent = labels[word.status] || word.status;
  controls.appendChild(status);

  const linkedDeck = getLessonDeck(source);
  const linkedCard = linkedDeck && word.cardId ? linkedDeck.cards.find(card => card.id === word.cardId) : null;
  if (linkedCard) appendLessonCardControls(controls, source, linkedCard, status);

  if (word.status === "pending") {
    const skipButton = document.createElement("button");
    skipButton.className = "btn btn-tertiary btn-sm";
    skipButton.textContent = "Bỏ qua lần sau";
    skipButton.addEventListener("click", async () => {
      try {
        await setExtractedWordStatus(source, word, "skipped");
      } catch (err) {
        showToast("⚠️ " + err.message);
      }
    });
    controls.appendChild(skipButton);

    const knownButton = document.createElement("button");
    knownButton.className = "btn btn-secondary btn-sm";
    knownButton.textContent = "Đã biết";
    knownButton.title = "Lưu từ vào danh sách loại trừ cho các lần nhập sau";
    knownButton.addEventListener("click", async () => {
      try {
        await setExtractedWordStatus(source, word, "known");
      } catch (err) {
        showToast("⚠️ " + err.message);
      }
    });
    controls.appendChild(knownButton);
  } else if (word.status === "skipped" || word.status === "known") {
    const restoreButton = document.createElement("button");
    restoreButton.className = "btn btn-tertiary btn-sm";
    restoreButton.textContent = "Đưa lại vào danh sách học";
    restoreButton.addEventListener("click", async () => {
      try {
        await setExtractedWordStatus(source, word, "pending");
      } catch (err) {
        showToast("⚠️ " + err.message);
      }
    });
    controls.appendChild(restoreButton);
  }
  item.appendChild(controls);
  return item;
}

function initSourceTab() {
  document.getElementById("btnAnalyzeSource").addEventListener("click", handleAnalyzeSource);
  document.getElementById("btnRefreshSources").addEventListener("click", loadLearningSources);
  document.getElementById("btnNewSource").addEventListener("click", showNewLearningSourceForm);
  document.getElementById("btnCreateFirstLesson").addEventListener("click", showNewLearningSourceForm);
  document.getElementById("btnCancelNewSource").addEventListener("click", () => {
    document.getElementById("sourceImportBlock").style.display = "none";
  });
  document.getElementById("btnStudySourceDeck").addEventListener("click", studySourceVocabulary);
  document.getElementById("lessonFlashcard").addEventListener("click", () => {
    document.getElementById("lessonFlashcard").classList.toggle("flipped");
  });
  document.getElementById("btnLessonRemember").addEventListener("click", () => answerLessonFlashcard(true));
  document.getElementById("btnLessonForget").addEventListener("click", () => answerLessonFlashcard(false));
  document.getElementById("btnLessonReviewAll").addEventListener("click", reviewAllLessonCards);
  document.getElementById("btnLessonHideCard").addEventListener("click", hideCurrentLessonCard);
  document.getElementById("btnLessonDeleteCard").addEventListener("click", () => {
    deleteLessonCard(lessonFlash.queue[lessonFlash.index]);
  });
  document.getElementById("lessonAddKr").addEventListener("input", () => {
    clearTimeout(lessonAddTimer);
    lessonAddTimer = setTimeout(() => autoFillLessonWord(), 900);
  });
  document.getElementById("btnLessonAddExamples").addEventListener("click", () => {
    if (!document.getElementById("lessonAddKr").value.trim()) return showToast("⚠️ Nhập từ tiếng Hàn trước");
    autoFillLessonWord(true);
  });
  document.getElementById("btnLessonAddSave").addEventListener("click", saveLessonWord);
  document.getElementById("btnDeleteSource").addEventListener("click", deleteSelectedLearningSource);
  document.getElementById("btnGeneratePractice").addEventListener("click", generatePracticeConversation);
  document.getElementById("btnRevealAllPractice").addEventListener("click", toggleRevealAllPractice);
  document.getElementById("practiceDirection").addEventListener("change", renderPracticeDialogue);
  initListenMode();
}

function showNewLearningSourceForm() {
  if (!firebaseAuth.currentUser) {
    showToast("⚠️ Đăng nhập Google trước khi tạo bài học");
    return;
  }
  const form = document.getElementById("sourceImportBlock");
  form.style.display = "block";
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById("sourceTitleInput").focus();
}

async function deleteSelectedLearningSource() {
  const source = learningSources.find(item => item.id === selectedLearningSourceId);
  if (!source || !confirm("Xóa bài học này cùng nội dung, từ vựng và deck riêng của bài?")) return;
  const button = document.getElementById("btnDeleteSource");
  button.disabled = true;
  try {
    const idToken = await firebaseAuth.currentUser.getIdToken();
    const result = await callGAS({ mode: "deleteLearningSource", idToken, sourceId: source.id });
    if (!result.success) throw new Error(result.error || "Không xóa được bài học.");
    learningSources = learningSources.filter(item => item.id !== source.id);
    if (source.deckId) personalDecks = personalDecks.filter(deck => deck.id !== source.deckId);
    if (activeDeckId === source.deckId) {
      activeDeckId = BASIC_DECK_ID;
      saveActiveDeckId(activeDeckId);
    }
    refreshExcludedSourceWords();
    renderDeckSelector();
    renderLearningSources();
    showToast("✓ Đã xóa bài học");
  } catch (err) {
    showToast("⚠️ " + err.message);
  } finally {
    button.disabled = false;
  }
}

/**
 * Prompt tạo hội thoại "anh em" với nguồn: cùng tình huống công việc, cùng vai, cùng mạch xử lý,
 * cùng giọng điệu và định dạng tin nhắn, chỉ đổi chi tiết cụ thể. Từ vựng mục tiêu chỉ dùng khi tự nhiên,
 * vì ép từ vựng làm hội thoại lệch khỏi nguồn. AI phân tích nguồn trước (trường "analysis") rồi mới viết.
 */
function buildPracticePrompt(source) {
  const words = Array.isArray(source.words) ? source.words : [];
  const learningWords = words.filter(word => word.status !== "skipped" && word.status !== "known");
  const targetWords = (learningWords.length ? learningWords : words)
    .slice(0, 20)
    .map(word => ({ kr: word.kr, vi: word.vi }));
  const content = source.content || "";
  const excerpt = content.length > 6000 ? content.slice(0, 6000) + "\n..." : content;
  const wordRule = targetWords.length
    ? `Từ vựng của bài (chỉ dùng từ nào hợp tự nhiên với tình huống, chia đuôi đúng ngữ pháp, đúng nghĩa đã cho; KHÔNG nhồi từ nếu làm câu gượng): ${JSON.stringify(targetWords)}`
    : "Dùng lại tự nhiên các từ và cụm từ công việc đáng học xuất hiện trong nguồn.";

  return `Bạn là người Hàn bản ngữ làm việc lâu năm trong môi trường công ty, đồng thời là giáo viên tiếng Hàn thương mại cho người Việt.
Người học đang làm đúng công việc như trong NGUỒN bên dưới. Họ cần luyện dịch Việt ⇄ Hàn để tự xử lý được những tình huống công việc giống hệt nguồn.

NHIỆM VỤ: viết một hội thoại "anh em" với nguồn: cùng loại tình huống, đổi chi tiết. Người đọc phải thấy như một đoạn trao đổi khác của chính những người đó, trong một ngày làm việc khác.

BƯỚC 1. Phân tích nguồn (ghi ngắn vào trường "analysis"):
- format: nguồn là chat/Slack, email, cuộc họp, gọi điện hay văn bản; độ dài trung bình mỗi tin nhắn/lượt lời.
- roles: các bên là ai (tên, team, công ty, chức vụ nếu có) và quan hệ giữa họ (cấp trên/cấp dưới, đối tác, khách hàng...).
- register: mức kính ngữ cụ thể từng bên dùng (하십시오체/해요체/반말, có dùng -드리다, -(으)시-, 님 không), cách xưng hô.
- task: công việc đang được xử lý và mục tiêu cuối cùng.
- flow: chuỗi hành động theo thứ tự (ví dụ: chào → báo vấn đề → hỏi lại chi tiết → đề xuất cách xử lý → xác nhận → hẹn deadline → cảm ơn).
- phrases: 5-10 cụm/mẫu câu công việc đặc trưng của nguồn (ví dụ 확인 부탁드립니다, 공유드립니다, 검토 후 회신드리겠습니다), giữ nguyên dạng tiếng Hàn.
- twist: chi tiết bạn sẽ ĐỔI để tạo tình huống anh em (vấn đề khác cùng loại, số liệu/ngày/hạng mục/tên tính năng khác...).

BƯỚC 2. Viết hội thoại theo phân tích:
- GIỮ: cùng format, cùng các vai (dùng lại tên vai/tên team như nguồn), cùng register và cách xưng hô, cùng mạch "flow", độ dài mỗi lượt tương đương nguồn. Nếu nguồn là tin nhắn chat dài nhiều câu thì mỗi lượt cũng là một tin nhắn nhiều câu; nếu nguồn là email thì giữ cấu trúc chào - nội dung - kết.
- TÁI SỬ DỤNG các cụm trong "phrases" ở những chỗ hợp lý, vì đây chính là thứ người học cần thuộc để làm việc. Được dùng lại cụm từ, nhưng không chép nguyên câu của nguồn.
- ĐỔI: chi tiết cụ thể theo "twist" để người học phải tự dịch nội dung mới chứ không nhớ lại nguồn.
- Có ít nhất một chỗ cần xử lý thật: hỏi lại cho rõ, xin lỗi/giải thích, từ chối hoặc thương lượng khéo, hay chốt việc tiếp theo, đúng kiểu xảy ra trong công việc như nguồn.
- Số lượt: gần bằng số lượt trong nguồn, trong khoảng 6-14 lượt. Nếu nguồn chỉ là một đoạn văn/email, chuyển thành trao đổi qua lại giữa đúng các bên liên quan.
- ${wordRule}
- "vi": tiếng Việt công sở tự nhiên, như một người Việt sẽ nhắn/nói với đồng nghiệp trong tình huống đó; giữ sắc thái trang trọng hay thân mật tương ứng, giữ nguyên tên riêng, tên tính năng, số liệu, để người học dịch ngược sang tiếng Hàn được.
- "speaker": tên vai ngắn giống nguồn.

NGUỒN:
"""
${excerpt}
"""

Chỉ trả về MỘT JSON hợp lệ, không markdown, dạng:
{"analysis":{"format":"...","roles":"...","register":"...","task":"...","flow":"...","phrases":["..."],"twist":"..."},"lines":[{"speaker":"...","ko":"...","vi":"..."}]}`;
}

function normalizePracticeLines(lines) {
  return (Array.isArray(lines) ? lines : [])
    .map(line => ({
      speaker: String(line?.speaker || "").trim().slice(0, 30),
      ko: String(line?.ko || "").trim(),
      vi: String(line?.vi || "").trim()
    }))
    .filter(line => line.ko && line.vi)
    .slice(0, 16);
}

async function generatePracticeConversation() {
  const source = currentPracticeSource;
  if (!source) return showToast("Hãy chọn bài học trước");
  if (practiceGenerating) return showToast("⚠️ AI đang tạo hội thoại, hãy chờ xong đã");
  const apiKey = getAIKeyForCurrentProvider();
  if (!apiKey) return showToast("⚠️ " + getAIKeyErrorMessage());
  const button = document.getElementById("btnGeneratePractice");
  const status = document.getElementById("practiceStatus");
  const setStatus = text => {
    if (currentPracticeSource === source) status.textContent = text;
  };
  practiceGenerating = true;
  button.disabled = true;
  const startedAt = Date.now();
  let retryMessage = "";
  setStatus(`${getAIProviderLabel()} đang tạo hội thoại... Đã chờ 0 giây.`);
  const progressTimer = setInterval(() => {
    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    setStatus(retryMessage
      ? `${retryMessage} Đã chờ ${elapsedSeconds} giây.`
      : `${getAIProviderLabel()} đang tạo hội thoại... Đã chờ ${elapsedSeconds} giây.`);
  }, 5000);
  try {
    const rawText = await callGeminiText(apiKey, buildPracticePrompt(source), 4, (attempt, delayMs, provider) => {
      retryMessage = getAIRetryMessage(attempt, delayMs, provider);
      setStatus(retryMessage);
    }, undefined, { json: true });
    const lines = normalizePracticeLines(parseGeminiJson(rawText).lines);
    if (!lines.length) throw new Error("AI chưa tạo được câu luyện hợp lệ.");

    source.dialogue = lines;
    if (currentPracticeSource === source) {
      practiceLines = lines;
      renderPracticeDialogue();
    }
    clearInterval(progressTimer);
    setStatus(`${lines.length} lượt hội thoại đã sẵn sàng. Đang lưu vào Google Sheet...`);
    try {
      if (!firebaseAuth.currentUser) throw new Error("Chưa đăng nhập Google.");
      const idToken = await firebaseAuth.currentUser.getIdToken();
      const result = await callGAS({ mode: "saveSourceDialogue", idToken, sourceId: source.id, lines });
      if (!result.success) throw new Error(result.error || "Không lưu được hội thoại.");
      setStatus(`${lines.length} lượt hội thoại đã sẵn sàng và đã lưu cho lần sau.`);
    } catch (saveErr) {
      setStatus(`${lines.length} lượt hội thoại đã sẵn sàng nhưng chưa lưu được vào Google Sheet; lần sau mở lại sẽ phải tạo mới. Nếu vừa cập nhật code, hãy deploy lại Google Apps Script. Chi tiết: ${saveErr.message}`);
    }
  } catch (err) {
    setStatus(isTemporaryAIError(err)
      ? "AI đang quá tải hoặc phản hồi quá lâu. Chưa tạo được hội thoại; hãy thử lại sau. Chi tiết: " + err.message
      : "Không tạo được hội thoại: " + err.message);
  } finally {
    clearInterval(progressTimer);
    practiceGenerating = false;
    button.disabled = false;
  }
}

function getPracticeAnswerLabel() {
  return document.getElementById("practiceDirection").value === "vi-ko" ? "tiếng Hàn" : "tiếng Việt";
}

/** Hiện cả hội thoại theo ngôn ngữ đề bài; đáp án của từng câu ẩn cho tới khi chạm vào câu đó. */
function renderPracticeDialogue() {
  const list = document.getElementById("practiceDialogue");
  const direction = document.getElementById("practiceDirection").value;
  const revealAllButton = document.getElementById("btnRevealAllPractice");
  list.replaceChildren();
  listenIndex = -1;
  stopListening();
  renderListenPlayer();
  revealAllButton.dataset.revealed = "false";
  revealAllButton.textContent = `Hiện tất cả ${getPracticeAnswerLabel()}`;
  revealAllButton.disabled = !practiceLines.length;
  if (!practiceLines.length) {
    const empty = document.createElement("li");
    empty.className = "practice-empty hint-text";
    empty.textContent = "Chưa có hội thoại cho nguồn này.";
    list.appendChild(empty);
    return;
  }
  practiceLines.forEach(line => list.appendChild(renderPracticeLine(line, direction)));
}

function renderPracticeLine(line, direction) {
  const item = document.createElement("li");
  item.className = "practice-line";
  item.dataset.direction = direction;

  const main = document.createElement("button");
  main.type = "button";
  main.className = "practice-line-main";
  main.setAttribute("aria-expanded", "false");
  main.title = "Chạm để hiện hoặc ẩn đáp án";
  if (line.speaker) {
    const speaker = document.createElement("span");
    speaker.className = "practice-speaker";
    speaker.textContent = line.speaker;
    main.appendChild(speaker);
  }
  const promptText = document.createElement("span");
  promptText.className = "practice-prompt";
  promptText.lang = direction === "vi-ko" ? "vi" : "ko";
  promptText.textContent = direction === "vi-ko" ? line.vi : line.ko;
  const answer = document.createElement("span");
  answer.className = "practice-line-answer";
  answer.lang = direction === "vi-ko" ? "ko" : "vi";
  answer.textContent = direction === "vi-ko" ? line.ko : line.vi;
  answer.hidden = true;
  main.append(promptText, answer);
  main.addEventListener("click", () => setPracticeLineRevealed(item, answer.hidden));

  const speak = document.createElement("button");
  speak.type = "button";
  speak.className = "practice-speak";
  speak.textContent = "🔊";
  speak.title = "Nghe câu tiếng Hàn";
  speak.setAttribute("aria-label", "Nghe câu tiếng Hàn");
  speak.hidden = direction === "vi-ko";
  speak.addEventListener("click", () => speakKoreanText(line.ko));

  item.append(main, speak);
  return item;
}

function setPracticeLineRevealed(item, revealed) {
  item.classList.toggle("revealed", revealed);
  item.querySelector(".practice-line-answer").hidden = !revealed;
  item.querySelector(".practice-line-main").setAttribute("aria-expanded", String(revealed));
  if (item.dataset.direction === "vi-ko") item.querySelector(".practice-speak").hidden = !revealed;
}

function toggleRevealAllPractice() {
  const button = document.getElementById("btnRevealAllPractice");
  const reveal = button.dataset.revealed !== "true";
  document.querySelectorAll("#practiceDialogue .practice-line").forEach(item => setPracticeLineRevealed(item, reveal));
  button.dataset.revealed = String(reveal);
  button.textContent = `${reveal ? "Ẩn" : "Hiện"} tất cả ${getPracticeAnswerLabel()}`;
}

const KOREAN_VOICE_STORAGE_KEY = "koreanApp_koreanVoice";

function getKoreanVoices() {
  if (!window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices().filter(voice => /^ko([-_]|$)/i.test(voice.lang));
}

function loadSavedVoiceName() {
  try {
    return localStorage.getItem(KOREAN_VOICE_STORAGE_KEY) || "";
  } catch (err) {
    return "";
  }
}

function saveVoiceName(name) {
  try {
    if (name) localStorage.setItem(KOREAN_VOICE_STORAGE_KEY, name);
    else localStorage.removeItem(KOREAN_VOICE_STORAGE_KEY);
  } catch (err) {
    // Trình duyệt chặn lưu trữ: vẫn dùng được giọng đã chọn trong phiên này.
  }
}

/** Giọng nên dùng khi người dùng chưa chọn: giọng "Natural" (Edge) tự nhiên nhất, rồi tới Google, rồi giọng đầu tiên. */
function getDefaultKoreanVoice(voices) {
  return voices.find(voice => /natural/i.test(voice.name))
    || voices.find(voice => /google/i.test(voice.name))
    || voices[0] || null;
}

/** Giọng tiếng Hàn đang dùng: giọng người dùng đã chọn nếu trình duyệt còn giọng đó, nếu không thì giọng mặc định. */
function getKoreanVoice() {
  const voices = getKoreanVoices();
  const saved = loadSavedVoiceName();
  return (saved && voices.find(voice => voice.name === saved)) || getDefaultKoreanVoice(voices);
}

function getVoiceLabel(voice) {
  const name = voice.name.replace(/\s*-\s*Korean.*$/i, "");
  const tags = [];
  if (/natural/i.test(voice.name)) tags.push("tự nhiên");
  if (!voice.localService) tags.push("cần mạng");
  return tags.length ? `${name} (${tags.join(", ")})` : name;
}

function renderVoiceSelector() {
  const row = document.getElementById("practiceVoiceRow");
  const select = document.getElementById("practiceVoice");
  const voices = getKoreanVoices();
  row.hidden = !voices.length;
  if (!voices.length) return;
  const current = getKoreanVoice();
  select.replaceChildren();
  voices.forEach(voice => {
    const option = document.createElement("option");
    option.value = voice.name;
    option.textContent = getVoiceLabel(voice);
    option.selected = current && voice.name === current.name;
    select.appendChild(option);
  });
}

function speakKoreanText(text, options = {}) {
  if (!text || !window.speechSynthesis) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ko-KR";
  const voice = getKoreanVoice();
  if (voice) utterance.voice = voice;
  utterance.rate = options.rate || 1;
  if (options.onStart) utterance.onstart = options.onStart;
  if (options.onEnd) {
    utterance.onend = options.onEnd;
    utterance.onerror = options.onEnd;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

/* ---- Chế độ luyện nghe: không hiện chữ, nghe từng câu tiếng Hàn theo thứ tự ---- */
let listenIndex = -1;

function isListenMode() {
  return document.getElementById("practiceMode").value === "listen";
}

function stopListening() {
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  document.getElementById("btnListenPlay").classList.remove("speaking");
}

function applyPracticeMode() {
  const listen = isListenMode();
  stopListening();
  document.getElementById("practiceDirection").style.display = listen ? "none" : "";
  document.getElementById("practiceDialogue").style.display = listen ? "none" : "";
  document.getElementById("practiceReadActions").style.display = listen ? "none" : "";
  document.getElementById("practiceListen").hidden = !listen;
  document.getElementById("practiceHint").textContent = listen
    ? "Không hiện chữ. Bấm nghe để máy đọc câu đầu, rồi bấm “Câu tiếp” để nghe câu sau. Thử tự dịch trong đầu trước khi xem."
    : "Tạo một lần, hội thoại sẽ được lưu cùng bài học. Đọc từng câu rồi chạm để xem đáp án.";
  renderListenPlayer();
}

function renderListenPlayer() {
  const total = practiceLines.length;
  const progress = document.getElementById("practiceListenProgress");
  const speaker = document.getElementById("practiceListenSpeaker");
  const play = document.getElementById("btnListenPlay");
  const prev = document.getElementById("btnListenPrev");
  const next = document.getElementById("btnListenNext");
  const reveal = document.getElementById("btnListenReveal");
  const restart = document.getElementById("btnListenRestart");
  const answer = document.getElementById("practiceListenAnswer");
  const voiceHint = document.getElementById("practiceListenVoice");
  renderVoiceSelector();

  answer.hidden = true;
  reveal.textContent = "Xem câu này";
  if (!window.speechSynthesis) {
    voiceHint.textContent = "⚠️ Trình duyệt này không hỗ trợ đọc thành tiếng. Hãy thử Chrome.";
  } else if (!getKoreanVoice()) {
    voiceHint.textContent = "Nếu không nghe thấy tiếng, máy bạn có thể chưa cài giọng đọc tiếng Hàn. Chrome trên máy tính thường có sẵn giọng Google tiếng Hàn.";
  } else if (!getKoreanVoices().some(voice => /natural/i.test(voice.name))) {
    voiceHint.textContent = "Mẹo: mở app bằng Microsoft Edge để có thêm giọng tiếng Hàn tự nhiên như SunHi, InJoon.";
  } else {
    voiceHint.textContent = "";
  }

  if (!total) {
    progress.textContent = "Chưa có hội thoại. Bấm “Tạo hội thoại” trước.";
    speaker.textContent = "";
    [play, prev, next, reveal, restart].forEach(button => { button.disabled = true; });
    play.textContent = "▶ Bắt đầu nghe";
    return;
  }

  const started = listenIndex >= 0;
  progress.textContent = started ? `Câu ${listenIndex + 1} / ${total}` : `${total} câu · sẵn sàng`;
  const line = started ? practiceLines[listenIndex] : null;
  speaker.textContent = line && line.speaker ? `Người nói: ${line.speaker}` : "";
  play.disabled = false;
  play.textContent = started ? "🔁 Nghe lại câu này" : "▶ Bắt đầu nghe";
  prev.disabled = listenIndex <= 0;
  next.disabled = !started || listenIndex >= total - 1;
  reveal.disabled = !started;
  restart.disabled = !started;
  if (started && listenIndex === total - 1) progress.textContent += " · câu cuối";
}

function playListenLine(index) {
  if (!practiceLines.length) return;
  listenIndex = Math.max(0, Math.min(index, practiceLines.length - 1));
  renderListenPlayer();
  const play = document.getElementById("btnListenPlay");
  const line = practiceLines[listenIndex];
  const spoke = speakKoreanText(line.ko, {
    rate: document.getElementById("practiceListenSlow").checked ? 0.7 : 1,
    onStart: () => play.classList.add("speaking"),
    onEnd: () => play.classList.remove("speaking")
  });
  if (!spoke) showToast("⚠️ Trình duyệt không hỗ trợ đọc thành tiếng");
}

function toggleListenReveal() {
  const line = practiceLines[listenIndex];
  if (!line) return;
  const answer = document.getElementById("practiceListenAnswer");
  answer.hidden = !answer.hidden;
  document.getElementById("practiceListenKo").textContent = line.ko;
  document.getElementById("practiceListenVi").textContent = line.vi;
  document.getElementById("btnListenReveal").textContent = answer.hidden ? "Xem câu này" : "Ẩn câu này";
}

function initListenMode() {
  document.getElementById("practiceMode").addEventListener("change", applyPracticeMode);
  document.getElementById("btnListenPlay").addEventListener("click", () => playListenLine(listenIndex < 0 ? 0 : listenIndex));
  document.getElementById("btnListenNext").addEventListener("click", () => playListenLine(listenIndex + 1));
  document.getElementById("btnListenPrev").addEventListener("click", () => playListenLine(listenIndex - 1));
  document.getElementById("btnListenRestart").addEventListener("click", () => playListenLine(0));
  document.getElementById("btnListenReveal").addEventListener("click", toggleListenReveal);
  document.getElementById("practiceVoice").addEventListener("change", event => {
    saveVoiceName(event.target.value);
    speakKoreanText("안녕하세요. 이 목소리로 읽어 드릴게요.", {
      rate: document.getElementById("practiceListenSlow").checked ? 0.7 : 1
    });
  });
  document.getElementById("btnVoicePreview").addEventListener("click", () => {
    const line = practiceLines[listenIndex] || practiceLines[0];
    speakKoreanText(line ? line.ko : "안녕하세요. 만나서 반갑습니다.", {
      rate: document.getElementById("practiceListenSlow").checked ? 0.7 : 1
    });
  });
  if (window.speechSynthesis) {
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      if (isListenMode()) renderListenPlayer();
    });
  }
  applyPracticeMode();
}

/**
 * Quét toàn bộ deck cá nhân đang có, tìm câu ví dụ nào bị thiếu/sai `blankWord`
 * (không tìm thấy đúng cụm chữ trong câu — ví dụ do được tạo trước khi field này
 * tồn tại), dùng AI dò lại đúng dạng chữ đã xuất hiện trong câu đó rồi lưu lại.
 * An toàn để chạy lại nhiều lần: câu đã có blankWord hợp lệ sẽ được bỏ qua.
 * Đây là cơ chế chung để "vá" dữ liệu cũ mỗi khi cách lưu 1 field nào đó đổi,
 * không cần người dùng vào từng thẻ sửa tay.
 */
async function handleRepairBlankWords() {
  const apiKey = getAIKeyForCurrentProvider();
  if (!apiKey) {
    showToast("⚠️ " + getAIKeyErrorMessage());
    return;
  }
  if (!firebaseAuth.currentUser) {
    showToast("⚠️ Cần đăng nhập Google trước");
    return;
  }

  const btn = document.getElementById("btnRepairBlankWords");
  const statusEl = document.getElementById("repairStatusText");
  btn.disabled = true;

  await fetchPersonalDecks(); // đảm bảo đang xét đúng dữ liệu mới nhất trên Sheet

  let checked = 0, fixed = 0, failed = 0;

  for (const deck of personalDecks) {
    for (const card of deck.cards) {
      const examples = getCardExamples(card);
      let changed = false;

      for (const ex of examples) {
        if (!ex.example) continue;
        if (ex.blankWord && ex.example.includes(ex.blankWord)) continue; // đã đúng, bỏ qua

        checked++;
        statusEl.textContent = `Đang kiểm tra... (${checked} câu, đã vá ${fixed})`;
        try {
          const detected = await detectBlankWordForExample(apiKey, card.kr, ex.example);
          if (detected && ex.example.includes(detected)) {
            ex.blankWord = detected;
            changed = true;
            fixed++;
          } else {
            failed++;
          }
        } catch (err) {
          failed++;
        }
      }

      if (changed) {
        await updateCardInDeck(deck.id, card.id, { kr: card.kr, vi: card.vi, romaja: card.romaja, examples });
      }
    }
  }

  btn.disabled = false;
  statusEl.textContent = checked === 0
    ? "✓ Không có câu ví dụ nào cần vá — dữ liệu đã ổn."
    : `✓ Đã kiểm tra ${checked} câu, vá được ${fixed}, không xác định được ${failed}.`;
  renderDeckGrid();
}

/**
 * AI xác định đúng cụm chữ mà 1 từ tiếng Hàn đã xuất hiện trong 1 câu CÓ SẴN
 * (khác aiGenerateExampleSentences: không tạo câu mới, chỉ dò lại câu đã có).
 * @returns {Promise<string>} chuỗi rỗng nếu AI không xác định được
 */
async function detectBlankWordForExample(apiKey, krWord, exampleSentence) {
  const prompt = `Cho câu tiếng Hàn sau: "${exampleSentence}".
Từ gốc (dạng từ điển) là "${krWord}". Từ này xuất hiện trong câu ở dạng chia nào?
Trả lời CHÍNH XÁC đúng cụm chữ liên tục đã xuất hiện trong câu trên (copy nguyên văn từ câu, không thêm giải thích, không thêm dấu câu thừa).`;

  const rawText = await callGeminiText(apiKey, prompt);
  return rawText.trim();
}

async function showDeckListView() {
  editingDeckId = null;
  document.getElementById("deckListView").style.display = "block";
  document.getElementById("deckDetailView").style.display = "none";

  if (!decksLoaded || firebaseAuth.currentUser) {
    // Tải lại mỗi lần vào tab để phản ánh đúng trạng thái đăng nhập hiện tại.
    document.getElementById("deckGrid").innerHTML = `<p style="color:var(--color-text-soft); font-size:14px;">Đang tải deck...</p>`;
    await fetchPersonalDecks();
  }
  renderDeckGrid();
}

function renderDeckGrid() {
  const grid = document.getElementById("deckGrid");
  const loginPrompt = document.getElementById("libraryLoginPrompt");
  const personalSection = document.getElementById("personalDecksSection");
  const isLoggedIn = !!firebaseAuth.currentUser;

  loginPrompt.style.display = isLoggedIn ? "none" : "block";
  personalSection.style.display = isLoggedIn ? "block" : "none";

  grid.innerHTML = "";

  getAllDecks().filter(deck => !deck.sourceId || deck.isBasic).forEach(deck => {
    const tile = document.createElement("div");
    tile.className = "deck-tile";
    tile.innerHTML = `
      <div class="deck-tile-name">${deck.isBasic ? "📖" : "📁"} ${escapeHtml(deck.name)}</div>
      <div class="deck-tile-count">${deck.cards.length} thẻ</div>
      <div class="deck-tile-actions"></div>
    `;

    const actionsEl = tile.querySelector(".deck-tile-actions");

    if (!deck.isBasic) {
      const manageBtn = document.createElement("button");
      manageBtn.className = "btn btn-secondary btn-sm";
      manageBtn.textContent = "Quản lý";
      manageBtn.addEventListener("click", () => openDeckDetail(deck.id));
      actionsEl.appendChild(manageBtn);

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "btn btn-tertiary btn-sm";
      deleteBtn.textContent = "Xoá";
      deleteBtn.addEventListener("click", async () => {
        if (!confirm(`Xoá deck "${deck.name}" và toàn bộ thẻ trong đó?`)) return;
        await deletePersonalDeck(deck.id);
        showToast(`Đã xoá deck "${deck.name}"`);
        renderDeckGrid();
      });
      actionsEl.appendChild(deleteBtn);
    }

    grid.appendChild(tile);
  });

  if (isLoggedIn) {
    const addTile = document.createElement("div");
    addTile.className = "deck-tile deck-tile-add";
    addTile.innerHTML = `<div class="deck-tile-add-icon">+</div><div>Deck mới ở form trên</div>`;
    grid.appendChild(addTile);
  }
}

/** Đổi deck đang học, gọi khi người dùng chọn 1 deck khác ở dropdown trong tab Flashcard. */
function changeActiveDeck(deckId) {
  if (deckId === activeDeckId) return;
  activeDeckId = deckId;
  saveActiveDeckId(deckId);
  refreshFlashQueue();
}

/** Render lại dropdown chọn deck ở tab Flashcard, phản ánh đúng danh sách deck hiện có. */
function renderDeckSelector() {
  const select = document.getElementById("flashDeckSelector");
  if (!select) return;

  select.innerHTML = "";
  getAllDecks().forEach(deck => {
    const option = document.createElement("option");
    option.value = deck.id;
    option.textContent = `${deck.isBasic ? "📖" : "📁"} ${deck.name} (${deck.cards.length} thẻ)`;
    select.appendChild(option);
  });

  select.value = getActiveDeck().id;
}

function openDeckDetail(deckId) {
  editingDeckId = deckId;
  editingCardId = null;
  const deck = getDeckById(deckId);
  if (!deck) return;

  document.getElementById("deckListView").style.display = "none";
  document.getElementById("deckDetailView").style.display = "block";
  document.getElementById("deckDetailTitle").textContent = `📁 ${deck.name}`;
  resetCardForm();
  renderDeckCardList();
}

function resetCardForm() {
  editingCardId = null;
  lastAiFilledKr = "";
  document.getElementById("cardFormKr").value = "";
  document.getElementById("cardFormRomaja").value = "";
  document.getElementById("cardFormVi").value = "";
  document.getElementById("cardFormAiStatus").textContent = `Ngừng gõ 1 chút, ${getAIProviderLabel()} sẽ tự điền phiên âm + nghĩa tiếng Việt (cần lưu key cho provider đang chọn trong tab Tôi).`;
  renderExampleSlots([]);
  document.getElementById("btnSaveCard").textContent = "Thêm thẻ";
}

/* --------------------------------------------------------------------------
   8c. AI HỖ TRỢ TẠO THẺ: tự điền phiên âm/nghĩa khi ngừng gõ từ Hàn,
   và tạo câu ví dụ theo từng slot khi bấm nút (tối đa 5 slot/thẻ).
   -------------------------------------------------------------------------- */
const MAX_EXAMPLES_PER_CARD = 5;
let aiFillDebounceTimer = null;
let lastAiFilledKr = "";

function setupAiAutoFill() {
  document.getElementById("cardFormKr").addEventListener("input", () => {
    clearTimeout(aiFillDebounceTimer);
    aiFillDebounceTimer = setTimeout(triggerAiAutoFill, 900);
  });
}

async function triggerAiAutoFill() {
  const kr = document.getElementById("cardFormKr").value.trim();
  const statusEl = document.getElementById("cardFormAiStatus");
  if (!kr || kr === lastAiFilledKr) return;

  const apiKey = getAIKeyForCurrentProvider();
  if (!apiKey) return; // im lặng bỏ qua nếu chưa có key, hint text đã giải thích sẵn

  lastAiFilledKr = kr;
  statusEl.textContent = "🤖 AI đang điền phiên âm + nghĩa...";
  try {
    const info = await aiFillWordInfo(apiKey, kr);
    if (document.getElementById("cardFormKr").value.trim() !== kr) return; // từ đã đổi trong lúc chờ
    if (info.romaja) document.getElementById("cardFormRomaja").value = info.romaja;
    if (info.vi) document.getElementById("cardFormVi").value = info.vi;
    statusEl.textContent = "✓ AI đã điền — bạn có thể sửa lại nếu cần.";
  } catch (err) {
    statusEl.textContent = "⚠️ AI điền thất bại: " + err.message;
  }
}

function renderExampleSlots(existingExamples) {
  const container = document.getElementById("exampleSlotsContainer");
  container.innerHTML = "";

  for (let i = 0; i < MAX_EXAMPLES_PER_CARD; i++) {
    const existing = existingExamples[i] || { example: "", exampleVi: "", blankWord: "" };
    const slot = document.createElement("div");
    slot.className = "example-slot";
    slot.innerHTML = `
      <div class="example-slot-header">
        <span class="example-slot-label">Câu ví dụ ${i + 1}</span>
      </div>
      <textarea class="input-field example-kr-input" rows="2" placeholder="Câu tiếng Hàn..."></textarea>
      <input type="text" class="input-field example-blank-input" placeholder="Từ cần khuyết trong câu này (để trống = giống từ Hàn ở trên)">
      <textarea class="input-field example-vi-input" rows="2" placeholder="Dịch tiếng Việt..."></textarea>
    `;

    slot.querySelector(".example-kr-input").value = existing.example;
    slot.querySelector(".example-blank-input").value = existing.blankWord || "";
    slot.querySelector(".example-vi-input").value = existing.exampleVi;

    container.appendChild(slot);
  }
}

async function handleGenerateAllExamples() {
  const kr = document.getElementById("cardFormKr").value.trim();
  if (!kr) {
    showToast("⚠️ Nhập từ tiếng Hàn trước khi tạo câu ví dụ");
    return;
  }
  const apiKey = getAIKeyForCurrentProvider();
  if (!apiKey) {
    showToast("⚠️ " + getAIKeyErrorMessage());
    return;
  }

  const genBtn = document.getElementById("btnGenerateAllExamples");
  genBtn.disabled = true;
  genBtn.textContent = "Đang tạo 5 câu...";
  const statusEl = document.getElementById("generateExamplesStatus");
  statusEl.className = "hint-text";
  const startedAt = Date.now();
  let retryMessage = "";
  statusEl.textContent = `🤖 ${getAIProviderLabel()} đang tạo 5 câu... Đã chờ 0 giây.`;
  const progressTimer = setInterval(() => {
    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    statusEl.textContent = `${retryMessage || `🤖 ${getAIProviderLabel()} đang tạo 5 câu...`} Đã chờ ${elapsedSeconds} giây.`;
  }, 5000);

  try {
    const results = await aiGenerateExampleSentences(apiKey, kr, MAX_EXAMPLES_PER_CARD, (attempt, delayMs, provider) => {
      retryMessage = getAIRetryMessage(attempt, delayMs, provider);
      statusEl.textContent = retryMessage;
    });
    if (results.length === 0) {
      const msg = "⚠️ AI không trả về câu ví dụ hợp lệ (có thể do sai định dạng hoặc từ trong câu không khớp) — thử bấm lại. Xem Console (F12) để đọc nguyên văn phản hồi của AI.";
      showToast("⚠️ AI không trả về câu ví dụ hợp lệ, thử bấm lại");
      statusEl.textContent = msg;
      statusEl.className = "hint-text status-error-text";
      console.warn("[handleGenerateAllExamples] AI trả về 0 câu hợp lệ. Kiểm tra log '[aiGenerateExampleSentences]' phía trên để xem raw text AI trả về.");
      return;
    }
    const slots = document.querySelectorAll("#exampleSlotsContainer .example-slot");
    slots.forEach((slot, i) => {
      slot.querySelector(".example-kr-input").value = results[i] ? results[i].example : "";
      slot.querySelector(".example-blank-input").value = results[i] ? results[i].blankWord : "";
      slot.querySelector(".example-vi-input").value = results[i] ? results[i].exampleVi : "";
    });
    showToast(`✓ Đã tạo ${results.length} câu ví dụ`);
    statusEl.textContent = `✓ Đã tạo ${results.length}/${MAX_EXAMPLES_PER_CARD} câu ví dụ.`;
  } catch (err) {
    console.error("[handleGenerateAllExamples] Lỗi khi gọi AI tạo câu ví dụ:", err);
    showToast("⚠️ Lỗi tạo câu ví dụ, xem chi tiết bên dưới nút");
    const recoveryHint = getAISettings().provider === "gemini"
      ? "Chọn Gemini (Poe dự phòng) trong tab Tôi nếu đã có Poe API Key."
      : "Kiểm tra provider và API key trong tab Tôi.";
    statusEl.textContent = isTemporaryAIError(err)
      ? `⚠️ AI vẫn đang quá tải hoặc phản hồi quá lâu sau khi đã thử lại. ${recoveryHint} Chi tiết: ${err.message}`
      : "⚠️ Lỗi: " + err.message + " — xem thêm chi tiết trong Console (F12 → tab Console).";
    statusEl.className = "hint-text status-error-text";
  } finally {
    clearInterval(progressTimer);
    genBtn.disabled = false;
    genBtn.textContent = "✨ Tạo 5 câu bằng AI";
  }
}

function collectExamplesFromForm() {
  const kr = document.getElementById("cardFormKr").value.trim();
  const examples = [];
  document.querySelectorAll("#exampleSlotsContainer .example-slot").forEach(slot => {
    const example = slot.querySelector(".example-kr-input").value.trim();
    const exampleVi = slot.querySelector(".example-vi-input").value.trim();
    const blankWord = slot.querySelector(".example-blank-input").value.trim() || kr;
    if (example) examples.push({ example, exampleVi, blankWord });
  });
  return examples;
}

async function handleSaveCard() {
  const kr = document.getElementById("cardFormKr").value.trim();
  const vi = document.getElementById("cardFormVi").value.trim();
  const romaja = document.getElementById("cardFormRomaja").value.trim();
  const examples = collectExamplesFromForm();

  if (!kr || !vi) {
    showToast("⚠️ Vui lòng nhập ít nhất Từ tiếng Hàn và Nghĩa tiếng Việt");
    return;
  }

  const cardData = { kr, vi, romaja, examples };
  const saveBtn = document.getElementById("btnSaveCard");
  saveBtn.disabled = true;

  if (editingCardId !== null) {
    await updateCardInDeck(editingDeckId, editingCardId, cardData);
    showToast("✓ Đã cập nhật thẻ");
  } else {
    await addCardToDeck(editingDeckId, cardData);
    showToast("✓ Đã thêm thẻ mới");
  }

  saveBtn.disabled = false;
  resetCardForm();
  renderDeckCardList();
}

function renderDeckCardList() {
  const listEl = document.getElementById("deckCardList");
  listEl.innerHTML = "";

  const deck = getDeckById(editingDeckId);
  if (!deck || deck.cards.length === 0) {
    listEl.innerHTML = `<p style="color:var(--color-text-soft); font-size:14px;">Deck này chưa có thẻ nào.</p>`;
    return;
  }

  deck.cards.forEach(card => {
    const exampleCount = getCardExamples(card).length;
    const item = document.createElement("div");
    item.className = "deck-card-item";
    item.innerHTML = `
      <div class="deck-card-item-main">
        <div class="deck-card-item-kr-row">
          <span class="deck-card-item-kr">${escapeHtml(card.kr)}</span>
          ${card.romaja ? `<span class="deck-card-item-romaja">${escapeHtml(card.romaja)}</span>` : ""}
        </div>
        <div class="deck-card-item-vi">${escapeHtml(card.vi)}</div>
        ${exampleCount > 0 ? `<div class="deck-card-item-example-count">📝 ${exampleCount} câu ví dụ</div>` : ""}
      </div>
      <div class="deck-card-item-actions"></div>
    `;

    const actionsEl = item.querySelector(".deck-card-item-actions");

    const editBtn = document.createElement("button");
    editBtn.className = "btn btn-secondary btn-sm";
    editBtn.textContent = "Sửa";
    editBtn.addEventListener("click", () => {
      editingCardId = card.id;
      lastAiFilledKr = card.kr; // tránh AI tự điền lại đè lên dữ liệu đã có khi mở sửa
      document.getElementById("cardFormKr").value = card.kr;
      document.getElementById("cardFormRomaja").value = card.romaja || "";
      document.getElementById("cardFormVi").value = card.vi;
      document.getElementById("cardFormAiStatus").textContent = "Sửa từ tiếng Hàn nếu muốn AI điền lại phiên âm/nghĩa.";
      renderExampleSlots(getCardExamples(card));
      document.getElementById("btnSaveCard").textContent = "Cập nhật thẻ";
    });
    actionsEl.appendChild(editBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn btn-tertiary btn-sm";
    deleteBtn.textContent = "Xoá";
    deleteBtn.addEventListener("click", async () => {
      if (!confirm(`Xoá thẻ "${card.kr}"?`)) return;
      await deleteCardFromDeck(editingDeckId, card.id);
      if (editingCardId === card.id) resetCardForm();
      renderDeckCardList();
    });
    actionsEl.appendChild(deleteBtn);

    listEl.appendChild(item);
  });
}

/* --------------------------------------------------------------------------
   9. GỌI API GEMINI ĐỂ CHẤM ĐIỂM BẢN DỊCH
   -------------------------------------------------------------------------- */
async function handleGradeTranslation() {
  const apiKey = getAIKeyForCurrentProvider();
  const userTranslation = document.getElementById("userTranslation").value.trim();
  const resultBox = document.getElementById("aiResult");
  const gradeBtn = document.getElementById("btnGrade");
  const gradeBtnText = document.getElementById("gradeBtnText");

  if (!apiKey) {
    showToast("⚠️ " + getAIKeyErrorMessage());
    return;
  }
  if (!userTranslation) {
    showToast("⚠️ Vui lòng nhập bản dịch của bạn");
    return;
  }
  if (!currentSampleSentence) {
    showToast("⚠️ Chưa có câu ví dụ để chấm điểm");
    return;
  }

  gradeBtn.disabled = true;
  gradeBtnText.textContent = "Đang chấm điểm...";

  try {
    const feedback = await callGeminiGrading(
      apiKey,
      currentSampleSentence.example,
      userTranslation
    );

    resultBox.style.display = "block";
    document.getElementById("aiScoreBadge").textContent = feedback.score !== null ? `${feedback.score}/10` : "N/A";
    document.getElementById("aiResultText").textContent = feedback.text;

    if (isBasicDeckCard(currentSampleSentence.id)) {
      sendProgressToGAS(currentSampleSentence.id, "ai_grading", feedback.score);
    }
  } catch (err) {
    console.error("Lỗi khi gọi Gemini API:", err);
    resultBox.style.display = "block";
    document.getElementById("aiScoreBadge").textContent = "Lỗi";
    document.getElementById("aiResultText").textContent =
      "Đã xảy ra lỗi khi kết nối với Gemini API. Vui lòng kiểm tra lại API Key hoặc kết nối mạng.\n\nChi tiết: " + err.message;
  } finally {
    gradeBtn.disabled = false;
    gradeBtnText.textContent = "✨ Chấm điểm bằng AI";
  }
}

/**
 * Gọi Gemini API (generateContent) để chấm điểm bản dịch của người dùng.
 * @param {string} apiKey - Gemini API Key do người dùng cung cấp.
 * @param {string} koreanSentence - Câu gốc tiếng Hàn.
 * @param {string} userTranslation - Bản dịch tiếng Việt của người dùng.
 * @returns {Promise<{score: number|null, text: string}>}
 */
async function callGeminiGrading(apiKey, koreanSentence, userTranslation) {
  const prompt = `Bạn là giáo viên tiếng Hàn. Câu tiếng Hàn gốc là: "${koreanSentence}".
Học viên đã dịch câu này sang tiếng Việt như sau: "${userTranslation}".

Hãy chấm điểm bản dịch trên thang điểm từ 0 đến 10 dựa trên độ chính xác về nghĩa và ngữ pháp.
Trả lời CHÍNH XÁC theo định dạng sau, không thêm bất kỳ nội dung nào khác:
Điểm: <số điểm>
Nhận xét: <nhận xét ngắn gọn 2-3 câu bằng tiếng Việt, chỉ ra điểm đúng/sai và gợi ý cải thiện>`;

  const rawText = await callGeminiText(apiKey, prompt);
  const scoreMatch = rawText.match(/Điểm:\s*(\d+(\.\d+)?)/i);
  const commentMatch = rawText.match(/Nhận xét:\s*([\s\S]*)/i);

  return {
    score: scoreMatch ? parseFloat(scoreMatch[1]) : null,
    text: commentMatch ? commentMatch[1].trim() : rawText.trim()
  };
}

/**
 * Gọi Gemini API (generateContent), trả về text thô. Dùng chung cho mọi tính năng AI trong app.
 * Tự động thử lại (tối đa 4 lần, chờ tăng dần và tối đa 15s) khi gặp lỗi 503 "model đang quá tải" —
 * đây là lỗi tạm thời từ phía Google (model UNAVAILABLE do spike nhu cầu), thường tự hết
 * sau vài giây, không phải lỗi do API Key hay code sai.
 */
function isTemporaryAIError(error) {
  return /HTTP (429|502|503|529)|UNAVAILABLE|overload|timeout|timed out|không phản hồi|vượt quá thời gian/i.test(error.message || "");
}

/**
 * Danh sách model Gemini thử lần lượt. Lỗi 503 nghĩa là RIÊNG model đó đang quá tải phía Google,
 * nên khi gặp lỗi tạm thời app chuyển ngay sang model kế tiếp (cùng API key) thay vì chờ rồi gọi lại
 * đúng model đang quá tải. Model không dùng được với key (404) cũng được bỏ qua để thử model sau.
 */
const GEMINI_MODELS = ["gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest"];

async function callGeminiText(apiKey, prompt, retriesLeft = 4, onRetry = null, deadline = Date.now() + 720000, options = {}) {
  const settings = getAISettings();
  if (settings.provider === "poe") {
    return callPoeText(settings.poeKey, settings.poeModel, prompt, onRetry, deadline);
  }

  if (settings.provider === "gemini-poe-fallback") {
    if (!settings.poeKey) throw new Error("Chế độ dự phòng cần Poe API Key. Hãy lưu key trong tab Tôi.");
    try {
      return await callGeminiProviderText(
        settings.geminiKey,
        prompt,
        4,
        onRetry,
        Math.min(deadline, Date.now() + 90000),
        options
      );
    } catch (err) {
      if (!isTemporaryAIError(err)) throw err;
      if (onRetry) onRetry(1, 0, "poe-fallback");
      return callPoeText(settings.poeKey, settings.poeModel, prompt, onRetry, deadline);
    }
  }

  return callGeminiProviderText(apiKey, prompt, retriesLeft, onRetry, deadline, options);
}

/**
 * Mỗi vòng thử lần lượt các model trong GEMINI_MODELS. Chỉ khi mọi model đều quá tải mới chờ
 * (2s, 4s, 8s, tối đa 15s) rồi bắt đầu vòng mới, tối đa `retriesLeft` vòng thêm.
 */
async function callGeminiProviderText(apiKey, prompt, retriesLeft, onRetry, deadline, options = {}) {
  let lastError = null;
  for (let round = 0; round <= retriesLeft; round++) {
    for (let index = 0; index < GEMINI_MODELS.length; index++) {
      const model = GEMINI_MODELS[index];
      try {
        return await requestGeminiModel(apiKey, model, prompt, deadline, options);
      } catch (err) {
        lastError = err;
        const modelUnavailable = err.status === 404;
        if (!modelUnavailable && !isTemporaryAIError(err)) throw err;
        const nextModel = GEMINI_MODELS[index + 1];
        if (nextModel) {
          console.warn(`[Gemini] ${model} lỗi (${err.message.slice(0, 120)}), chuyển sang ${nextModel}...`);
          if (onRetry && !modelUnavailable) onRetry(round + 1, 0, `gemini-model:${nextModel}`);
        }
      }
    }

    if (round === retriesLeft) break;
    const attempt = round + 1;
    const delayMs = Math.min(15000, 2000 * (2 ** round));
    if (Date.now() + delayMs >= deadline) break;
    console.warn(`[Gemini] Mọi model đều bận, thử lại vòng ${attempt} sau ${delayMs}ms...`);
    if (onRetry) onRetry(attempt, delayMs, "gemini");
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  throw lastError || new Error("Gemini vượt quá thời gian chờ tối đa.");
}

async function requestGeminiModel(apiKey, model, prompt, deadline, options = {}) {
  const remainingMs = deadline - Date.now();
  if (remainingMs <= 0) throw new Error("Gemini vượt quá thời gian chờ tối đa.");
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = { contents: [{ parts: [{ text: prompt }] }] };
  if (options.json) body.generationConfig = { responseMimeType: "application/json" };

  const response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }, Math.min(720000, remainingMs), `Gemini (${model})`);

  if (!response.ok) {
    const errText = await response.text();
    const error = new Error(`HTTP ${response.status} (${model}) - ${errText}`);
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("");
  if (!text) {
    const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || "không rõ lý do";
    throw new Error(`Gemini (${model}) không trả về nội dung (${reason}).`);
  }
  return text;
}

async function callPoeText(apiKey, model, prompt, onRetry = null, deadline = Date.now() + 720000, retriesLeft = 4) {
  if (!apiKey) throw new Error("Chưa lưu Poe API Key trong tab Tôi.");
  const endpoint = "https://api.poe.com/v1/chat/completions";
  const remainingMs = deadline - Date.now();
  if (remainingMs <= 0) throw new Error("Poe vượt quá thời gian chờ tối đa 12 phút.");

  const response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 8000
    })
  }, Math.min(720000, remainingMs), "Poe");

  if (!response.ok) {
    const errText = await response.text();
    if ([429, 502, 503, 529].includes(response.status) && retriesLeft > 0) {
      const attempt = 5 - retriesLeft;
      const delayMs = Math.min(15000, 2000 * (2 ** (attempt - 1)));
      if (Date.now() + delayMs >= deadline) {
        throw new Error("Poe tiếp tục quá tải và đã chạm giới hạn chờ 12 phút.");
      }
      if (onRetry) onRetry(attempt, delayMs, "poe");
      await new Promise(resolve => setTimeout(resolve, delayMs));
      return callPoeText(apiKey, model, prompt, onRetry, deadline, retriesLeft - 1);
    }
    throw new Error(`Poe HTTP ${response.status} - ${errText}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map(part => typeof part === "string" ? part : part.text || "").join("");
  }
  return "Không nhận được phản hồi hợp lệ từ Poe API.";
}

/**
 * AI điền phiên âm (romaja) + nghĩa tiếng Việt cho 1 từ tiếng Hàn.
 * @returns {Promise<{romaja: string, vi: string}>}
 */
async function aiFillWordInfo(apiKey, krWord) {
  const prompt = `Từ tiếng Hàn: "${krWord}".
Trả lời CHÍNH XÁC theo định dạng sau, không thêm nội dung nào khác:
Phiên âm: <romaja của từ này>
Nghĩa: <nghĩa tiếng Việt ngắn gọn, có thể ghi vài nghĩa cách nhau bằng dấu / nếu từ có nhiều nghĩa>`;

  const rawText = await callGeminiText(apiKey, prompt);
  const romajaMatch = rawText.match(/Phiên âm:\s*(.+)/i);
  const meaningMatch = rawText.match(/Nghĩa:\s*([\s\S]*)/i);

  return {
    romaja: romajaMatch ? romajaMatch[1].trim() : "",
    vi: meaningMatch ? meaningMatch[1].trim() : ""
  };
}

/**
 * AI tạo cùng lúc N câu ví dụ tiếng Hàn (kèm dịch tiếng Việt) có chứa từ đã cho.
 * Gọi 1 lần duy nhất (không phải N lần riêng) để AI có ngữ cảnh tạo ra các câu
 * thực sự khác chủ đề/độ dài nhau, tránh tình trạng mỗi câu sinh riêng lẻ lại
 * xoay quanh cùng 1 chủ đề mặc định.
 *
 * Mỗi câu cũng yêu cầu AI trả về đúng "dạng chữ" của từ khi nó xuất hiện trong
 * câu đó (blankWord) — vì tiếng Hàn chia động từ/tính từ theo ngữ cảnh, dạng gốc
 * (krWord) hầu như không xuất hiện y nguyên trong câu tự nhiên. Nếu chỉ khuyết
 * đúng dạng gốc, tab "Điền từ" sẽ không tìm thấy chữ để tạo chỗ trống.
 * @returns {Promise<Array<{example: string, exampleVi: string, blankWord: string}>>}
 */
async function aiGenerateExampleSentences(apiKey, krWord, count, onRetry = null) {
  const writtenCount = Math.round(count * 0.6); // vd count=5 -> 3 câu 문어체
  const spokenCount = count - writtenCount;      //              -> 2 câu 구어체

  const prompt = `Viết ${count} câu ví dụ tiếng Hàn khác nhau, mỗi câu đều có chứa từ "${krWord}" (ở dạng đã chia phù hợp ngữ cảnh câu, không cần giữ nguyên dạng gốc).
Yêu cầu bắt buộc:
- ${count} câu phải thuộc ${count} chủ đề/tình huống khác nhau (ví dụ: đời thường, công việc, học tập, du lịch, tình cảm, tin tức, trò chuyện bạn bè...) — không để 2 câu cùng chủ đề.
- Nội dung câu nên thiên về đời sống thường ngày và cách dùng thực tế (실무) mà người Hàn thực sự dùng trong công việc/cuộc sống hàng ngày — tránh câu mang tính học thuật, giáo trình, gượng gạo không tự nhiên.
- Trong ${count} câu: khoảng ${writtenCount} câu viết theo văn phong **문어체** (trang trọng/văn viết, kết thúc bằng "-다") và ${spokenCount} câu theo văn phong **구어체** (khẩu ngữ/giao tiếp đời thường, dùng "-아요/어요", "-죠", "-네요"...) — để đa dạng cách diễn đạt.
- Độ dài đa dạng: có câu ngắn, có câu trung bình, có câu dài — không để các câu dài ngắn giống nhau.
- Mỗi câu kèm bản dịch tiếng Việt tương ứng.
- Với mỗi câu, ghi rõ ĐÚNG NGUYÊN VĂN cụm chữ của từ "${krWord}" như nó xuất hiện trong câu đó (ví dụ nếu câu chia thành "회자되었습니다" thì ghi đúng "회자되었습니다", không ghi lại dạng gốc).

Trả lời CHÍNH XÁC theo định dạng sau (đánh số từ 1 đến ${count}), không thêm nội dung nào khác:
1. Câu: <câu tiếng Hàn>
Từ trong câu: <đúng cụm chữ của từ như xuất hiện trong câu này>
Dịch: <bản dịch tiếng Việt>
2. Câu: <câu tiếng Hàn>
Từ trong câu: <đúng cụm chữ của từ như xuất hiện trong câu này>
Dịch: <bản dịch tiếng Việt>
(tiếp tục đến hết ${count} câu theo đúng mẫu trên)`;

  const rawText = await callGeminiText(apiKey, prompt, 4, onRetry);
  console.log("[aiGenerateExampleSentences] Raw text AI trả về:\n" + rawText);

  const results = [];
  const skipped = [];
  const blockRegex = /\d+\.\s*Câu:\s*(.+?)\s*[\r\n]+\s*Từ trong câu:\s*(.+?)\s*[\r\n]+\s*Dịch:\s*(.+?)(?=[\r\n]+\s*\d+\.\s*Câu:|$)/gs;
  let match;
  while ((match = blockRegex.exec(rawText)) !== null) {
    const example = match[1].trim();
    const blankWord = match[2].trim();
    // Phòng trường hợp AI vẫn lỡ ghi sai/không khớp câu — bỏ qua để không tạo ra
    // câu không thể khuyết được, thay vì âm thầm lưu 1 blankWord vô nghĩa.
    if (!example.includes(blankWord)) {
      skipped.push({ example, blankWord });
      continue;
    }
    results.push({ example, exampleVi: match[3].trim(), blankWord });
  }

  if (skipped.length > 0) {
    console.warn(`[aiGenerateExampleSentences] Bỏ qua ${skipped.length} câu vì "Từ trong câu" không khớp với câu:`, skipped);
  }
  console.log(`[aiGenerateExampleSentences] Parse được ${results.length}/${count} câu hợp lệ.`);

  return results.slice(0, count);
}

/* --------------------------------------------------------------------------
   10. ĐĂNG NHẬP GOOGLE (FIREBASE AUTH) + ĐỒNG BỘ TIẾN ĐỘ VỚI GOOGLE APPS SCRIPT
   Dùng Firebase Authentication để có phiên đăng nhập bền (tự làm mới ngầm,
   không mất khi refresh trang) thay vì token gốc của Google Identity Services
   (chỉ sống ~60 phút và không tự nhớ qua các lần tải lại trang).
   URL của Apps Script Web App dùng chung cho mọi người dùng (gắn cứng sẵn).
   -------------------------------------------------------------------------- */
const GAS_URL = "https://script.google.com/macros/s/AKfycbwzFDh1tW2SziRMPZVO6a2VXwx0qQEvPETuSi3GUJI6w9eiIAWOyScDKtDebYrcUAE0/exec";

const firebaseConfig = {
  apiKey: "AIzaSyDW_XugXe6yA2WdPd4hzVNuSGttJyK62og",
  authDomain: "korean-duocards.firebaseapp.com",
  projectId: "korean-duocards",
  storageBucket: "korean-duocards.firebasestorage.app",
  messagingSenderId: "454230080460",
  appId: "1:454230080460:web:81a31ee0c5b105dc37fb69"
};
firebase.initializeApp(firebaseConfig);
const firebaseAuth = firebase.auth();

let currentGoogleUser = null; // { email, name } — cập nhật qua onAuthStateChanged

function signInWithGoogle() {
  const provider = new firebase.auth.GoogleAuthProvider();
  firebaseAuth.signInWithPopup(provider).catch(err => {
    console.error("Lỗi đăng nhập Google:", err);
    showToast("⚠️ Đăng nhập thất bại: " + err.message);
  });
}

function signOutGoogle() {
  firebaseAuth.signOut();
}

firebaseAuth.onAuthStateChanged(async user => {
  currentGoogleUser = user ? { email: user.email, name: user.displayName || user.email } : null;
  if (user) showToast(`✓ Đã đăng nhập Google: ${currentGoogleUser.name}`);
  updateGoogleSyncUI();

  // Đăng xuất -> quay về Basic Deck nếu đang học deck cá nhân, vì deck cá nhân
  // chỉ tồn tại gắn theo tài khoản đã đăng nhập.
  if (!user) {
    personalDecks = [];
    decksLoaded = true;
    if (activeDeckId !== BASIC_DECK_ID) {
      activeDeckId = BASIC_DECK_ID;
      saveActiveDeckId(activeDeckId);
    }
  } else {
    // Luôn tải deck cá nhân khi đăng nhập, không chỉ khi đang ở tab Thư viện —
    // dropdown chọn deck ở tab Flashcard cũng cần danh sách này.
    await fetchPersonalDecks();
  }

  if (currentTab === "library") renderDeckGrid();
  else if (currentTab === "flashcard") refreshFlashQueue();
  else if (currentTab === "cloze") refreshClozeQueue();
  else if (currentTab === "lookup") updateActiveDeckLabels();
  else if (currentTab === "sources") loadLearningSources();
});

function updateGoogleSyncUI() {
  const statusText = document.getElementById("gsyncStatusText");
  const signInBtn = document.getElementById("btnGoogleSignIn");
  const signOutBtn = document.getElementById("btnGoogleSignOut");

  if (currentGoogleUser) {
    statusText.textContent = `✓ Đã đăng nhập: ${currentGoogleUser.name} (${currentGoogleUser.email}) — tiến độ học đang tự động đồng bộ.`;
    signInBtn.style.display = "none";
    signOutBtn.style.display = "inline-flex";
  } else {
    statusText.textContent = "Đăng nhập Google để tự động lưu tiến độ học (đã nhớ/chưa nhớ) lên hệ thống chung.";
    signInBtn.style.display = "inline-flex";
    signOutBtn.style.display = "none";
  }
}

async function sendProgressToGAS(vocabId, action, value) {
  if (GAS_URL.startsWith("REPLACE_WITH_")) return; // Chưa cấu hình URL GAS -> bỏ qua
  const user = firebaseAuth.currentUser;
  if (!user) return; // Chưa đăng nhập Google -> chỉ lưu local, không đồng bộ

  // getIdToken() tự trả token còn hạn dùng, hoặc tự làm mới ngầm nếu đã hết hạn.
  const idToken = await user.getIdToken();

  const payload = {
    mode: "progress",
    idToken,
    vocabId,
    action,     // "remember" | "forget" | "ai_grading"
    value,      // level SRS hoặc điểm AI
    timestamp: new Date().toISOString()
  };

  try {
    await fetch(GAS_URL, {
      method: "POST",
      mode: "no-cors", // Apps Script Web App thường yêu cầu no-cors từ trình duyệt
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    // Do chế độ no-cors nên không thể đọc response, chỉ best-effort gửi đi.
  } catch (err) {
    console.warn("Không thể đồng bộ với Google Apps Script:", err);
  }
}

/* --------------------------------------------------------------------------
   11. KHỞI TẠO ỨNG DỤNG
   -------------------------------------------------------------------------- */
function initApp() {
  initTabs();
  initFlashcardTab();
  initClozeTab();
  initLookupTab();
  initLibraryTab();
  initSourceTab();
  initMeTab();

  refreshFlashQueue();
  updateStatsPill();

  // Tự động cập nhật số thẻ "cần ôn" mỗi phút để phản ánh SRS theo thời gian thực
  setInterval(updateStatsPill, 60 * 1000);
}

document.addEventListener("DOMContentLoaded", initApp);
