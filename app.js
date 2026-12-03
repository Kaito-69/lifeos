
"use strict";

const STORAGE_KEY = "lifeos_hunter_v3";

const $ = id => document.getElementById(id);

const uid = () =>
    crypto.randomUUID?.() ||
    Date.now() + "-" + Math.random().toString(36).slice(2);

function dateKey(date = new Date()) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

const today = () => dateKey();

const money = n =>
    Math.round(Number(n) || 0).toLocaleString("en-US") + " ₮";

const sum = (items, field) =>
    items.reduce((total, item) =>
        total + (Number(item[field]) || 0), 0);

const esc = value => String(value ?? "").replace(
    /[&<>"']/g,
    c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]
);

const ranks = [
    { name: "E", xp: 0, color: "#94a3b8" },
    { name: "D", xp: 500, color: "#34d399" },
    { name: "C", xp: 1500, color: "#38bdf8" },
    { name: "B", xp: 3500, color: "#818cf8" },
    { name: "A", xp: 7500, color: "#a855f7" },
    { name: "S", xp: 15000, color: "#fbbf24" },
    { name: "SS", xp: 30000, color: "#fb923c" },
    { name: "SSS", xp: 60000, color: "#fb7185" },
    { name: "MONARCH", xp: 100000, color: "#c084fc" }
];

const defaultQuests = [
    { id: "q1", title: "7–9 цаг унтах", xp: 15, skill: "discipline" },
    { id: "q2", title: "Өдрийн төлөвлөгөө гаргах", xp: 10, skill: "discipline" },
    { id: "q3", title: "Хөдөлгөөн хийх", xp: 20, skill: "fitness" },
    { id: "q4", title: "Хооллолтоо төлөвлөх", xp: 20, skill: "fitness" },
    { id: "q5", title: "Англи хэл 30 минут", xp: 25, skill: "english" },
    { id: "q6", title: "Cybersecurity 30 минут", xp: 25, skill: "cyber" },
    { id: "q7", title: "Зардлаа бүртгэх", xp: 15, skill: "finance" },
    { id: "q8", title: "Утасны хэрэглээг хянах", xp: 15, skill: "discipline" },
    { id: "q9", title: "Арьс, шүдний арчилгаа", xp: 10, skill: "appearance" }
];

function initialState() {
    return {
        version: 3,
        profile: {
            name: "Hunter",
            age: 22,
            height: 175,
            weight: 90,
            targetWeight: 80,
            salary: 3051550,
            budget: 1300000,
            calorieTarget: 2200,
            proteinTarget: 140,
            waterTarget: 2.5
        },
        xpEvents: [],
        quests: defaultQuests.map(q => ({ ...q })),
        completed: {},
        workouts: [],
        nutrition: [],
        transactions: [],
        debts: [],
        studies: [],
        journals: [],
        appearance: [],
        goals: [],
        purchases: [],
        rewards: [
            { id: "r1", title: "Кино үзэх", cost: 100 },
            { id: "r2", title: "Gaming time", cost: 150 },
            { id: "r3", title: "Өөртөө бэлэг авах төлөвлөгөө", cost: 500 }
        ]
    };
}

function normalize(raw) {
    const base = initialState();

    if (!raw || typeof raw !== "object") {
        throw new Error("Өгөгдөл буруу байна");
    }

    if (raw.version !== 3) {
        throw new Error("LifeOS 3.0 backup шаардлагатай");
    }

    const result = {
        ...base,
        ...raw,
        profile: { ...base.profile, ...raw.profile }
    };

    for (const key of Object.keys(base)) {
        if (Array.isArray(base[key]) &&
            !Array.isArray(result[key])) {
            throw new Error("Буруу өгөгдөл: " + key);
        }
    }

    return result;
}

function load() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? normalize(JSON.parse(raw)) : initialState();
    } catch (error) {
        console.error(error);
        return initialState();
    }
}

let state = load();
let currentPage = "home";

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
        toast("Хадгалах боломжгүй байна. Backup хийнэ үү.");
        console.error(error);
    }
}

function toast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(
        () => $("toast").classList.remove("show"), 2500
    );
}

function totalXP() {
    return sum(state.xpEvents, "xp");
}

function level() {
    return Math.floor(totalXP() / 100) + 1;
}

function coins() {
    return Math.max(
        0,
        sum(state.xpEvents, "coins") -
        sum(state.purchases, "cost")
    );
}

function rank() {
    return [...ranks].reverse().find(r => totalXP() >= r.xp);
}

function award(key, xp, title, skill = "discipline") {
    if (state.xpEvents.some(event => event.key === key)) {
        return false;
    }

    const oldRank = rank().name;

    state.xpEvents.push({
        id: uid(),
        key,
        xp,
        coins: Math.floor(xp / 5),
        title,
        skill,
        date: today()
    });

    save();

    toast(
        rank().name !== oldRank
            ? "RANK UP! " + rank().name
            : "+" + xp + " XP · +" + Math.floor(xp / 5) + " Coin"
    );

    return true;
}

function dailyDone() {
    return state.completed[today()] || [];
}

function weekStart() {
    const date = new Date();
    date.setDate(date.getDate() - (date.getDay() + 6) % 7);
    return dateKey(date);
}

function thisWeek(items) {
    return items.filter(x =>
        x.date >= weekStart() && x.date <= today()
    );
}

function thisMonth(items) {
    return items.filter(x =>
        x.date?.startsWith(today().slice(0, 7))
    );
}

function streak() {
    const dates = new Set(
        state.xpEvents.filter(e => e.xp > 0).map(e => e.date)
    );

    let date = new Date();
    let count = 0;

    if (!dates.has(dateKey(date))) {
        date.setDate(date.getDate() - 1);
    }

    while (dates.has(dateKey(date))) {
        count++;
        date.setDate(date.getDate() - 1);
    }

    return count;
}

function progress(value, target) {
    const percent = Math.max(
        0, Math.min(100, target > 0 ? value / target * 100 : 0)
    );

    return `<div class="progress">
        <span style="width:${percent}%"></span>
    </div>`;
}

function card(title, body, extra = "") {
    return `<section class="card ${extra}">
        <h3>${esc(title)}</h3>${body}
    </section>`;
}

function stat(title, value, note = "") {
    return `<div class="card">
        <div class="muted">${esc(title)}</div>
        <div class="big">${esc(value)}</div>
        <small class="muted">${esc(note)}</small>
    </div>`;
}

function field(name, label, type = "text", value = "", extra = "") {
    return `<label>${esc(label)}
        <input name="${name}" type="${type}"
        value="${esc(value)}" ${extra} required>
    </label>`;
}

function select(name, label, options) {
    return `<label>${esc(label)}
        <select name="${name}">
            ${options.map(x =>
                `<option value="${esc(x[0])}">${esc(x[1])}</option>`
            ).join("")}
        </select>
    </label>`;
}

function form(id, content, label = "Хадгалах") {
    return `<form id="${id}">
        ${content}
        <button class="btn primary" type="submit">
            ${esc(label)}
        </button>
    </form>`;
}

function bindForm(id, callback) {
    const node = $(id);
    if (!node) return;

    node.addEventListener("submit", event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(node));
        try {
            callback(values);
            save();
            render();
        } catch (error) {
            toast(error.message);
        }
    });
}

function number(value, min = 0, max = Infinity) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < min || n > max) {
        throw new Error("Тоон утгаа шалгана уу");
    }
    return n;
}

function empty() {
    return `<p class="muted">Одоогоор бүртгэл байхгүй.</p>`;
}

function history(items, renderer) {
    return items.length
        ? [...items].reverse().map(renderer).join("")
        : empty();
}

function rowItem(title, subtitle, right = "") {
    return `<div class="item row">
        <div>
            <strong>${esc(title)}</strong>
            <div class="muted">${esc(subtitle)}</div>
        </div>
        <div>${right}</div>
    </div>`;
}

function financeStats() {
    const tx = thisMonth(state.transactions);
    const income = sum(tx.filter(x => x.type === "income"), "amount");
    const expense = sum(tx.filter(x => x.type === "expense"), "amount");
    const debt = sum(state.debts, "balance");

    return { income, expense, debt, balance: income - expense };
}

function renderHome() {
    const r = rank();
    const next = ranks.find(x => x.xp > totalXP());
    const f = financeStats();
    const done = dailyDone().length;

    $("content").innerHTML = `
        <section class="card hero">
            <div class="row">
                <div>
                    <div class="muted">HUNTER STATUS</div>
                    <div class="rank" style="color:${r.color}">
                        ${r.name}
                    </div>
                    <h2>LEVEL ${level()}</h2>
                    <div>${esc(state.profile.name)}</div>
                </div>
                <div>
                    <div class="big">${totalXP()} XP</div>
                    <div class="gold">${coins()} COIN</div>
                </div>
            </div>
            ${progress(totalXP() % 100, 100)}
            <small>${totalXP() % 100}/100 XP · Next Level</small>
            <hr style="border:0;border-top:1px solid #ffffff18">
            ${next
                ? `Дараагийн Rank: ${next.name}
                   · ${next.xp - totalXP()} XP үлдсэн
                   ${progress(totalXP() - r.xp, next.xp - r.xp)}`
                : "MONARCH — Дээд зэрэглэл"}
        </section>

        <div class="grid four">
            ${stat("Өнөөдрийн Quest", done + "/" + state.quests.length)}
            ${stat("Streak", streak() + " өдөр")}
            ${stat("Биеийн жин", state.profile.weight + " кг")}
            ${stat("Нийт өр", money(f.debt))}
        </div>

        <br>

        <div class="grid two">
            ${card("TODAY'S QUEST", questList())}
            ${card("SYSTEM COACH", coach())}
        </div>

        <br>

        <div class="grid three">
            ${stat("7 хоногийн дасгал", thisWeek(state.workouts).length)}
            ${stat("Суралцсан минут", sum(thisWeek(state.studies), "minutes"))}
            ${stat("Сарын зарлага", money(f.expense))}
        </div>
    `;
}

function questList() {
    return state.quests.map(q => {
        const done = dailyDone().includes(q.id);

        return `<div class="item row ${done ? "quest-done" : ""}">
            <input type="checkbox"
                data-quest="${esc(q.id)}"
                ${done ? "checked disabled" : ""}>
            <div style="flex:1">
                <strong>${esc(q.title)}</strong>
                <div class="muted">${esc(q.skill)}</div>
            </div>
            <span class="green">+${q.xp} XP</span>
        </div>`;
    }).join("") || empty();
}

function completeQuest(id) {
    const quest = state.quests.find(q => q.id === id);
    if (!quest || dailyDone().includes(id)) return;

    state.completed[today()] = [...dailyDone(), id];

    award(
        "quest:" + today() + ":" + id,
        quest.xp,
        quest.title,
        quest.skill
    );

    if (state.quests.length &&
        state.quests.every(q => dailyDone().includes(q.id))) {
        award("all:" + today(), 50, "All Daily Quests");
    }

    save();
    render();
}

function renderQuests() {
    $("content").innerHTML = `
        ${card("DAILY QUEST", `
            <p>${dailyDone().length} / ${state.quests.length} биелсэн</p>
            ${progress(dailyDone().length, state.quests.length)}
            ${questList()}
        `)}

        ${card("Custom Quest", form("questForm",
            field("title", "Даалгавар") +
            select("skill", "Ангилал", skillOptions()) +
            select("xp", "Хүндрэлийн түвшин", [
                ["10", "Easy — 10 XP"],
                ["20", "Normal — 20 XP"],
                ["35", "Hard — 35 XP"],
                ["50", "Elite — 50 XP"]
            ]),
            "Даалгавар нэмэх"
        ))}

        ${card("Даалгавар удирдах",
            state.quests.map(q =>
                rowItem(q.title, q.xp + " XP",
                    `<button class="btn danger"
                        data-delete="quests"
                        data-id="${esc(q.id)}">Устгах</button>`
                )
            ).join("")
        )}
    `;

    bindForm("questForm", v => {
        state.quests.push({
            id: uid(),
            title: v.title.trim(),
            skill: v.skill,
            xp: number(v.xp, 10, 50)
        });
    });
}

function skillOptions() {
    return [
        ["fitness", "Fitness"],
        ["english", "English"],
        ["cyber", "Cybersecurity"],
        ["finance", "Finance"],
        ["discipline", "Discipline"],
        ["appearance", "Appearance"]
    ];
}

function skillXP(skill) {
    return sum(
        state.xpEvents.filter(e => e.skill === skill), "xp"
    );
}

function renderSkills() {
    $("content").innerHTML = `
        <div class="grid two">
            ${skillOptions().map(([id, name]) => {
                const xp = skillXP(id);
                return card(name, `
                    <div class="big">LEVEL ${Math.floor(xp / 250) + 1}</div>
                    <p>${xp} Skill XP</p>
                    ${progress(xp % 250, 250)}
                    <small class="muted">
                        ${250 - xp % 250} XP дараагийн түвшинд
                    </small>
                `);
            }).join("")}
        </div>
        <br>
        ${card("Cybersecurity Roadmap",
            roadmap([
                "Networking fundamentals",
                "Linux & Windows",
                "Splunk & SPL",
                "Incident Response",
                "Threat Hunting",
                "Python & API",
                "SOAR Automation"
            ], "cyber")
        )}
        ${card("English Roadmap",
            roadmap([
                "A1 Foundations",
                "A2 Everyday English",
                "B1 Conversation",
                "B2 Professional English",
                "C1 Advanced",
                "C2 Mastery"
            ], "english")
        )}
        <p class="muted">
            Skill XP нь дадал, оролцоог хэмжинэ.
            Мэргэжлийн чадвар эсвэл CEFR түвшний баталгаа биш.
        </p>
    `;
}

function roadmap(items, skill) {
    const xp = skillXP(skill);

    return items.map((name, i) =>
        rowItem(name,
            "Шаардлага: " + i * 500 + " Skill XP",
            xp >= i * 500
                ? '<span class="green">UNLOCKED</span>'
                : "LOCKED"
        )
    ).join("");
}

function bosses() {
    return [
        {
            id: "iron",
            name: "Iron Body",
            value: new Set(thisWeek(state.workouts).map(x => x.date)).size,
            target: 3,
            xp: 150
        },
        {
            id: "english",
            name: "English Hunter",
            value: sum(thisWeek(state.studies.filter(x =>
                x.category === "english")), "minutes"),
            target: 150,
            xp: 150
        },
        {
            id: "cyber",
            name: "Cyber Guardian",
            value: sum(thisWeek(state.studies.filter(x =>
                x.category === "cyber")), "minutes"),
            target: 180,
            xp: 200
        },
        {
            id: "discipline",
            name: "Discipline Trial",
            value: new Set(thisWeek(state.xpEvents)
                .filter(x => x.xp > 0).map(x => x.date)).size,
            target: 5,
            xp: 250
        }
    ];
}

function renderBoss() {
    $("content").innerHTML = `
        ${card("WEEKLY BOSS FIGHT", `
            <p class="muted">Эхэлсэн: ${weekStart()}</p>
            ${bosses().map(b => {
                const key = "boss:" + weekStart() + ":" + b.id;
                const claimed = state.xpEvents.some(x => x.key === key);

                return `<div class="item">
                    <div class="row">
                        <strong>${b.name}</strong>
                        <span>${b.value}/${b.target}</span>
                    </div>
                    ${progress(b.value, b.target)}
                    <div class="row">
                        <span class="green">+${b.xp} XP</span>
                        <button class="btn primary"
                            data-boss="${b.id}"
                            ${claimed || b.value < b.target ? "disabled" : ""}>
                            ${claimed ? "CLAIMED" : "Шагнал авах"}
                        </button>
                    </div>
                </div>`;
            }).join("")}
        `)}
    `;
}

function claimBoss(id) {
    const b = bosses().find(x => x.id === id);
    if (!b || b.value < b.target) return;

    award(
        "boss:" + weekStart() + ":" + id,
        b.xp,
        b.name
    );
    render();
}

function renderFitness() {
    $("content").innerHTML = `
        <div class="grid three">
            ${stat("Одоогийн жин", state.profile.weight + " кг")}
            ${stat("Зорилтот жин", state.profile.targetWeight + " кг")}
            ${stat("Нийт дасгалын өдөр",
                new Set(state.workouts.map(x => x.date)).size)}
        </div>
        <br>
        <div class="grid two">
            ${card("Дасгал бүртгэх", form("workoutForm",
                field("exercise", "Дасгалын нэр") +
                field("sets", "Сет", "number", 3, 'min="1" max="30"') +
                field("reps", "Давталт", "number", 12, 'min="1" max="100"') +
                field("weight", "Ачаалал (кг)", "number", 0, 'min="0" step="0.1"') +
                field("minutes", "Хугацаа (минут)", "number", 15, 'min="1" max="300"')
            ))}
            ${card("Биеийн жин шинэчлэх", form("weightForm",
                field("weight", "Жин (кг)", "number",
                    state.profile.weight, 'min="20" max="350" step="0.1"')
            ))}
        </div>
        <br>
        ${card("Дасгалын түүх", history(state.workouts, w =>
            rowItem(w.exercise,
                w.date + " · " + w.sets + "×" + w.reps +
                " · " + w.weight + " кг",
                esc(w.minutes) + " мин")
        ))}
    `;

    bindForm("workoutForm", v => {
        state.workouts.push({
            id: uid(),
            date: today(),
            exercise: v.exercise.trim(),
            sets: number(v.sets, 1, 30),
            reps: number(v.reps, 1, 100),
            weight: number(v.weight, 0, 1000),
            minutes: number(v.minutes, 1, 300)
        });

        award("workout:" + today(), 50, "Workout day", "fitness");
    });

    bindForm("weightForm", v => {
        state.profile.weight = number(v.weight, 20, 350);
    });
}

function renderNutrition() {
    const meals = state.nutrition.filter(x => x.date === today());
    const kcal = sum(meals, "calories");
    const protein = sum(meals, "protein");
    const water = sum(meals, "water");

    $("content").innerHTML = `
        <div class="grid three">
            ${stat("Калори", kcal + " kcal",
                "Зорилго: " + state.profile.calorieTarget)}
            ${stat("Уураг", protein + " г",
                "Зорилго: " + state.profile.proteinTarget)}
            ${stat("Ус", water.toFixed(2) + " л",
                "Зорилго: " + state.profile.waterTarget)}
        </div>
        <br>
        ${card("Хоол, ус бүртгэх", form("mealForm",
            field("name", "Хоол эсвэл усны нэр") +
            field("calories", "Калори", "number", 0, 'min="0"') +
            field("protein", "Уураг (г)", "number", 0, 'min="0" step="0.1"') +
            field("carbs", "Нүүрс ус (г)", "number", 0, 'min="0" step="0.1"') +
            field("fat", "Өөх тос (г)", "number", 0, 'min="0" step="0.1"') +
            field("water", "Ус (литр)", "number", 0, 'min="0" step="0.1"')
        ))}
        ${card("Өнөөдрийн хооллолт", history(meals, m =>
            rowItem(m.name,
                m.protein + "г уураг · " + m.water + "л ус",
                m.calories + " kcal")
        ))}
    `;

    bindForm("mealForm", v => {
        state.nutrition.push({
            id: uid(),
            date: today(),
            name: v.name.trim(),
            calories: number(v.calories, 0, 10000),
            protein: number(v.protein, 0, 1000),
            carbs: number(v.carbs, 0, 2000),
            fat: number(v.fat, 0, 1000),
            water: number(v.water, 0, 5)
        });

        award("nutrition:" + today(), 10, "Nutrition log", "fitness");
    });
}

function renderFinance() {
    const f = financeStats();

    $("content").innerHTML = `
        <div class="grid four">
            ${stat("Сарын орлого", money(f.income))}
            ${stat("Сарын зарлага", money(f.expense))}
            ${stat("Сарын цэвэр урсгал", money(f.balance))}
            ${stat("Үлдэгдэл өр", money(f.debt))}
        </div>
        <br>
        ${card("Сарын төсөв",
            money(f.expense) + " / " + money(state.profile.budget) +
            progress(f.expense, state.profile.budget)
        )}
        <div class="grid two">
            ${card("Гүйлгээ бүртгэх", form("transactionForm",
                select("type", "Төрөл", [
                    ["income", "Орлого"],
                    ["expense", "Зарлага"]
                ]) +
                select("category", "Ангилал", [
                    ["salary", "Цалин"],
                    ["food", "Хоол"],
                    ["fuel", "Шатахуун"],
                    ["gym", "Fitness"],
                    ["debt", "Зээл"],
                    ["family", "Гэр бүл"],
                    ["shopping", "Худалдан авалт"],
                    ["other", "Бусад"]
                ]) +
                field("amount", "Дүн (₮)", "number", "", 'min="1"') +
                field("note", "Тайлбар")
            ))}
            ${card("Өр нэмэх", form("debtForm",
                field("name", "Зээлийн нэр") +
                field("balance", "Үлдэгдэл өр", "number", "", 'min="1"')
            ))}
        </div>
        <br>
        ${card("Өрийн удирдлага", state.debts.map(d =>
            rowItem(d.name, money(d.balance),
                `<button class="btn"
                    data-pay="${esc(d.id)}">Төлөх</button>`
            )
        ).join("") || empty())}
        ${card("Гүйлгээний түүх", history(state.transactions, t =>
            rowItem(t.note, t.date + " · " + t.category,
                `<span class="${t.type === "income" ? "green" : "red"}">
                    ${t.type === "income" ? "+" : "-"}${money(t.amount)}
                </span>`
            )
        ))}
    `;

    bindForm("transactionForm", v => {
        state.transactions.push({
            ...v,
            id: uid(),
            date: today(),
            amount: number(v.amount, 1)
        });

        award("finance:" + today(), 15, "Finance log", "finance");
    });

    bindForm("debtForm", v => {
        state.debts.push({
            id: uid(),
            name: v.name.trim(),
            balance: number(v.balance, 1)
        });
    });
}

function payDebt(id) {
    const debt = state.debts.find(x => x.id === id);
    if (!debt || debt.balance <= 0) return;

    const raw = prompt("Төлөх дүн. Үлдэгдэл: " + money(debt.balance));
    if (raw === null) return;

    try {
        const amount = number(raw, 1, debt.balance);

        debt.balance -= amount;

        state.transactions.push({
            id: uid(),
            date: today(),
            type: "expense",
            category: "debt",
            amount,
            note: debt.name + " төлөлт"
        });

        award("debt:" + today(), 20, "Debt payment", "finance");

        save();
        render();
    } catch (error) {
        toast(error.message);
    }
}

function renderStudy(category) {
    const records = state.studies.filter(x => x.category === category);
    const title = category === "cyber" ? "Cybersecurity" : "English";

    const topics = category === "cyber"
        ? [
            ["Networking", "Networking"],
            ["Linux", "Linux"],
            ["Windows", "Windows"],
            ["Splunk", "Splunk / SPL"],
            ["IR", "Incident Response"],
            ["Threat Hunting", "Threat Hunting"],
            ["Python", "Python / Automation"],
            ["Lab", "Authorized Lab / CTF"]
        ]
        : [
            ["Speaking", "Speaking"],
            ["Listening", "Listening"],
            ["Reading", "Reading"],
            ["Writing", "Writing"],
            ["Vocabulary", "Vocabulary"],
            ["Grammar", "Grammar"]
        ];

    $("content").innerHTML = `
        <div class="grid three">
            ${stat("Нийт минут", sum(records, "minutes"))}
            ${stat("7 хоног", sum(thisWeek(records), "minutes") + " мин")}
            ${stat("Skill XP", skillXP(category))}
        </div>
        <br>
        ${card(title + " бүртгэл", form("studyForm",
            select("topic", "Сэдэв", topics) +
            field("minutes", "Хугацаа (минут)", "number",
                30, 'min="1" max="480"') +
            `<label>Юу сурсан бэ?
                <textarea name="note" required></textarea>
            </label>`
        ))}
        ${card("Суралцсан түүх", history(records, x =>
            rowItem(x.topic, x.date + " · " + x.note,
                x.minutes + " мин")
        ))}
    `;

    bindForm("studyForm", v => {
        const minutes = number(v.minutes, 1, 480);
        const key = "study:" + category + ":" + today();

        state.studies.push({
            id: uid(),
            date: today(),
            category,
            topic: v.topic,
            minutes,
            note: v.note
        });

        const dailyMinutes = sum(
            state.studies.filter(x =>
                x.category === category && x.date === today()
            ), "minutes"
        );

        // 30 минут тутамд XP, өдөрт дээд тал нь 60 XP.
        const eligible = Math.min(60, Math.floor(dailyMinutes / 30) * 25);
        const existing = sum(state.xpEvents.filter(e =>
            e.key.startsWith(key + ":")), "xp");

        if (eligible > existing) {
            award(
                key + ":" + eligible,
                eligible - existing,
                title + " study",
                category
            );
        }
    });
}

function renderAppearance() {
    $("content").innerHTML = `
        ${card("Appearance & Grooming", form("appearanceForm",
            select("category", "Арчилгаа", [
                ["Skin", "Арьс"],
                ["Hair", "Үс"],
                ["Dental", "Шүд"],
                ["Style", "Хувцаслалт"],
                ["Grooming", "Бусад арчилгаа"]
            ]) +
            field("note", "Хийсэн зүйл")
        ))}
        ${card("Арчилгааны түүх", history(state.appearance, x =>
            rowItem(x.category, x.date + " · " + x.note)
        ))}
    `;

    bindForm("appearanceForm", v => {
        state.appearance.push({
            id: uid(),
            date: today(),
            ...v
        });

        award(
            "appearance:" + today(),
            10,
            "Daily grooming",
            "appearance"
        );
    });
}

function renderJournal() {
    const j = state.journals.find(x => x.date === today());

    $("content").innerHTML = `
        ${card("Daily Journal", form("journalForm",
            field("sleep", "Унтсан цаг", "number",
                j?.sleep ?? 7, 'min="0" max="24" step="0.1"') +
            field("energy", "Энерги (1–10)", "number",
                j?.energy ?? 5, 'min="1" max="10"') +
            field("mood", "Сэтгэл санаа (1–10)", "number",
                j?.mood ?? 5, 'min="1" max="10"') +
            field("phone", "Утас ашигласан цаг", "number",
                j?.phone ?? 3, 'min="0" max="24" step="0.1"') +
            `<label>Өнөөдөр юу сайн байсан бэ?
                <textarea name="note">${esc(j?.note || "")}</textarea>
            </label>
            <label>Маргааш юуг сайжруулах вэ?
                <textarea name="improve">${esc(j?.improve || "")}</textarea>
            </label>`
        ))}
        ${card("Тэмдэглэлийн түүх", history(state.journals, x =>
            rowItem(x.date,
                "Нойр " + x.sleep + "ц · Энерги " +
                x.energy + "/10 · " + x.note)
        ))}
    `;

    bindForm("journalForm", v => {
        const entry = {
            id: j?.id || uid(),
            date: today(),
            sleep: number(v.sleep, 0, 24),
            energy: number(v.energy, 1, 10),
            mood: number(v.mood, 1, 10),
            phone: number(v.phone, 0, 24),
            note: v.note,
            improve: v.improve
        };

        state.journals = state.journals.filter(
            x => x.date !== today()
        );

        state.journals.push(entry);

        award("journal:" + today(), 10, "Daily Journal");
    });
}

function renderGoals() {
    $("content").innerHTML = `
        ${card("Шинэ зорилго", form("goalForm",
            field("title", "Зорилгын нэр") +
            field("target", "Зорилтот хэмжээ", "number", 100, 'min="1"') +
            field("unit", "Хэмжих нэгж") +
            field("deadline", "Дуусах хугацаа", "date", today())
        ))}
        ${card("Миний зорилгууд", state.goals.map(g =>
            `<div class="item">
                <div class="row">
                    <strong>${esc(g.title)}</strong>
                    <small>${esc(g.deadline)}</small>
                </div>
                ${g.current}/${g.target} ${esc(g.unit)}
                ${progress(g.current, g.target)}
                <button class="btn" data-goal="${esc(g.id)}">
                    Ахиц шинэчлэх
                </button>
            </div>`
        ).join("") || empty())}
    `;

    bindForm("goalForm", v => {
        state.goals.push({
            id: uid(),
            title: v.title,
            target: number(v.target, 1),
            unit: v.unit,
            deadline: v.deadline,
            current: 0
        });
    });
}

function updateGoal(id) {
    const g = state.goals.find(x => x.id === id);
    if (!g) return;

    const raw = prompt("Одоогийн нийт ахиц", g.current);
    if (raw === null) return;

    try {
        g.current = number(raw, 0);

        if (g.current >= g.target) {
            award("goal:" + id, 100, g.title);
        }

        save();
        render();
    } catch (error) {
        toast(error.message);
    }
}

function renderShop() {
    $("content").innerHTML = `
        ${card("SYSTEM COIN", `
            <div class="big gold">${coins()} C</div>
            <p class="muted">
                Coin зарцуулахад XP болон Rank буурахгүй.
                Бодит худалдан авалт автоматаар хийгдэхгүй.
            </p>
        `)}
        ${card("Reward Shop", state.rewards.map(r =>
            rowItem(r.title, r.cost + " Coin",
                `<button class="btn primary"
                    data-buy="${esc(r.id)}"
                    ${coins() < r.cost ? "disabled" : ""}>
                    Авах
                </button>`
            )
        ).join(""))}
        ${card("Өөрийн шагнал нэмэх", form("rewardForm",
            field("title", "Шагналын нэр") +
            field("cost", "Coin үнэ", "number", 100, 'min="1"')
        ))}
        ${card("Авсан шагнал", history(state.purchases, x =>
            rowItem(x.title, x.date, x.cost + " C")
        ))}
    `;

    bindForm("rewardForm", v => {
        state.rewards.push({
            id: uid(),
            title: v.title,
            cost: number(v.cost, 1)
        });
    });
}

function buyReward(id) {
    const r = state.rewards.find(x => x.id === id);

    if (!r || coins() < r.cost) return;

    if (!confirm(r.title + " — " + r.cost + " Coin зарцуулах уу?")) {
        return;
    }

    state.purchases.push({
        id: uid(),
        date: today(),
        title: r.title,
        cost: r.cost
    });

    save();
    render();
    toast("Reward unlocked!");
}

function coach() {
    const messages = [];
    const journals = [...state.journals].sort(
        (a, b) => b.date.localeCompare(a.date)
    );
    const latest = journals[0];
    const f = financeStats();

    if (!latest) {
        messages.push("Нойр, энерги, утасны хэрэглээгээ бүртгэж эхэл.");
    } else {
        if (latest.sleep < 7) {
            messages.push(
                "Нойр дутуу байна. Өнөөдөр ачааллаа тохируулж, 7–9 цаг унтахыг зорь."
            );
        }

        if (latest.energy <= 4) {
            messages.push(
                "Энерги бага байна. Хөнгөн хөдөлгөөн болон амралтыг сонго."
            );
        }

        if (latest.phone > 3) {
            messages.push(
                "Утасны хэрэглээг маргааш 30 минутаар бууруулахыг оролд."
            );
        }
    }

    if (f.expense > state.profile.budget * .8) {
        messages.push(
            "Сарын төсвийн 80%-д хүрсэн байна. Шаардлагагүй зардлаа хяна."
        );
    }

    if (f.debt > 0) {
        messages.push(
            "Өрийн үлдэгдэлтэй байна. Төлөлтийн төлөвлөгөөгөө шалга."
        );
    }

    if (sum(thisWeek(state.studies.filter(x =>
        x.category === "english")), "minutes") < 150) {
        messages.push("Англи хэлний 30 минутын дадлага төлөвлө.");
    }

    if (sum(thisWeek(state.studies.filter(x =>
        x.category === "cyber")), "minutes") < 180) {
        messages.push("Cybersecurity-ийн нэг сэдвийг практикт турш.");
    }

    if (!messages.length) {
        messages.push("Одоогийн дадлаа тогтвортой үргэлжлүүл.");
    }

    return messages.map(x =>
        `<div class="item">◈ ${esc(x)}</div>`
    ).join("");
}

function xpChart() {
    const days = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const key = dateKey(date);

        days.push({
            label: key.slice(5),
            xp: sum(state.xpEvents.filter(e => e.date === key), "xp")
        });
    }

    const max = Math.max(1, ...days.map(x => x.xp));

    return `<div class="chart">
        ${days.map(d =>
            `<div class="chart-column">
                <small>${d.xp}</small>
                <div class="chart-bar"
                    style="height:${d.xp / max * 110}px"></div>
                <small>${d.label}</small>
            </div>`
        ).join("")}
    </div>`;
}

function renderAnalytics() {
    const weekly = thisWeek(state.xpEvents);
    const monthly = thisMonth(state.xpEvents);

    $("content").innerHTML = `
        <div class="grid three">
            ${stat("Нийт XP", totalXP())}
            ${stat("7 хоногийн XP", sum(weekly, "xp"))}
            ${stat("Сарын XP", sum(monthly, "xp"))}
        </div>
        <br>
        ${card("Сүүлийн 7 хоногийн XP", xpChart())}
        ${card("Skill Distribution", skillOptions().map(([id, name]) =>
            `<div class="item">
                <div class="row">
                    <strong>${name}</strong>
                    <span>${skillXP(id)} XP</span>
                </div>
                ${progress(skillXP(id), Math.max(1, totalXP()))}
            </div>`
        ).join(""))}
        ${card("Rank Progression", ranks.map(r =>
            rowItem(r.name, r.xp.toLocaleString() + " XP",
                totalXP() >= r.xp
                    ? '<span class="green">UNLOCKED</span>'
                    : "LOCKED"
            )
        ).join(""))}
        ${card("XP History", history(state.xpEvents.slice(-100), e =>
            rowItem(e.title, e.date + " · " + e.skill,
                `<span class="green">+${e.xp} XP</span>`)
        ))}
    `;
}

function renderSettings() {
    const p = state.profile;

    $("content").innerHTML = `
        ${card("Hunter Profile", form("profileForm",
            field("name", "Hunter нэр", "text", p.name) +
            field("age", "Нас", "number", p.age, 'min="18" max="120"') +
            field("height", "Өндөр (см)", "number", p.height, 'min="80" max="250"') +
            field("weight", "Жин (кг)", "number", p.weight, 'step="0.1"') +
            field("targetWeight", "Зорилтот жин", "number", p.targetWeight, 'step="0.1"') +
            field("salary", "Цэвэр цалин", "number", p.salary, 'min="0"') +
            field("budget", "Сарын төсөв", "number", p.budget, 'min="0"') +
            field("calorieTarget", "Калорийн зорилго", "number", p.calorieTarget) +
            field("proteinTarget", "Уургийн зорилго (г)", "number", p.proteinTarget) +
            field("waterTarget", "Усны зорилго (л)", "number", p.waterTarget, 'step="0.1"')
        ))}
        ${card("Cloud Account", `
            <p id="cloudStatus" class="muted">Cloud тохиргоог шалгаж байна.</p>
            <label>Email
                <input id="cloudEmail" type="email">
            </label>
            <label>Password
                <input id="cloudPassword" type="password"
                    autocomplete="current-password">
            </label>
            <div class="row wrap">
                <button class="btn" data-cloud="signup">Бүртгүүлэх</button>
                <button class="btn primary" data-cloud="login">Нэвтрэх</button>
                <button class="btn" data-cloud="logout">Гарах</button>
                <button class="btn" data-cloud="upload">Cloud Save</button>
                <button class="btn" data-cloud="download">Cloud Restore</button>
            </div>
        `)}
        ${card("Backup & Restore", `
            <div class="row wrap">
                <button class="btn primary" id="exportButton">
                    JSON Backup
                </button>
                <button class="btn" id="importButton">
                    Restore Backup
                </button>
                <input id="importFile" type="file"
                    accept=".json,application/json" hidden>
            </div>
        `)}
        ${card("Reset System", `
            <p class="red">Бүх local бүртгэлийг устгана.</p>
            <button class="btn danger" id="resetButton">
                Reset LifeOS
            </button>
        `)}
    `;

    bindForm("profileForm", v => {
        state.profile = {
            name: v.name,
            age: number(v.age, 18, 120),
            height: number(v.height, 80, 250),
            weight: number(v.weight, 20, 350),
            targetWeight: number(v.targetWeight, 20, 350),
            salary: number(v.salary, 0),
            budget: number(v.budget, 0),
            calorieTarget: number(v.calorieTarget, 1),
            proteinTarget: number(v.proteinTarget, 1),
            waterTarget: number(v.waterTarget, 0.1, 10)
        };
    });

    $("exportButton").onclick = exportBackup;
    $("importButton").onclick = () => $("importFile").click();

    $("importFile").onchange = async event => {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const incoming = normalize(JSON.parse(await file.text()));

            if (confirm("Одоогийн өгөгдлийг backup-аар солих уу?")) {
                state = incoming;
                save();
                render();
                toast("Backup сэргээгдлээ");
            }
        } catch (error) {
            toast(error.message);
        }
    };

    $("resetButton").onclick = () => {
        if (!confirm("Бүх local өгөгдлийг устгах уу?")) return;
        if (!confirm("Энэ үйлдлийг буцаах боломжгүй. Үргэлжлүүлэх үү?")) return;

        state = initialState();
        save();
        render();
    };

    window.lifeCloud?.status();
}

function exportBackup() {
    const blob = new Blob(
        [JSON.stringify(state, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "LifeOS-backup-" + today() + ".json";
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const pages = {
    home: ["Dashboard", renderHome],
    quests: ["Daily Quest", renderQuests],
    skills: ["Skill Tree", renderSkills],
    boss: ["Boss Fight", renderBoss],
    fitness: ["Fitness", renderFitness],
    nutrition: ["Nutrition", renderNutrition],
    finance: ["Санхүү", renderFinance],
    english: ["English", () => renderStudy("english")],
    cyber: ["Cybersecurity", () => renderStudy("cyber")],
    appearance: ["Appearance", renderAppearance],
    journal: ["Daily Journal", renderJournal],
    goals: ["Зорилго", renderGoals],
    shop: ["Reward Shop", renderShop],
    analytics: ["Analytics", renderAnalytics],
    settings: ["Тохиргоо", renderSettings]
};

function render() {
    $("pageTitle").textContent = pages[currentPage][0];
    $("headerRank").textContent = rank().name + "-RANK";
    $("headerRank").style.color = rank().color;
    $("headerCoin").textContent = coins() + " C";

    document.querySelectorAll("[data-page]").forEach(button => {
        button.classList.toggle(
            "active", button.dataset.page === currentPage
        );
    });

    pages[currentPage][1]();
}

function navigate(page) {
    if (!pages[page]) return;

    currentPage = page;
    $("sidebar").classList.remove("open");
    render();
    window.scrollTo(0, 0);
}

document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;

    const d = button.dataset;

    if (d.page) navigate(d.page);
    if (d.boss) claimBoss(d.boss);
    if (d.pay) payDebt(d.pay);
    if (d.goal) updateGoal(d.goal);
    if (d.buy) buyReward(d.buy);

    if (d.delete === "quests") {
        if (confirm("Даалгаврыг устгах уу?")) {
            state.quests = state.quests.filter(x => x.id !== d.id);
            save();
            render();
        }
    }

    if (d.cloud) {
        if (!window.lifeCloud) {
            toast("Cloud одоогоор холбогдоогүй");
        } else {
            window.lifeCloud.run(d.cloud);
        }
    }
});

document.addEventListener("change", event => {
    if (event.target.dataset.quest && event.target.checked) {
        completeQuest(event.target.dataset.quest);
    }
});

$("menuButton").onclick = () =>
    $("sidebar").classList.toggle("open");

window.lifeOS = {
    getState: () => JSON.parse(JSON.stringify(state)),
    restore: incoming => {
        state = normalize(incoming);
        save();
        render();
    },
    toast
};

let lastDate = today();

setInterval(() => {
    if (lastDate !== today()) {
        lastDate = today();
        render();
    }
}, 30000);

render();
