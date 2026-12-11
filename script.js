/* =========================================================
   HealthFit 🌸 — women-focused app logic
   ========================================================= */

/* ============ STORAGE ============ */
const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (e) { console.warn("Storage failed", e); }
  }
};

/* ============ THEMES ============ */
const THEMES = {
  sakura:    { name:"Sakura Pink",    description:"Blush pink and rose",       vars:{"--bg":"#fff4f7","--surface":"#ffe4ec","--surface-2":"#fbcbd9","--text":"#542638","--muted":"#986779","--accent":"#d95788","--accent-text":"#ffffff"} },
  midnight:  { name:"Midnight",       description:"Dark navy and cyan",        vars:{"--bg":"#020617","--surface":"#0f172a","--surface-2":"#1e293b","--text":"#f8fafc","--muted":"#94a3b8","--accent":"#22d3ee","--accent-text":"#020617"} },
  ocean:     { name:"Ocean",          description:"Deep blue and sky",         vars:{"--bg":"#0c1b2a","--surface":"#123049","--surface-2":"#1c4a6e","--text":"#e0f2fe","--muted":"#7dd3fc","--accent":"#38bdf8","--accent-text":"#04263a"} },
  forest:    { name:"Forest",         description:"Natural green",             vars:{"--bg":"#0b1a12","--surface":"#132c1e","--surface-2":"#1f4630","--text":"#ecfdf5","--muted":"#86efac","--accent":"#4ade80","--accent-text":"#052e16"} },
  sunset:    { name:"Sunset",         description:"Warm orange and brown",     vars:{"--bg":"#1a0f0a","--surface":"#2b1810","--surface-2":"#42241a","--text":"#fff7ed","--muted":"#fdba74","--accent":"#fb923c","--accent-text":"#1a0f0a"} },
  lavender:  { name:"Lavender Dream", description:"Lilac and soft purple",     vars:{"--bg":"#f7f3ff","--surface":"#ece4fb","--surface-2":"#dcd0f3","--text":"#38294f","--muted":"#806c9b","--accent":"#9670cc","--accent-text":"#ffffff"} },
  peach:     { name:"Peach Blossom",  description:"Peach, cream and coral",    vars:{"--bg":"#fff7f0","--surface":"#ffeadc","--surface-2":"#f8d4c0","--text":"#573528","--muted":"#9b705d","--accent":"#e98762","--accent-text":"#ffffff"} },
  mint:      { name:"Mint Princess",  description:"Fresh mint and ivory",      vars:{"--bg":"#f0fbf5","--surface":"#dcf4e7","--surface-2":"#c2e8d3","--text":"#214b39","--muted":"#648c78","--accent":"#399b75","--accent-text":"#ffffff"} },
  rose:      { name:"Rose Gold",      description:"Dark rose and champagne",   vars:{"--bg":"#24151e","--surface":"#38222f","--surface-2":"#503143","--text":"#fff1f5","--muted":"#d3a8b8","--accent":"#e6a1b8","--accent-text":"#351c29"} },
  sky:       { name:"Sky Princess",   description:"Baby blue and cloud white", vars:{"--bg":"#f1f8ff","--surface":"#e0efff","--surface-2":"#c9e2fa","--text":"#203c59","--muted":"#6685a3","--accent":"#5ca6df","--accent-text":"#ffffff"} }
};

const LIGHT_THEMES = ["sakura","lavender","peach","mint","sky"];

/* ============ STATE ============ */
let workouts = store.get("hf_workouts", []);
let weights  = store.get("hf_weights",  []);
let goals    = store.get("hf_goals", { minutes:30, calories:300, water:2000, weight:70, height:165 });
if (typeof goals.height !== "number") goals.height = 165;

let themeKey   = store.get("hf_theme", null);
let fontScale  = store.get("hf_fontScale", 100);
let chartRange = "week";
let weightChart = null;

let cycle = store.get("hf_cycle", { lastStart: null, lastEnd: null, cycleLength: 28, periodLength: 5, history: [] });

let habits = store.get("hf_habits", ["💊 Vitamins","🧴 Skincare","😴 Sleep 8h","🧘 Stretch"]);
let habitDoneDate = store.get("hf_habitDate", null);
let habitDone = store.get("hf_habitDone", []);

const SYMPTOMS = ["Cramps","Bloating","Cravings","Headache","Fatigue"];
let symptomsDate = store.get("hf_symDate", null);
let symptomsToday = store.get("hf_symToday", []);

let streak = store.get("hf_streak", { count: 0, lastDate: null });

let waterDate = store.get("hf_water_date", localDateKey());
let water = store.get("hf_water", 0);

// NEW MEAL HISTORY LOG
let mealsHistory = store.get("hf_meals_history", []);
let todayMeals = { date: localDateKey(), breakfast: [], snack1: [], lunch: [], snack2: [], dinner: [], imgs: {} };

let infusedWater = store.get("hf_infused", { date: null, type: "Lemon & Mint", target: 1000, amount: 0 });

let undoState = null;
let undoTimer = null;
let recordsFilter = "all";

const $ = id => document.getElementById(id);

/* ============ HELPERS ============ */
function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth()+1).padStart(2,"0");
  const d = String(date.getDate()).padStart(2,"0");
  return `${y}-${m}-${d}`;
}

function daysBetween(a, b) {
  const ms = 24*60*60*1000;
  const da = new Date(a); da.setHours(0,0,0,0);
  const db = new Date(b); db.setHours(0,0,0,0);
  return Math.round((db - da) / ms);
}

function buzz(ms=10) {
  if (navigator.vibrate) try { navigator.vibrate(ms); } catch {}
}

function animateNumber(el, to) {
  const from = Number(el.textContent) || 0;
  if (from === to) return;
  const duration = 300;
  const start = performance.now();
  function step(t) {
    const p = Math.min(1, (t - start) / duration);
    el.textContent = Math.round(from + (to - from) * p);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ============ DAILY RESETS ============ */
(function dailyResets() {
  const today = localDateKey();
  if (waterDate !== today) { water = 0; waterDate = today; store.set("hf_water", water); store.set("hf_water_date", waterDate); }
  if (habitDoneDate !== today) { habitDone = []; habitDoneDate = today; store.set("hf_habitDone", habitDone); store.set("hf_habitDate", habitDoneDate); }
  if (symptomsDate !== today) { symptomsToday = []; symptomsDate = today; store.set("hf_symToday", symptomsToday); store.set("hf_symDate", symptomsDate); }
  if (infusedWater.date !== today) { infusedWater.amount = 0; infusedWater.date = today; store.set("hf_infused", infusedWater); }
  
  // Load today's meals from history if they exist, otherwise create fresh
  const existingMeal = mealsHistory.find(m => m.date === today);
  if (existingMeal) {
    todayMeals = JSON.parse(JSON.stringify(existingMeal));
  } else {
    todayMeals = { date: today, breakfast: [], snack1: [], lunch: [], snack2: [], dinner: [], imgs: {} };
  }
})();

function saveMeals() {
  const idx = mealsHistory.findIndex(m => m.date === todayMeals.date);
  if (idx > -1) {
    mealsHistory[idx] = JSON.parse(JSON.stringify(todayMeals));
  } else {
    mealsHistory.push(JSON.parse(JSON.stringify(todayMeals)));
  }
  store.set("hf_meals_history", mealsHistory);
}

/* ============ THEME ============ */
function applyTheme(key) {
  const theme = THEMES[key] || THEMES.sakura;
  Object.entries(theme.vars).forEach(([p,v]) => document.documentElement.style.setProperty(p, v));
  document.documentElement.style.colorScheme = LIGHT_THEMES.includes(key) ? "light" : "dark";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme.vars["--accent"]);
}

function applyFontScale() {
  document.documentElement.style.setProperty("--font-scale", (fontScale/100).toFixed(2));
}

function initTheme() {
  if (!themeKey) {
    themeKey = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "midnight" : "sakura";
    store.set("hf_theme", themeKey);
  }
  if (!THEMES[themeKey]) themeKey = "sakura";
  applyTheme(themeKey);
  applyFontScale();
}

function renderThemeGrid() {
  const grid = $("themeGrid");
  grid.innerHTML = "";
  Object.entries(THEMES).forEach(([key, theme]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "theme-card" + (key === themeKey ? " active" : "");
    b.style.background = theme.vars["--surface"];
    b.style.color = theme.vars["--text"];
    b.innerHTML = `
      <span class="swatches">
        <span style="background:${theme.vars["--accent"]}"></span>
        <span style="background:${theme.vars["--surface-2"]}"></span>
        <span style="background:${theme.vars["--muted"]}"></span>
      </span>
      ${theme.name}
      <span class="theme-description">${theme.description}</span>`;
    b.addEventListener("click", () => {
      themeKey = key;
      store.set("hf_theme", themeKey);
      applyTheme(themeKey);
      renderThemeGrid();
      renderWeightChart();
      renderDashboard();
    });
    grid.appendChild(b);
  });
}

/* ============ GREETING & STREAK ============ */
function renderGreeting() {
  const h = new Date().getHours();
  let greeting = "Hello 💗";
  if (h < 12) greeting = "Good morning 🌸";
  else if (h < 18) greeting = "Good afternoon 💗";
  else greeting = "Good evening 🌙";
  $("greetingText").textContent = greeting;
  $("greetingSub").textContent = streak.count > 0 ? `You're on a ${streak.count}-day streak. Keep going!` : "Let's take care of you today.";
}

function updateStreak() {
  const today = localDateKey();
  if (streak.lastDate === today) return;
  const yesterday = localDateKey(new Date(Date.now() - 86400000));
  if (streak.lastDate === yesterday) streak.count += 1;
  else streak.count = 1;
  streak.lastDate = today;
  store.set("hf_streak", streak);
}

function renderStreak() { $("streakCount").textContent = streak.count || 0; }

/* ============ DASHBOARD ============ */
function renderDashboard() {
  const today = localDateKey();
  const todayWorkouts = workouts.filter(w => localDateKey(new Date(w.date)) === today);
  const totalMinutes = todayWorkouts.reduce((s,w)=>s+Number(w.duration||0),0);
  const totalCalories = todayWorkouts.reduce((s,w)=>s+Number(w.calories||0),0);

  animateNumber($("statMinutes"), totalMinutes);
  animateNumber($("statCalories"), totalCalories);
  animateNumber($("statWater"), water);

  const mp = Math.min(100, Math.round(totalMinutes/Math.max(1,goals.minutes)*100));
  const cp = Math.min(100, Math.round(totalCalories/Math.max(1,goals.calories)*100));
  const wp = Math.min(100, Math.round(water/Math.max(1,goals.water)*100));

  $("barMinutes").style.width = mp + "%";
  $("barCalories").style.width = cp + "%";
  $("barWater").style.width = wp + "%";

  $("pctMinutes").textContent = `${mp}% of ${goals.minutes}`;
  $("pctCalories").textContent = `${cp}% of ${goals.calories}`;
  $("pctWater").textContent = `${wp}% of ${goals.water}`;

  $("waterLabel").textContent = `${water} / ${goals.water} ml`;
  $("waterBar").style.width = wp + "%";
}

/* ============ WEEKLY SUMMARY ============ */
function renderWeeklySummary() {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0,0,0,0);
  const startOfPrev = new Date(startOfWeek);
  startOfPrev.setDate(startOfPrev.getDate() - 7);

  const inRange = (d, a, b) => { const t = new Date(d).getTime(); return t >= a.getTime() && t < b.getTime(); };

  const thisWeek = workouts.filter(w => inRange(w.date, startOfWeek, new Date(now.getTime()+1)));
  const prevWeek = workouts.filter(w => inRange(w.date, startOfPrev, startOfWeek));

  const sumM = arr => arr.reduce((s,w)=>s+Number(w.duration||0),0);
  const sumC = arr => arr.reduce((s,w)=>s+Number(w.calories||0),0);

  const tm = sumM(thisWeek), pm = sumM(prevWeek);
  const tc = sumC(thisWeek);

  $("weekMinutes").textContent = tm;
  $("weekCalories").textContent = tc;

  const thisWeekWeights = weights.filter(w => inRange(w.date, startOfWeek, new Date(now.getTime()+1)));
  const avgW = thisWeekWeights.length ? (thisWeekWeights.reduce((s,w)=>s+Number(w.weight),0)/thisWeekWeights.length).toFixed(1) : null;
  $("weekWeight").textContent = avgW ? `${avgW} kg` : "—";

  const byDay = {};
  thisWeek.forEach(w => {
    const k = localDateKey(new Date(w.date));
    byDay[k] = (byDay[k]||0) + Number(w.duration||0);
  });
  let bestDay = "—", bestMin = 0;
  Object.entries(byDay).forEach(([k,v]) => {
    if (v > bestMin) { bestMin = v; bestDay = new Date(k).toLocaleDateString(undefined,{weekday:"short"}); }
  });
  $("weekBest").textContent = bestMin > 0 ? `${bestDay} (${bestMin}m)` : "—";

  let comp = "";
  if (pm > 0) {
    const diff = Math.round((tm - pm) / pm * 100);
    comp = diff >= 0 ? `↑ ${diff}% minutes vs last week` : `↓ ${Math.abs(diff)}% minutes vs last week`;
  } else if (tm > 0) {
    comp = "Great start this week 💗";
  } else {
    comp = "Log a workout to see weekly trends.";
  }
  $("summaryCompare").textContent = comp;
}

/* ============ HEATMAP ============ */
function renderHeatmap() {
  const el = $("heatmap");
  el.innerHTML = "";
  const today = new Date();
  const todayKey = localDateKey(today);

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const k = localDateKey(d);
    const count = workouts.filter(w => localDateKey(new Date(w.date)) === k).length;
    const cell = document.createElement("div");
    cell.className = "heat-cell";
    if (count >= 3) cell.classList.add("level-3");
    else if (count === 2) cell.classList.add("level-2");
    else if (count === 1) cell.classList.add("level-1");
    else cell.classList.add("level-0");
    if (k === todayKey) cell.classList.add("today");
    cell.title = `${k}: ${count} workout${count===1?"":"s"}`;
    el.appendChild(cell);
  }
}

/* ============ WORKOUT ============ */
function initWorkoutForm() {
  const typeSel = $("workoutType");
  const customInput = $("workoutCustomType");

  typeSel.addEventListener("change", () => {
    customInput.classList.toggle("hidden", typeSel.value !== "Others");
    if (typeSel.value === "Others") customInput.focus();
  });

  $("workoutForm").addEventListener("submit", e => {
    e.preventDefault();
    const baseType = typeSel.value;
    let type = baseType;
    if (baseType === "Others") {
      const custom = customInput.value.trim();
      if (!custom) { alert("Please describe your workout."); return; }
      type = custom;
    }
    const duration = Number($("workoutDuration").value);
    const calories = Number($("workoutCalories").value) || 0;
    const distance = Number($("workoutDistance").value) || 0;

    if (!Number.isFinite(duration) || duration <= 0) { alert("Enter a valid duration."); return; }

    workouts.push({ id: Date.now(), type, duration, calories, distance, date: new Date().toISOString() });
    store.set("hf_workouts", workouts);
    updateStreak(); renderStreak();

    $("workoutDuration").value = ""; $("workoutCalories").value = ""; $("workoutDistance").value = "";
    customInput.value = "";
    if (baseType === "Others") { typeSel.value = "Run"; customInput.classList.add("hidden"); }

    buzz();
    renderDashboard(); renderWeeklySummary(); renderHeatmap(); renderWorkoutHistory(); renderRecords();
  });
}

function renderWorkoutHistory() {
  const el = $("workoutHistory");
  el.innerHTML = "";
  if (!workouts.length) { el.innerHTML = `<div class="empty-state">No workouts yet — you've got this 💗</div>`; return; }
  const list = [...workouts].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,10);
  list.forEach(w => {
    const item = document.createElement("div");
    item.className = "recent-item";
    const date = new Date(w.date);
    const info = document.createElement("span");
    info.className = "info";
    const dist = w.distance ? ` · ${w.distance} km` : "";
    info.textContent = `${w.type} · ${w.duration} min${w.calories?` · ${w.calories} cal`:""}${dist} · ${date.toLocaleDateString(undefined,{day:"2-digit",month:"short"})}`;
    const del = document.createElement("button");
    del.type = "button"; del.className = "del"; del.textContent = "✕";
    del.setAttribute("aria-label","Delete workout");
    del.addEventListener("click", () => {
      showUndo("Workout deleted", () => {
        workouts = workouts.filter(x => x.id !== w.id);
        store.set("hf_workouts", workouts);
        renderDashboard(); renderWeeklySummary(); renderHeatmap(); renderWorkoutHistory(); renderRecords();
      });
    });
    item.append(info, del);
    el.appendChild(item);
  });
}

/* ============ NEW: MEAL PLAN LIST FORMAT ============ */
function initMeals() {
  // Render lists & images
  const renderMealSection = (key, capKey) => {
    const listEl = $("list" + capKey);
    listEl.innerHTML = "";
    todayMeals[key].forEach((food, idx) => {
      const item = document.createElement("div");
      item.className = "meal-item";
      item.innerHTML = `
        <span class="meal-item-text">${food}</span>
        <button class="meal-item-del" data-meal="${key}" data-idx="${idx}">✕</button>
      `;
      listEl.appendChild(item);
    });

    // Image preview
    const imgEl = $("preview" + capKey);
    if (todayMeals.imgs && todayMeals.imgs[key]) {
      imgEl.src = todayMeals.imgs[key];
      imgEl.classList.remove("hidden");
    } else {
      imgEl.src = "";
      imgEl.classList.add("hidden");
    }
  };

  const map = { breakfast:"Breakfast", snack1:"Snack1", lunch:"Lunch", snack2:"Snack2", dinner:"Dinner" };
  Object.entries(map).forEach(([k, v]) => renderMealSection(k, v));

  // Handle delete food
  document.querySelectorAll(".meal-item-del").forEach(btn => {
    btn.addEventListener("click", () => {
      const mealKey = btn.dataset.meal;
      const idx = Number(btn.dataset.idx);
      todayMeals[mealKey].splice(idx, 1);
      saveMeals();
      buzz();
      initMeals(); // Re-render
      renderRecords();
    });
  });

  // Handle Add Food form
  document.querySelectorAll(".meal-add-form").forEach(form => {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const input = form.querySelector(".meal-add-input");
      const val = input.value.trim();
      if (!val) return;
      
      const mealKey = form.dataset.meal;
      todayMeals[mealKey].push(val);
      saveMeals();
      
      input.value = "";
      buzz();
      initMeals();
      renderRecords();
    });
  });

  // Handle Image Upload (replaces old, can be clicked anytime to change)
  document.querySelectorAll(".meal-img-input").forEach(input => {
    input.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const mealType = input.dataset.meal;
      const reader = new FileReader();
      
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 600;
          const scale = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          
          const compressedBase64 = canvas.toDataURL("image/jpeg", 0.6);
          
          if (!todayMeals.imgs) todayMeals.imgs = {};
          todayMeals.imgs[mealType] = compressedBase64;
          saveMeals();
          buzz();
          initMeals();
          renderRecords();
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
      input.value = ""; // Reset so you can pick the same image again if you want
    });
  });
}

/* ============ INFUSED WATER ============ */
function renderInfusedWater() {
  $("infusedTypeInput").value = infusedWater.type || "";
  $("infusedTargetInput").value = infusedWater.target || 1000;
  $("infusedNameDisplay").textContent = infusedWater.type || "No type set";
  
  $("infusedLabel").textContent = `${infusedWater.amount} / ${infusedWater.target} ml`;
  const pct = Math.min(100, Math.round(infusedWater.amount / Math.max(1, infusedWater.target) * 100));
  $("infusedBar").style.width = pct + "%";
}

function initInfusedWater() {
  renderInfusedWater();

  $("saveInfusedTypeBtn").addEventListener("click", () => {
    const newType = $("infusedTypeInput").value.trim();
    const newTarget = Number($("infusedTargetInput").value) || 1000;
    
    infusedWater.type = newType || "Infused Water";
    infusedWater.target = newTarget;
    store.set("hf_infused", infusedWater);
    
    buzz();
    renderInfusedWater();
  });

  $("infusedAdd").addEventListener("click", () => {
    infusedWater.amount += 250;
    store.set("hf_infused", infusedWater);
    buzz();
    renderInfusedWater();
    renderRecords();
  });

  $("infusedSub").addEventListener("click", () => {
    infusedWater.amount = Math.max(0, infusedWater.amount - 250);
    store.set("hf_infused", infusedWater);
    buzz();
    renderInfusedWater();
    renderRecords();
  });
}

/* ============ HABITS ============ */
function renderHabitList() {
  const list = $("habitList");
  list.innerHTML = "";
  if (!habits.length) { list.innerHTML = `<div class="empty-state">Add habits in Settings 💗</div>`; $("habitProgress").textContent = "0 / 0"; return; }
  habits.forEach((h, i) => {
    const done = habitDone.includes(i);
    const item = document.createElement("div");
    item.className = "habit-item" + (done ? " done" : "");
    item.innerHTML = `<div class="habit-check">${done ? "✓" : ""}</div><div class="habit-label">${h}</div>`;
    item.addEventListener("click", () => {
      if (habitDone.includes(i)) habitDone = habitDone.filter(x => x !== i);
      else habitDone.push(i);
      store.set("hf_habitDone", habitDone);
      buzz();
      renderHabitList();
    });
    list.appendChild(item);
  });
  $("habitProgress").textContent = `${habitDone.length} / ${habits.length}`;
}

/* ============ CYCLE ============ */
function computeCycleInfo() {
  if (!cycle.lastStart) return null;
  const start = new Date(cycle.lastStart);
  const today = new Date();
  const dayInCycle = daysBetween(start, today) + 1;
  const totalLen = cycle.cycleLength || 28;
  const periodLen = cycle.periodLength || 5;
  const day = ((dayInCycle - 1) % totalLen) + 1;

  let phase, icon, title;
  if (day <= periodLen) { phase = "menstrual"; icon="🩸"; title="Menstrual phase"; }
  else if (day <= Math.round(totalLen*0.5)) { phase = "follicular"; icon="🌱"; title="Follicular phase"; }
  else if (day <= Math.round(totalLen*0.5) + 2) { phase = "ovulation"; icon="✨"; title="Ovulation window"; }
  else { phase = "luteal"; icon="🌙"; title="Luteal phase"; }

  const next = new Date(start);
  next.setDate(start.getDate() + totalLen);

  return { dayInCycle: day, phase, icon, title, nextStart: next, daysUntilNext: daysBetween(today, next) };
}

function renderCycle() {
  const status = $("cycleStatus");
  const banner = $("phaseBanner");
  const note = $("cycleNote");
  note.classList.add("hidden");

  const info = computeCycleInfo();
  if (!info) {
    status.textContent = "Not tracking";
    banner.classList.add("hidden");
    $("cyclePrediction").textContent = "Tap 'Period started' when your period begins.";
    renderSymptoms();
    return;
  }

  status.textContent = `Day ${info.dayInCycle}`;
  banner.classList.remove("hidden");
  $("phaseIcon").textContent = info.icon;
  $("phaseTitle").textContent = info.title;
  $("phaseSub").textContent = `Day ${info.dayInCycle} · ${info.daysUntilNext > 0 ? `Next period in ${info.daysUntilNext} days` : "Period due today"}`;

  if (info.phase === "luteal") {
    note.classList.remove("hidden");
    note.textContent = "💗 Water retention is common right now — don't stress the scale.";
  }

  $("cyclePrediction").textContent = info.daysUntilNext > 0 ? `🩸 Next period predicted in ${info.daysUntilNext} day${info.daysUntilNext===1?"":"s"}.` : `🩸 Period due today.`;
  renderSymptoms();
}

function renderSymptoms() {
  const el = $("symptomGrid");
  el.innerHTML = "";
  SYMPTOMS.forEach(s => {
    const active = symptomsToday.includes(s);
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "symptom-chip" + (active ? " active" : "");
    chip.textContent = s;
    chip.addEventListener("click", () => {
      if (symptomsToday.includes(s)) symptomsToday = symptomsToday.filter(x => x !== s);
      else symptomsToday.push(s);
      store.set("hf_symToday", symptomsToday);
      buzz();
      renderSymptoms();
      renderRecords();
    });
    el.appendChild(chip);
  });
}

function initCycle() {
  $("periodStartBtn").addEventListener("click", () => {
    const now = new Date();
    cycle.lastStart = now.toISOString();
    cycle.lastEnd = null;
    cycle.history.push({ start: now.toISOString(), end: null });
    store.set("hf_cycle", cycle);
    buzz(20);
    renderCycle();
    renderRecords();
  });

  $("periodEndBtn").addEventListener("click", () => {
    if (!cycle.lastStart) return;
    const now = new Date();
    cycle.lastEnd = now.toISOString();
    const last = cycle.history[cycle.history.length - 1];
    if (last && !last.end) last.end = now.toISOString();
    store.set("hf_cycle", cycle);
    buzz(20);
    renderCycle();
    renderRecords();
  });
}

/* ============ WATER ============ */
function saveWater() { store.set("hf_water", water); store.set("hf_water_date", localDateKey()); }
function addWater(amount) {
  water = Math.min(water + amount, goals.water + 1000);
  saveWater(); buzz(); renderDashboard(); renderRecords();
}

function initWater() {
  $("waterAdd").addEventListener("click", () => addWater(250));
  $("waterSub").addEventListener("click", () => {
    water = Math.max(0, water - 250);
    saveWater(); buzz(); renderDashboard(); renderRecords();
  });
  document.querySelectorAll(".chip[data-water]").forEach(chip => {
    chip.addEventListener("click", () => addWater(Number(chip.dataset.water)));
  });
  $("waterCustom").addEventListener("click", () => {
    const v = prompt("Amount (ml):", "250");
    if (v == null) return;
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) addWater(n);
  });
}

/* ============ WEIGHT ============ */
function renderWeightTracker() {
  const today = localDateKey();
  const entries = weights.filter(w => localDateKey(new Date(w.date)) === today).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const dayE = [...entries].reverse().find(w => w.period === "day");
  const nightE = [...entries].reverse().find(w => w.period === "night");
  $("todayDay").textContent = dayE ? `${dayE.weight} kg` : "—";
  $("todayNight").textContent = nightE ? `${nightE.weight} kg` : "—";

  const el = $("recentWeights");
  el.innerHTML = "";
  if (!weights.length) { el.innerHTML = `<div class="empty-state">No weight logs yet 💗</div>`; return; }
  const recent = [...weights].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,8);
  recent.forEach(entry => {
    const item = document.createElement("div");
    item.className = "recent-item";
    const date = new Date(entry.date);
    const info = document.createElement("span");
    info.className = "info";
    info.textContent = `${entry.period === "day" ? "☀️" : "🌙"} ${entry.weight} kg · ${date.toLocaleDateString(undefined,{day:"2-digit",month:"short"})} · ${date.toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit"})}`;
    const del = document.createElement("button");
    del.type = "button"; del.className = "del"; del.textContent = "✕";
    del.setAttribute("aria-label","Delete weight entry");
    del.addEventListener("click", () => {
      showUndo("Weight deleted", () => {
        weights = weights.filter(w => w.id !== entry.id);
        store.set("hf_weights", weights);
        renderWeightTracker(); renderWeightChart(); renderRecords();
      });
    });
    item.append(info, del);
    el.appendChild(item);
  });
}

function initWeightForm() {
  $("weightForm").addEventListener("submit", e => {
    e.preventDefault();
    const weight = Number($("weightInput").value);
    const period = $("weightPeriod").value;
    if (!Number.isFinite(weight) || weight <= 0) { alert("Enter a valid weight."); return; }
    weights.push({ id: `${Date.now()}-${Math.random()}`, weight: Number(weight.toFixed(1)), period, date: new Date().toISOString() });
    store.set("hf_weights", weights);
    updateStreak(); renderStreak();
    $("weightInput").value = "";
    buzz(); renderWeightTracker(); renderWeightChart(); renderBMI(); renderRecords();
  });
}

/* ============ CHART ============ */
const RANGES = { week:7, month:30, year:365 };

function buildChartData(range) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (RANGES[range] - 1));
  cutoff.setHours(0,0,0,0);
  const filtered = weights.filter(w => new Date(w.date) >= cutoff);
  const buckets = new Map();
  filtered.forEach(entry => {
    const d = new Date(entry.date);
    const key = range === "year" ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}` : localDateKey(d);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(entry);
  });
  return [...buckets.keys()].sort().map(key => {
    const entries = buckets.get(key);
    const avg = entries.reduce((s,e)=>s+Number(e.weight),0)/entries.length;
    const day = [...entries].reverse().find(e => e.period === "day");
    const night = [...entries].reverse().find(e => e.period === "night");
    let label;
    if (range === "year") {
      const [y,m] = key.split("-");
      label = new Date(Number(y), Number(m)-1, 1).toLocaleDateString(undefined,{month:"short"});
    } else {
      const [y,m,dd] = key.split("-").map(Number);
      label = new Date(y, m-1, dd).toLocaleDateString(undefined,{day:"2-digit",month:"short"});
    }
    return { label, average: Number(avg.toFixed(1)), day: day ? Number(day.weight) : null, night: night ? Number(night.weight) : null };
  });
}

function renderWeightStats() {
  const el = $("weightStats");
  const data = buildChartData(chartRange);
  if (!data.length) { el.innerHTML = ""; return; }

  const first = data[0].average;
  const last = data[data.length-1].average;
  const change = Number((last-first).toFixed(1));
  const color = change < 0 ? "var(--accent)" : change > 0 ? "var(--danger)" : "var(--muted)";

  el.innerHTML = `
    <div class="mini-stat"><div class="mini-stat-value">${last} kg</div><div class="mini-stat-label">Latest</div></div>
    <div class="mini-stat"><div class="mini-stat-value" style="color:${color}">${change > 0 ? "+" : ""}${change} kg</div><div class="mini-stat-label">In this range</div></div>
    <div class="mini-stat"><div class="mini-stat-value">${goals.weight ? `${goals.weight} kg` : "—"}</div><div class="mini-stat-label">Target</div></div>`;
}

function renderWeightChart() {
  renderWeightStats();
  const canvas = $("weightChart");
  const ctx = canvas.getContext("2d");
  const data = buildChartData(chartRange);

  const css = getComputedStyle(document.documentElement);
  const accent = css.getPropertyValue("--accent").trim();
  const muted  = css.getPropertyValue("--muted").trim();
  const grid   = css.getPropertyValue("--surface-2").trim();
  const text   = css.getPropertyValue("--text").trim();

  if (weightChart) { weightChart.destroy(); weightChart = null; }

  if (!weights.length || !data.length) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(1,0,0,1,0,0); ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = muted; ctx.font = "14px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(weights.length ? "No weight entries in this period." : "Log your weight to see progress here.", rect.width / 2, rect.height / 2);
    $("chartHint").textContent = "";
    return;
  }

  const datasets = chartRange === "week"
    ? [
        { label:"☀️ Day",   data:data.map(d=>d.day),   borderColor:"#f59e0b", backgroundColor:"#f59e0b", tension:.3, spanGaps:true, pointRadius:3 },
        { label:"🌙 Night", data:data.map(d=>d.night), borderColor:accent, backgroundColor:accent, tension:.3, spanGaps:true, pointRadius:3 }
      ]
    : [{ label:"Average", data:data.map(d=>d.average), borderColor:accent, backgroundColor:accent, tension:.3, spanGaps:true, pointRadius:2 }];

  if (goals.weight) {
    datasets.push({ label: "Target", data: data.map(() => goals.weight), borderColor: muted, borderDash: [6, 6], borderWidth: 1.5, pointRadius: 0, fill: false, tension: 0 });
  }

  weightChart = new Chart(ctx, {
    type: "line",
    data: { labels: data.map(d=>d.label), datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: chartRange === "week", labels: { color: text } },
        tooltip: { callbacks: { label: c => c.parsed.y != null ? `${c.dataset.label}: ${c.parsed.y} kg` : "" } }
      },
      scales: { x: { ticks: { color: muted }, grid: { display: false } }, y: { ticks: { color: muted }, grid: { color: grid } } }
    }
  });

  $("chartHint").textContent = ({ week:"Day and night readings shown separately.", month:"Daily average of day and night readings.", year:"Monthly average across the year." })[chartRange];
}

function initRangeTabs() {
  document.querySelectorAll("#rangeTabs .tab").forEach(btn => {
    btn.addEventListener("click", () => {
      chartRange = btn.dataset.range;
      document.querySelectorAll("#rangeTabs .tab").forEach(t => t.classList.toggle("active", t === btn));
      renderWeightChart();
    });
  });
}

/* ============ BMI ============ */
function renderBMI() {
  const h = goals.height;
  if (!h || h < 50) {
    $("bmiValue").textContent = "—"; $("bmiCategory").textContent = "—";
    $("bmiNote").textContent = "Add your height in Settings to see BMI."; $("bmiHint").textContent = "Set your height in Settings";
    return;
  }
  const latest = [...weights].sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
  if (!latest) {
    $("bmiValue").textContent = "—"; $("bmiCategory").textContent = "—";
    $("bmiNote").textContent = "Log your weight to see BMI."; $("bmiHint").textContent = "";
    return;
  }
  const m = h / 100;
  const bmi = Number((latest.weight / (m*m)).toFixed(1));
  $("bmiValue").textContent = bmi; $("bmiHint").textContent = "";

  let cat, note;
  if (bmi < 18.5)      { cat = "Underweight"; note = "Consider a balanced, nutrient-rich diet 💗"; }
  else if (bmi < 25)   { cat = "Healthy range"; note = "You're in a healthy range — keep it up 🌸"; }
  else if (bmi < 30)   { cat = "Overweight";   note = "Gentle activity and balanced meals can help."; }
  else                 { cat = "Obese";        note = "Small consistent steps matter most 💗"; }

  $("bmiCategory").textContent = cat; $("bmiNote").textContent = note;
}

/* ============ UNDO TOAST ============ */
function showUndo(message, action) {
  const toast = $("undoToast");
  $("undoMessage").textContent = message;
  toast.classList.remove("hidden");
  if (undoTimer) clearTimeout(undoTimer);
  undoTimer = setTimeout(() => { toast.classList.add("hidden"); undoState = null; action(); }, 4000);
  undoState = { action };
}

function initUndo() {
  $("undoBtn").addEventListener("click", () => {
    if (undoTimer) clearTimeout(undoTimer);
    $("undoToast").classList.add("hidden");
    undoState = null;
  });
}

/* ============ CONFETTI ============ */
function fireConfetti() {
  const canvas = $("confettiCanvas");
  canvas.classList.add("active"); canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const ctx = canvas.getContext("2d");
  const colors = ["#d95788","#f59e0b","#22d3ee","#4ade80","#9670cc","#fb923c"];
  const pieces = Array.from({length: 80}, () => ({
    x: Math.random() * canvas.width, y: -20 - Math.random() * 100,
    vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 3,
    size: 4 + Math.random() * 5, color: colors[Math.floor(Math.random()*colors.length)],
    rot: Math.random() * Math.PI, vr: (Math.random() - .5) * .2
  }));
  let t = 0;
  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
      ctx.restore();
    });
    t++;
    if (t < 180) requestAnimationFrame(frame);
    else { canvas.classList.remove("active"); ctx.clearRect(0,0,canvas.width,canvas.height); }
  }
  frame();
}

/* ============ MENU & SETTINGS & THEMES ============ */
function initMenu() {
  const drawer = $("menuDrawer");
  const settings = $("settingsScreen");
  const themes = $("themesScreen");
  const records = $("recordsScreen");

  $("menuBtn").addEventListener("click", () => drawer.classList.remove("hidden"));
  $("menuClose").addEventListener("click", () => drawer.classList.add("hidden"));
  $("menuBackdrop").addEventListener("click", () => drawer.classList.add("hidden"));

  $("openSettings").addEventListener("click", () => {
    drawer.classList.add("hidden"); settings.classList.remove("hidden"); renderSettings();
  });
  $("closeSettings").addEventListener("click", () => {
    commitSettings(); settings.classList.add("hidden");
  });

  $("openThemes").addEventListener("click", () => {
    drawer.classList.add("hidden"); themes.classList.remove("hidden"); renderThemeGrid();
  });
  $("closeThemes").addEventListener("click", () => themes.classList.add("hidden"));

  $("openRecords").addEventListener("click", () => {
    drawer.classList.add("hidden"); records.classList.remove("hidden"); renderRecords();
  });
  $("closeRecords").addEventListener("click", () => records.classList.add("hidden"));

  document.querySelectorAll("#recordsTabs .tab").forEach(btn => {
    btn.addEventListener("click", () => {
      recordsFilter = btn.dataset.filter;
      document.querySelectorAll("#recordsTabs .tab").forEach(t => t.classList.toggle("active", t === btn));
      renderRecords();
    });
  });
}

function renderSettings() {
  $("goalMinutes").value = goals.minutes; $("goalCalories").value = goals.calories;
  $("goalWater").value = goals.water; $("goalWeight").value = goals.weight;
  $("goalHeight").value = goals.height; $("cycleLength").value = cycle.cycleLength || 28;
  $("periodLength").value = cycle.periodLength || 5; $("habitCustom").value = habits.join("\n");
  $("fontScale").value = fontScale;
}

function commitSettings() {
  const num = (id, fb) => { const v = Number($(id).value); return Number.isFinite(v) && v >= 0 ? v : fb; };
  goals.minutes  = num("goalMinutes", goals.minutes); goals.calories = num("goalCalories", goals.calories);
  goals.water    = num("goalWater", goals.water); goals.weight   = num("goalWeight", goals.weight);
  goals.height   = num("goalHeight", goals.height); store.set("hf_goals", goals);

  cycle.cycleLength  = Math.max(20, Math.min(45, num("cycleLength", 28)));
  cycle.periodLength = Math.max(1, Math.min(10, num("periodLength", 5)));
  store.set("hf_cycle", cycle);

  habits = $("habitCustom").value.split("\n").map(s => s.trim()).filter(Boolean);
  store.set("hf_habits", habits);

  fontScale = Number($("fontScale").value) || 100;
  store.set("hf_fontScale", fontScale); applyFontScale();

  renderDashboard(); renderWeightChart(); renderBMI(); renderHabitList(); renderCycle();
}

/* ============ DATA RECORDS ============ */
function recordsDayLabel(dateKey) {
  const today = localDateKey();
  const yesterday = localDateKey(new Date(Date.now() - 86400000));
  if (dateKey === today) return "Today";
  if (dateKey === yesterday) return "Yesterday";
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
}

function collectRecords() {
  const items = [];
  workouts.forEach(w => items.push({ id: `w-${w.id}`, kind: "workout", date: w.date, icon: "🏃", title: w.type, sub: [`${w.duration} min`, w.calories ? `${w.calories} cal` : null, w.distance ? `${w.distance} km` : null].filter(Boolean).join(" · ") }));
  weights.forEach(w => items.push({ id: `wt-${w.id}`, kind: "weight", date: w.date, icon: w.period === "day" ? "☀️" : "🌙", title: `${w.weight} kg`, sub: `${w.period === "day" ? "Day" : "Night"} reading` }));
  (cycle.history || []).forEach((c, i) => items.push({ id: `cy-${i}`, kind: "cycle", date: c.start, icon: "🩸", title: "Period started", sub: c.end ? `Ended ${new Date(c.end).toLocaleDateString()}` : "Not ended yet" }));

  if (water > 0) items.push({ id: `water-${waterDate}`, kind: "water", date: new Date(waterDate + "T12:00:00").toISOString(), icon: "💧", title: `${water} ml water`, sub: `Goal ${goals.water} ml` });
  if (symptomsToday.length) items.push({ id: `sym-${symptomsDate}`, kind: "symptoms", date: new Date(symptomsDate + "T12:00:00").toISOString(), icon: "💗", title: symptomsToday.join(", "), sub: "Symptoms logged" });
  
  if (infusedWater.amount > 0) {
    items.push({ id: `inf-${infusedWater.date}`, kind: "infused", date: new Date(infusedWater.date + "T12:00:00").toISOString(), icon: "🍋", title: `${infusedWater.type} (${infusedWater.amount} ml)`, sub: `Target: ${infusedWater.target} ml` });
  }

  // NEW: Meals history collector
  mealsHistory.forEach(day => {
    const mealNames = { breakfast: "Breakfast", snack1: "Snack 1", lunch: "Lunch", snack2: "Snack 2", dinner: "Dinner" };
    Object.entries(mealNames).forEach(([key, label]) => {
      if (day[key] && day[key].length > 0) {
        items.push({
          id: `meal-${day.date}-${key}`,
          kind: "meals",
          date: new Date(day.date + "T12:00:00").toISOString(),
          icon: "🍽️",
          title: `${label}: ${day[key].join(", ")}`,
          sub: "Meal logged"
        });
      }
    });
  });

  return items.sort((a, b) => new Date(b.date) - new Date(a.date));
}

function renderRecords() {
  $("recWorkoutCount").textContent = workouts.length;
  $("recWeightCount").textContent = weights.length;
  const days = new Set();
  workouts.forEach(w => days.add(localDateKey(new Date(w.date))));
  weights.forEach(w => days.add(localDateKey(new Date(w.date))));
  $("recDaysCount").textContent = days.size;

  const list = $("recordsList");
  list.innerHTML = "";
  let items = collectRecords();
  if (recordsFilter !== "all") items = items.filter(i => i.kind === recordsFilter);

  if (!items.length) { list.innerHTML = `<div class="empty-state">No records here yet 💗</div>`; return; }

  const groups = new Map();
  items.forEach(item => {
    const key = localDateKey(new Date(item.date));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });

  [...groups.keys()].sort().reverse().forEach(dateKey => {
    const label = document.createElement("div");
    label.className = "records-group-label";
    label.textContent = recordsDayLabel(dateKey);
    list.appendChild(label);

    groups.get(dateKey).forEach(item => {
      const row = document.createElement("div");
      row.className = "records-item";
      const time = new Date(item.date).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
      row.innerHTML = `
        <div class="records-icon">${item.icon}</div>
        <div class="records-body">
          <div class="records-title">${item.title}</div>
          <div class="records-sub">${item.sub} · ${time}</div>
        </div>`;
      const del = document.createElement("button");
      del.type = "button"; del.className = "records-del"; del.textContent = "✕"; del.setAttribute("aria-label", "Delete record");
      del.addEventListener("click", () => showUndo("Record deleted", () => deleteRecord(item)));
      row.appendChild(del);
      list.appendChild(row);
    });
  });
}

function deleteRecord(item) {
  if (item.kind === "workout") {
    const id = item.id.replace("w-", ""); workouts = workouts.filter(w => String(w.id) !== id); store.set("hf_workouts", workouts);
  } else if (item.kind === "weight") {
    const id = item.id.replace("wt-", ""); weights = weights.filter(w => String(w.id) !== id); store.set("hf_weights", weights);
  } else if (item.kind === "cycle") {
    const idx = Number(item.id.replace("cy-", "")); cycle.history.splice(idx, 1);
    if (cycle.history.length) { const last = cycle.history[cycle.history.length - 1]; cycle.lastStart = last.start; cycle.lastEnd = last.end; }
    else { cycle.lastStart = null; cycle.lastEnd = null; }
    store.set("hf_cycle", cycle);
  } else if (item.kind === "water") {
    water = 0; saveWater();
  } else if (item.kind === "symptoms") {
    symptomsToday = []; store.set("hf_symToday", symptomsToday);
  } else if (item.kind === "infused") {
    infusedWater.amount = 0; store.set("hf_infused", infusedWater); renderInfusedWater();
  } else if (item.kind === "meals") {
    // Clear the specific meal for that day in history
    const parts = item.id.split("-"); // meal-YYYY-MM-DD-key
    const dateStr = parts[1];
    const mealKey = parts[2];
    const histIdx = mealsHistory.findIndex(m => m.date === dateStr);
    if (histIdx > -1) {
      mealsHistory[histIdx][mealKey] = [];
      store.set("hf_meals_history", mealsHistory);
      
      // If it's today, update live view too
      if (dateStr === todayMeals.date) {
        todayMeals[mealKey] = [];
        initMeals();
      }
    }
  }

  renderDashboard(); renderWeeklySummary(); renderHeatmap(); renderWeightTracker(); renderWeightChart(); renderWorkoutHistory(); renderCycle(); renderBMI(); renderRecords();
}

/* ============ BOOT ============ */
function renderAll() {
  renderGreeting(); renderStreak(); renderDashboard(); renderWeeklySummary(); renderHeatmap();
  renderWeightTracker(); renderWeightChart(); renderWorkoutHistory(); renderHabitList(); renderCycle(); renderBMI(); renderRecords();
}

function init() {
  initTheme();
  initMenu();
  initWorkoutForm();
  initWater();
  initWeightForm();
  initRangeTabs();
  initCycle();
  initUndo();
  
  initMeals();
  initInfusedWater();

  renderAll();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}

document.addEventListener("DOMContentLoaded", init);
