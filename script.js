let currentWeek = 1;
const totalWeeks = 6;

/* =========================
   INIT
========================= */
document.addEventListener("DOMContentLoaded", () => {
    initTasks();
    showWeek(currentWeek);
    safeUpdate;
});

/* =========================
   NAVIGATION
========================= */
function showWeek(index) {
    const weeks = document.querySelectorAll(".week");

    // activation des semaines (section0 exclue implicitement si elle n'est pas dans la liste logique)
    weeks.forEach((week, i) => {
        week.classList.remove("active");

        if (i === index - 1) {
            week.classList.add("active");
        }
    });

    const label = document.getElementById("weekLabel");

    // 🔥 SECTION 0 = cas spécial
    if (index - 1 === 0) {
        if (label) label.innerText = "📌 Matières à composer";
    } else {
        if (label) label.innerText = "📅 Semaine " + (index - 1);
    }

    // 🔥 GESTION AFFICHAGE STATS
    const stats = document.getElementById("weeklyStats");
    const section0 = document.getElementById("section0");

    const isSection0 = section0?.classList.contains("active");

    if (stats) {
        stats.style.display = isSection0 ? "none" : "block";
    }

    safeUpdate(); // pour mettre à jour les stats et le graphique lors du changement de semaine 
}

function nextWeek() {
    if (currentWeek < totalWeeks) {
        currentWeek++;
        showWeek(currentWeek);
    }
}

function prevWeek() {
    if (currentWeek > 1) {
        currentWeek--;
        showWeek(currentWeek);
    }
}

/* =========================
   INIT TASKS
========================= */
function initTasks() {
    const checkboxes = document.querySelectorAll(".task input[type='checkbox']");

    checkboxes.forEach(cb => {
        const id = cb.parentElement.getAttribute("data-id");

        cb.checked = localStorage.getItem(id) === "true";

        cb.addEventListener("change", () => {
            localStorage.setItem(id, cb.checked);
            safeUpdate();
        });
    });
}

/* =========================
   DAY CALC
========================= */
function calculateDay(day) {
    const tasks = day.querySelectorAll(".task input[type='checkbox']");

    let done = 0;
    tasks.forEach(t => { if (t.checked) done++; });

    let percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

    const display = day.querySelector(".day-percent");
    if (display) display.innerText = percent + "%";

    return { total: tasks.length, done };
}

/* =========================
   WEEK CALC + UPDATE
========================= */
function updateAllStats() {

    const activeWeek = document.querySelector(".week.active") || document.querySelector("#section0");
    if (!activeWeek) return;

    let total = 0;
    let done = 0;

    activeWeek.querySelectorAll(".day").forEach(day => {
        const r = calculateDay(day);
        total += r.total;
        done += r.done;
    });

    const percentWeek = total ? Math.round((done / total) * 100) : 0;

    const weekDone = document.getElementById("weekDone");
    const weekTotal = document.getElementById("weekTotal");
    const weekProgress = document.getElementById("weekProgress");

    if (weekDone) weekDone.innerText = done;
    if (weekTotal) weekTotal.innerText = total;
    if (weekProgress) weekProgress.innerText = percentWeek + "%";

    // 🔥 SAVE PROGRESSION WEEK
    localStorage.setItem("week_" + currentWeek, percentWeek);

    updateMotivation(percentWeek);
    updateRank(percentWeek);
    safeUpdate(); // pour mettre à jour le graphique si visible
}

let updateTimer;

function safeUpdate() {
    clearTimeout(updateTimer);

    updateTimer = setTimeout(() => {
        updateAllStats();
    }, 100);
}

/* =========================
   MOTIVATION (10% STEP)
========================= */
function updateMotivation(p) {

    const scoreEl = document.getElementById("weekScore");
    const msg = document.getElementById("weekMessage");
    const badge = document.getElementById("badgeContainer");

    if (!scoreEl || !msg || !badge) return;

    scoreEl.innerText = p + "%";
    badge.innerHTML = "";
    scoreEl.classList.remove("green-score");

    if (p >= 80) {
        scoreEl.classList.add("green-score");
        badge.innerHTML = `<div class="badge">🏆 DISCIPLINE EXTRÊME</div>`;
    }

    if (p < 10) msg.innerText = "⚠️ Démarrage faible";
    else if (p < 20) msg.innerText = "🧠 Réveille-toi";
    else if (p < 30) msg.innerText = "📉 Trop lent";
    else if (p < 40) msg.innerText = "📊 Continue";
    else if (p < 50) msg.innerText = "💪 Moyen";
    else if (p < 60) msg.innerText = "🔥 Bon rythme";
    else if (p < 70) msg.innerText = "🚀 Très solide";
    else if (p < 80) msg.innerText = "🏁 Presque parfait";
    else if (p < 90) msg.innerText = "🏆 Niveau élevé";
    else msg.innerText = "👑 EXCELLENCE ABSOLUE";
}

/* =========================
   RANK SYSTEM
========================= */
function updateRank(p) {

    const rankEl = document.getElementById("rankName");
    if (!rankEl) return;

    let rank = "Bronze";
    let cls = "rank-bronze";

    if (p >= 50) { rank = "Argent"; cls = "rank-argent"; }
    if (p >= 70) { rank = "Or"; cls = "rank-or"; }
    if (p >= 90) { rank = "Légende BTS"; cls = "rank-legende"; }

    rankEl.innerText = rank;
    rankEl.className = cls;
}

/* =========================
   GRAPH TOGGLE
========================= */
function toggleGraph() {
    const canvas = document.getElementById("progressChart");
    const wrapper = canvas?.parentElement;

    if (!canvas || !wrapper) return;

    const isHidden = wrapper.style.display === "none" || wrapper.style.display === "";

    if (isHidden) {
        wrapper.style.display = "block";

        // 🔥 important : attendre rendu DOM mobile
        requestAnimationFrame(() => {
            drawGraph();
        });

    } else {
        wrapper.style.display = "none";
    }
}

/* =========================
   GRAPH ULTRA PRO (RESPONSIVE + SAFE)
========================= */
function drawGraph() {
    const canvas = document.getElementById("progressChart");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    // 🔥 RESPONSIVE FIX (CRITIQUE)
    const width = canvas.offsetWidth;
    const height = 220;

    canvas.width = width;
    canvas.height = height;

    // 📊 DATA SAFE
    let data = [];

    for (let i = 1; i <= totalWeeks; i++) {
        let val = parseInt(localStorage.getItem("week_" + i));
        data.push(isNaN(val) ? 0 : val);
    }

    // si vide → éviter crash
    if (data.length === 0) return;

    ctx.clearRect(0, 0, width, height);

    /* =========================
       BACKGROUND GRADIENT
    ========================= */
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "rgba(37,99,235,0.25)");
    bg.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    /* =========================
       LINE GRAPH
    ========================= */
    ctx.beginPath();

    const stepX = width / (data.length - 1 || 1);

    data.forEach((val, i) => {
        const x = i * stepX;
        const y = height - (val / 100) * height;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.strokeStyle = "#00f5d4";
    ctx.lineWidth = 3;
    ctx.stroke();

    /* =========================
       POINTS (STYLE PRO)
    ========================= */
    data.forEach((val, i) => {
        const x = i * stepX;
        const y = height - (val / 100) * height;

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);

        ctx.fillStyle = val >= 80 ? "#22c55e" : "#60a5fa";
        ctx.fill();
    });

    /* =========================
       OBJECTIF LINE 80%
    ========================= */
    ctx.beginPath();
    const y80 = height - (0.8 * height);

    ctx.moveTo(0, y80);
    ctx.lineTo(width, y80);

    ctx.strokeStyle = "rgba(255,0,0,0.4)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.stroke();

    ctx.setLineDash([]);
}
/* =========================
   LIVE UPDATE
========================= */
document.addEventListener("change", e => {
    if (e.target.type === "checkbox") updateAllStats();
});

/* =========================
   LOCAL STORAGE SAFE
========================= */
window.addEventListener("beforeunload", () => {
    document.querySelectorAll(".task input[type='checkbox']").forEach(cb => {
        const id = cb.parentElement.getAttribute("data-id");
        localStorage.setItem(id, cb.checked);
    });
});

/* =========================
   SWIPE MOBILE
========================= */
let startX = 0;

document.addEventListener("touchstart", e => {
    startX = e.touches[0].clientX;
});

document.addEventListener("touchend", e => {
    let endX = e.changedTouches[0].clientX;

    if (startX - endX > 60) nextWeek();
    if (endX - startX > 60) prevWeek();
});

function updateSection0Stats() {

    const section0 = document.getElementById("section0");
    if (!section0 || !section0.classList.contains("active")) return;

    const checkboxes = section0.querySelectorAll(".task input[type='checkbox']");

    let total = checkboxes.length;
    let ready = 0;

    checkboxes.forEach(cb => {
        if (cb.checked) ready++;
    });

    const readyCount = document.getElementById("readyCount");
    const totalCount = document.getElementById("totalCount");
    const message = document.getElementById("section0Message");

    if (readyCount) readyCount.innerText = ready;
    if (totalCount) totalCount.innerText = total;

    let percent = total ? (ready / total) * 100 : 0;

    // 🔥 MESSAGES DYNAMIQUES
    if (percent === 0) {
        message.innerText = "⚠️ Tu dois commencer ton auto-évaluation";
    }
    else if (percent < 30) {
        message.innerText = "📉 Niveau faible, beaucoup de travail reste à faire";
    }
    else if (percent < 50) {
        message.innerText = "🧠 Niveau moyen, progression en cours";
    }
    else if (percent < 70) {
        message.innerText = "💪 Bon niveau, tu es sur la bonne voie";
    }
    else if (percent < 90) {
        message.innerText = "🔥 Très bon niveau, proche du BTS";
    }
    else {
        message.innerText = "🏆 EXCELLENT — prêt pour l’examen";
    }
}