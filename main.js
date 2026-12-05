/**
 * ============================================================================
 * データクリーニング工場 — 『つみべん生物』風 ポケットデータ洗濯端末 (main.js)
 * - 漆黒筐体×ネオン黄枠×ピンク世代バッジ＋方眼LCD内「ダストっち」4段階進化
 * - 物理ボタン(A:あわ撫で / B:1行テスト豆知識 / C:虎の巻)＋BGMデフォルトOFF
 * - 工程1〜5完全継承 ＋ 最終品質検査8問の文長均等化＆均等バランスシャッフル
 * ============================================================================
 */
'use strict';

// ============================================================================
// 1. オーディオ管理（BGMデフォルトOFF・効果音ON・完全オリジナルWeb Audio合成）
// ============================================================================
const legoAudio = new LegoSoundEngine();
let seEnabled = true;
let bgmEnabled = false;
let bgmTimerId = null;
let bgmStep = 0;

function ensureAudioCtx() {
    legoAudio.initCtx();
    return legoAudio.ctx;
}

function playSe(type) {
    if (!seEnabled) return;
    legoAudio.isMuted = false;
    switch (type) {
        case 'click':   legoAudio.playClick(); break;
        case 'ok':      legoAudio.playSuccess(); break;
        case 'stamp':   legoAudio.playLightOn(); break;
        case 'wash':    legoAudio.playArpeggio([392, 493.88, 587.33, 783.99]); break;
        case 'ng':      legoAudio.playAlert(); break;
        case 'harisen': legoAudio.playHarisen(); break;
        case 'clear':   legoAudio.playFanfare(); break;
        default:        legoAudio.playClick();
    }
}

const BGM_MELODY = [
    523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46,
    523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33
];
const BGM_BASS = [
    261.63, 0, 196.00, 0, 293.66, 0, 220.00, 0,
    261.63, 0, 246.94, 0, 196.00, 0, 196.00, 0
];

function startFactoryBgm() {
    stopFactoryBgm();
    if (!bgmEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    bgmTimerId = setInterval(() => {
        if (!bgmEnabled) return;
        const c = ensureAudioCtx();
        if (!c || c.state !== 'running') return;
        const idx = bgmStep % BGM_MELODY.length;
        const now = c.currentTime;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(BGM_MELODY[idx], now);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.2);

        const bf = BGM_BASS[idx];
        if (bf > 0) {
            const bOsc = c.createOscillator();
            const bG = c.createGain();
            bOsc.type = 'sine';
            bOsc.frequency.setValueAtTime(bf, now);
            bG.gain.setValueAtTime(0.055, now);
            bG.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
            bOsc.connect(bG);
            bG.connect(c.destination);
            bOsc.start(now);
            bOsc.stop(now + 0.25);
        }
        bgmStep++;
    }, 240);
}

function stopFactoryBgm() {
    if (bgmTimerId) {
        clearInterval(bgmTimerId);
        bgmTimerId = null;
    }
}

function toggleBgm() {
    bgmEnabled = !bgmEnabled;
    const btn = document.getElementById('btn-bgm');
    if (btn) {
        btn.textContent = bgmEnabled ? '🎵 BGM: ON' : '🎵 BGM: OFF';
        btn.setAttribute('aria-pressed', bgmEnabled ? 'true' : 'false');
        btn.classList.toggle('bgm-on', bgmEnabled);
    }
    if (bgmEnabled) {
        startFactoryBgm();
        playSe('click');
    } else {
        stopFactoryBgm();
    }
}

function toggleSe() {
    seEnabled = !seEnabled;
    const btn = document.getElementById('btn-se');
    if (btn) {
        btn.textContent = seEnabled ? '🔊 効果音: ON' : '🔇 効果音: OFF';
        btn.setAttribute('aria-pressed', seEnabled ? 'true' : 'false');
        btn.classList.toggle('active', seEnabled);
    }
    if (seEnabled) playSe('click');
}

// ============================================================================
// 2. 共通ユーティリティ・ポケット端末LCD「ダストっち」4段階進化モニター
// ============================================================================
function escapeHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function buildBalancedSlots(count, numChoices = 4) {
    const slots = [];
    for (let i = 0; i < count; i++) slots.push(i % numChoices);
    return shuffle(slots);
}

function shuffleQuizQuestion(qObj, targetSlot) {
    const indexed = qObj.opts.map((text, idx) => ({ text, isCorrect: idx === qObj.answer }));
    const correctItem = indexed.find(x => x.isCorrect);
    const others = shuffle(indexed.filter(x => !x.isCorrect));
    const ordered = [];
    let p = 0;
    for (let i = 0; i < indexed.length; i++) {
        ordered.push(i === targetSlot ? correctItem : others[p++]);
    }
    return {
        ...qObj,
        shuffledOpts: ordered.map(x => x.text),
        shuffledAnswer: targetSlot
    };
}

function calcMean(nums) {
    if (!nums.length) return 0;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function calcMedian(nums) {
    if (!nums.length) return 0;
    const s = [...nums].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function calcRegression(points) {
    if (points.length < 2) return { slope: 0, intercept: 0, r: 0 };
    const mx = calcMean(points.map(p => p.x));
    const my = calcMean(points.map(p => p.y));
    let sxy = 0, sxx = 0, syy = 0;
    points.forEach(p => {
        const dx = p.x - mx;
        const dy = p.y - my;
        sxy += dx * dy;
        sxx += dx * dx;
        syy += dy * dy;
    });
    const slope = sxx === 0 ? 0 : sxy / sxx;
    const intercept = my - slope * mx;
    const r = (sxx === 0 || syy === 0) ? 0 : sxy / Math.sqrt(sxx * syy);
    return { slope, intercept, r };
}

// 方眼LCD内のドット絵風「ダストっち」4段階進化SVG
function renderLcdCreature(pct) {
    const wrap = document.getElementById('lcd-creature-wrap');
    const genBadge = document.getElementById('creature-gen-badge');
    const nameLbl = document.getElementById('creature-name-lbl');
    const pctLbl = document.getElementById('clean-pct-lbl');
    const fillEl = document.getElementById('lcd-meter-fill');
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));

    if (pctLbl) pctLbl.textContent = `洗浄度 ${clamped}%`;
    if (fillEl) fillEl.style.width = `${Math.max(5, clamped)}%`;

    let stage = 1;
    let genText = '第1世代：泥んこ生データ';
    let creatureName = 'ダストっち Lv.1（泥まみれ）';
    let svg = `
        <svg viewBox="0 0 110 78" width="110" height="78" aria-hidden="true">
            <rect x="26" y="24" width="58" height="38" rx="8" fill="#3F6212" stroke="#163015" stroke-width="3"/>
            <rect x="18" y="34" width="10" height="16" fill="#3F6212" stroke="#163015" stroke-width="2.5"/>
            <rect x="82" y="34" width="10" height="16" fill="#3F6212" stroke="#163015" stroke-width="2.5"/>
            <circle cx="43" cy="40" r="6" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
            <circle cx="43" cy="40" r="1.8" fill="#163015"/>
            <circle cx="67" cy="40" r="6" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
            <circle cx="67" cy="40" r="1.8" fill="#163015"/>
            <path d="M46 53 L64 53" stroke="#163015" stroke-width="3"/>
            <text x="10" y="20" font-size="11" font-weight="900" fill="#163015">#ERR</text>
            <text x="76" y="18" font-size="11" font-weight="900" fill="#163015">!?</text>
        </svg>`;

    if (clamped >= 80) {
        stage = 4;
        genText = '最終世代：神・正規化データ';
        creatureName = 'ピカっち Lv.MAX（王冠・完全体✨）';
        svg = `
            <svg viewBox="0 0 110 78" width="110" height="78" aria-hidden="true">
                <polygon points="38,24 44,10 55,19 66,10 72,24" fill="#FFE600" stroke="#163015" stroke-width="2.5"/>
                <rect x="28" y="24" width="54" height="40" rx="14" fill="#86EFAC" stroke="#163015" stroke-width="3"/>
                <circle cx="44" cy="42" r="5.5" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="44" cy="42" r="1.7" fill="#163015"/>
                <circle cx="66" cy="42" r="5.5" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="66" cy="42" r="1.7" fill="#163015"/>
                <path d="M49 52 Q55 58 61 52" fill="none" stroke="#163015" stroke-width="2.5"/>
                <text x="8" y="26" font-size="12" fill="#163015">✨</text>
                <text x="86" y="26" font-size="12" fill="#163015">✨</text>
                <text x="84" y="64" font-size="10" font-weight="900" fill="#163015">OK!</text>
            </svg>`;
    } else if (clamped >= 50) {
        stage = 3;
        genText = '第3世代：ピカピカ正規化体';
        creatureName = 'クリアっち Lv.3（外れ値スッキリ）';
        svg = `
            <svg viewBox="0 0 110 78" width="110" height="78" aria-hidden="true">
                <rect x="28" y="22" width="54" height="42" rx="12" fill="#4ADE80" stroke="#163015" stroke-width="3"/>
                <circle cx="44" cy="41" r="5.5" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="44" cy="41" r="1.7" fill="#163015"/>
                <circle cx="66" cy="41" r="5.5" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="66" cy="41" r="1.7" fill="#163015"/>
                <path d="M50 52 L60 52" stroke="#163015" stroke-width="2.5"/>
                <circle cx="20" cy="24" r="5" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="90" cy="28" r="4" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
            </svg>`;
    } else if (clamped >= 22) {
        stage = 2;
        genText = '第2世代：泡あわ洗濯中';
        creatureName = 'アワっち Lv.2（表記ゆれ洗浄中）';
        svg = `
            <svg viewBox="0 0 110 78" width="110" height="78" aria-hidden="true">
                <rect x="28" y="24" width="54" height="38" rx="10" fill="#65A30D" stroke="#163015" stroke-width="3"/>
                <circle cx="34" cy="24" r="7" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="76" cy="24" r="6" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="44" cy="41" r="5.5" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="44" cy="41" r="1.7" fill="#163015"/>
                <circle cx="66" cy="41" r="5.5" fill="#FFFFFF" stroke="#163015" stroke-width="2"/>
                <circle cx="66" cy="41" r="1.7" fill="#163015"/>
                <path d="M48 52 L62 52" stroke="#163015" stroke-width="2.5"/>
            </svg>`;
    }

    if (wrap) wrap.innerHTML = svg;
    if (genBadge) genBadge.textContent = genText;
    if (nameLbl) nameLbl.textContent = creatureName;
    return stage;
}

const PHASE_TIPS = {
    1: '💡 豆知識：出席番号・郵便番号は数字でも「名義尺度（質的）」！平均計算は絶対NGだぞ！',
    2: '💡 豆知識：コーディングの利点は表記ゆれ防止＆容量削減！ただし識別コードの平均は無意味！',
    3: '💡 豆知識：外れ値に弱いのは「平均値」と「回帰直線」。本物の低評価を消すのはデータ改ざん！',
    4: '💡 豆知識：表の「-」や「不明」も欠損値！0埋めすると平均が暴落するため行除外or補完！',
    5: '💡 豆知識：分析前の異常値・欠損値チェックは「統計値の信頼性確保」と「質問設計の不備発見」！'
};

const appState = {
    phase: 0,
    score: 0,
    combo: 0,
    phaseMisses: 0,
    phaseStars: {},
    quizResults: [],
    isRetryWrongMode: false
};

const HELPER_MUTTERS = [
    { who: '🍌 ボクバナナ助手', text: '「皮むけて寒いし、早く洗って定時で帰りたいバナナ…」' },
    { who: '🐧 チルペンギン助手', text: '「メガネ曇って外れ値が見えないペン…氷山で14時間寝たいペン…」' },
    { who: '🍌 ボクバナナ助手', text: '「親方ずっと腕組んでるだけで1ミリも動かないんだが…」' },
    { who: '🐧 チルペンギン助手', text: '「表記ゆれ見てると目が回るペン…たこ焼き食べたいペン…」' },
    { who: '🍌 ボクバナナ助手', text: '「欠損値に0入れたら平均が壊れて怒られたバナナ…」' }
];

function setOyakata(htmlMsg, mood = 'normal', badgeText = '腕組み監視中') {
    const msgEl = document.getElementById('scenario-msg');
    const card = document.getElementById('boss-card');
    const badge = document.getElementById('boss-mood-badge');
    if (msgEl) msgEl.innerHTML = htmlMsg;
    if (badge) badge.textContent = badgeText;
    if (card) {
        card.classList.remove('mood-good', 'mood-warn');
        if (mood === 'good') card.classList.add('mood-good');
        if (mood === 'warn') card.classList.add('mood-warn');
    }
}

function setHelperMutter(who, text) {
    const wEl = document.getElementById('helper-tag');
    const tEl = document.getElementById('helper-text');
    if (wEl) wEl.textContent = who;
    if (tEl) tEl.textContent = text;
}

function rotateHelperMutter() {
    const m = HELPER_MUTTERS[Math.floor(Math.random() * HELPER_MUTTERS.length)];
    setHelperMutter(m.who, m.text);
}

function setLiveLog(msg) {
    const el = document.getElementById('log-text');
    if (el) el.textContent = '> ' + msg;
}

function shakeWorkspace() {
    const wp = document.getElementById('workspace-panel');
    if (!wp) return;
    wp.classList.remove('shake-anim');
    void wp.offsetWidth;
    wp.classList.add('shake-anim');
}

function addScore(pts, isCorrectAction = true) {
    appState.score = Math.max(0, appState.score + pts);
    if (isCorrectAction && pts > 0) {
        appState.combo++;
    } else if (!isCorrectAction) {
        appState.combo = 0;
    }
    const scEl = document.getElementById('score-text');
    const cbEl = document.getElementById('combo-pill');
    if (scEl) scEl.textContent = String(appState.score);
    if (cbEl) cbEl.textContent = `🔥 連続 ${appState.combo}`;
}

function setProgress(pct) {
    const el = document.getElementById('progress-fill');
    if (el) el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    renderLcdCreature(pct);
}

function updateStepPills(activeStep) {
    document.querySelectorAll('#step-pills .step-pill').forEach(el => {
        const s = Number(el.dataset.step);
        el.classList.remove('current', 'done');
        if (s === activeStep) el.classList.add('current');
        else if (s < activeStep) el.classList.add('done');
    });
    const tag = document.getElementById('phase-short-tag');
    if (tag) tag.textContent = `工程 ${activeStep}/5`;
}

function calcStars(misses) {
    if (misses === 0) return 3;
    if (misses <= 2) return 2;
    return 1;
}

function switchScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const target = document.getElementById(screenId);
    if (target) target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });
}

let eventNextAction = null;
function openEventModal(title, htmlBody, btnLabel, onNext, isWarn = false) {
    const ov = document.getElementById('event-overlay');
    const tEl = document.getElementById('event-title');
    const mEl = document.getElementById('event-msg');
    const bEl = document.getElementById('event-btn');
    if (tEl) {
        tEl.textContent = title;
        tEl.style.color = isWarn ? '#DC2626' : '#0F766E';
    }
    if (mEl) mEl.innerHTML = htmlBody;
    if (bEl) bEl.textContent = btnLabel || '次へ ▶';
    eventNextAction = onNext;
    if (ov) ov.classList.remove('hidden');
    playSe(isWarn ? 'ng' : 'ok');
}

function closeEventModalAndRun() {
    const ov = document.getElementById('event-overlay');
    if (ov) ov.classList.add('hidden');
    playSe('click');
    const fn = eventNextAction;
    eventNextAction = null;
    if (typeof fn === 'function') fn();
}

// ============================================================================
// 3. 工程1：尺度水準 仕分けコンベア（質的 vs 量的 × 4尺度）
// ============================================================================
const SORTING_MASTER = [
    { item: '出席番号', example: '1番 / 15番 / 30番', answer: 'nominal', family: '質的データ', rule: 'ただの識別ID！平均を計算しても無意味だぞ。' },
    { item: '血液型', example: 'A型 / B型 / O型 / AB型', answer: 'nominal', family: '質的データ', rule: '種類を区別するだけ（順番なし・最頻値はOK）。' },
    { item: '満足度アンケート', example: '不満 / 普通 / 満足', answer: 'ordinal', family: '質的データ', rule: '大小の順番はあるが、目盛りの間隔が等しいとは限らん。' },
    { item: '通知表の5段階評定', example: '1 / 2 / 3 / 4 / 5', answer: 'ordinal', family: '質的データ', rule: '順番を表す順序尺度！5と4の差＝2と1の差とは限らんぞ。' },
    { item: '気温（℃）', example: '15℃ / 20℃ / 25℃', answer: 'interval', family: '量的データ', rule: '差には意味あり！だが0℃は「温度なし」ではないので2倍はNG。' },
    { item: 'テストの偏差値', example: '45 / 50 / 65', answer: 'interval', family: '量的データ', rule: '差は比べられるが、偏差値0＝学力ゼロではない間隔尺度だ。' },
    { item: '猫の体重（kg）', example: '3.2kg / 4.8kg / 6.4kg', answer: 'ratio', family: '量的データ', rule: '0kgは真のゼロ！6.4kgは3.2kgの「2倍」と言える比例尺度だ。' },
    { item: '文化祭の来店回数', example: '0回 / 3回 / 9回', answer: 'ratio', family: '量的データ', rule: '0回＝本当にゼロ！差にも比（3倍）にも意味があるぞ。' }
];

const SCALE_LABELS = {
    nominal: '名義尺度',
    ordinal: '順序尺度',
    interval: '間隔尺度',
    ratio: '比例尺度'
};

let p1List = [];
let p1Idx = 0;
let p1Counts = {};
let p1LastStamp = '';

function setupPhase1() {
    appState.phase = 1;
    appState.phaseMisses = 0;
    p1List = shuffle(SORTING_MASTER);
    p1Idx = 0;
    p1Counts = { nominal: 0, ordinal: 0, interval: 0, ratio: 0 };
    p1LastStamp = '';
    updateStepPills(1);
    setProgress(0);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = '工程1：尺度水準 仕分けコンベア';
    if (sEl) sEl.textContent = '質的データ（名義・順序）vs 量的データ（間隔・比例）を見極めろ！';
    setOyakata('まずは基本の<strong>尺度水準</strong>からだ！<br>流れてきたデータを、正しい棚へどんどん仕分けろ！', 'normal', '腕組み監視中');
    setHelperMutter('🍌 ボクバナナ助手', '「出席番号とか数字だけど名義尺度なんだよな…紛らわしいバナナ…」');
    setLiveLog('PHASE 1 START: 尺度水準仕分けライン稼働（全8項目）');
    renderPhase1();
}

function renderPhase1() {
    const wa = document.getElementById('work-area');
    if (!wa) return;
    if (p1Idx >= p1List.length) {
        const stars = calcStars(appState.phaseMisses);
        appState.phaseStars[1] = stars;
        const bonus = stars * 40;
        addScore(bonus, true);
        setProgress(22);
        setLiveLog(`PHASE 1 CLEAR: 全${p1List.length}項目仕分け完了 (+${bonus}pt)`);
        openEventModal(
            `🏷️ 工程1 仕分け完了！ダストっち進化！ ${'⭐'.repeat(stars)}`,
            `全${p1List.length}項目を正しく仕分けたぞ！（ミス ${appState.phaseMisses}回 ／ ボーナス +${bonus}pt）<br><br>` +
            `<strong>【共通テスト必出まとめ】</strong><br>` +
            `・<strong>🟣 質的データ</strong>：名義尺度（出席番号・血液型）／ 順序尺度（評定・満足度）<br>` +
            `・<strong>🔵 量的データ</strong>：間隔尺度（気温℃・偏差値：0≠なし）／ 比例尺度（体重・回数：0＝真のゼロ）`,
            '工程2：表記ゆれ洗濯機へ ▶',
            setupPhase2
        );
        return;
    }

    const d = p1List[p1Idx];
    setProgress(Math.round((p1Idx / p1List.length) * 20));
    wa.innerHTML = `
        <div class="conveyor-stage">
            <div class="conveyor-badge-row">
                <span>📦 ベルトコンベア稼働中</span>
                <span>残り ${p1List.length - p1Idx} / ${p1List.length} 件</span>
            </div>
            <div class="data-parcel">
                <div class="parcel-title">${escapeHtml(d.item)}</div>
                <div class="parcel-example">例：${escapeHtml(d.example)}</div>
            </div>
        </div>
        ${p1LastStamp ? `<div class="rule-stamp-bar">${escapeHtml(p1LastStamp)}</div>` : ''}
        <div class="scale-group-grid">
            <div class="scale-family-box qualitative">
                <div class="family-head">
                    <span>🟣 質的データ</span>
                    <span class="family-rule">平均計算はNG</span>
                </div>
                <button type="button" class="bin-btn" data-scale="nominal">
                    <span><span class="bin-main-lbl">名義尺度</span><span class="bin-sub-lbl">種類・IDを区別するだけ</span></span>
                    <span class="bin-cnt">${p1Counts.nominal}</span>
                </button>
                <button type="button" class="bin-btn" data-scale="ordinal">
                    <span><span class="bin-main-lbl">順序尺度</span><span class="bin-sub-lbl">順番あり・差は不均等</span></span>
                    <span class="bin-cnt">${p1Counts.ordinal}</span>
                </button>
            </div>
            <div class="scale-family-box quantitative">
                <div class="family-head">
                    <span>🔵 量的データ</span>
                    <span class="family-rule">数値で計算OK</span>
                </div>
                <button type="button" class="bin-btn" data-scale="interval">
                    <span><span class="bin-main-lbl">間隔尺度</span><span class="bin-sub-lbl">差に意味あり（0≠なし）</span></span>
                    <span class="bin-cnt">${p1Counts.interval}</span>
                </button>
                <button type="button" class="bin-btn" data-scale="ratio">
                    <span><span class="bin-main-lbl">比例尺度</span><span class="bin-sub-lbl">差も比(2倍)もOK（0＝無）</span></span>
                    <span class="bin-cnt">${p1Counts.ratio}</span>
                </button>
            </div>
        </div>
    `;
    wa.querySelectorAll('.bin-btn').forEach(btn => {
        btn.addEventListener('click', () => handlePhase1Answer(btn.dataset.scale, btn));
    });
}

function handlePhase1Answer(scale, btnEl) {
    const d = p1List[p1Idx];
    if (!d) return;
    if (scale === d.answer) {
        playSe('stamp');
        p1Counts[scale]++;
        addScore(15, true);
        p1LastStamp = `✅ 「${d.item}」→ ${SCALE_LABELS[scale]}（${d.family}）：${d.rule}`;
        setOyakata(`ふっ、正解だ！<strong>「${escapeHtml(d.item)}」</strong>は<strong>${SCALE_LABELS[scale]}</strong>だな。<br>${escapeHtml(d.rule)}`, 'good', 'うむ、悪くない');
        setLiveLog(`[OK] ${d.item} => ${SCALE_LABELS[scale]} (+15pt)`);
        if (p1Idx % 2 === 1) rotateHelperMutter();
        p1Idx++;
        renderPhase1();
    } else {
        playSe('ng');
        appState.phaseMisses++;
        addScore(0, false);
        btnEl.classList.add('bin-ng');
        shakeWorkspace();
        setOyakata(`おい新人！<strong>「${escapeHtml(d.item)}」</strong>は ${SCALE_LABELS[scale]} じゃないぞ！<br>ヒント：${escapeHtml(d.rule)}`, 'warn', 'ジト目ツッコミ');
        setLiveLog(`[MISS] ${d.item} ≠ ${SCALE_LABELS[scale]}`);
        setTimeout(() => btnEl.classList.remove('bin-ng'), 450);
    }
}

// ============================================================================
// 4. 工程2：表記ゆれ＆コーディング洗濯機（2026年追試験対応！）
// ============================================================================
const LAUNDRY_RAW_RECORDS = [
    { id: 1, raw: 'たこ焼き', group: 'tako', code: '3001', clean: '3001:たこ焼き' },
    { id: 2, raw: 'タコヤキ', group: 'tako', code: '3001', clean: '3001:たこ焼き' },
    { id: 3, raw: 'たこやき', group: 'tako', code: '3001', clean: '3001:たこ焼き' },
    { id: 4, raw: 'ﾀｺﾔｷ',   group: 'tako', code: '3001', clean: '3001:たこ焼き' },
    { id: 5, raw: '焼きそば', group: 'yaki', code: '2001', clean: '2001:焼きそば' },
    { id: 6, raw: 'やきそば', group: 'yaki', code: '2001', clean: '2001:焼きそば' },
    { id: 7, raw: 'ヤキソバ', group: 'yaki', code: '2001', clean: '2001:焼きそば' },
    { id: 8, raw: 'クレープ', group: 'crep', code: '1001', clean: '1001:クレープ' },
    { id: 9, raw: 'ｸﾚｰﾌﾟ',   group: 'crep', code: '1001', clean: '1001:クレープ' }
];

const LAUNDRY_GROUPS = [
    { id: 'tako', label: '🐙 たこ焼き系（4種の表記ゆれ）', code: '3001', clean: '3001:たこ焼き' },
    { id: 'yaki', label: '🥢 焼きそば系（3種の表記ゆれ）', code: '2001', clean: '2001:焼きそば' },
    { id: 'crep', label: '🍓 クレープ系（2種の表記ゆれ）', code: '1001', clean: '1001:クレープ' }
];

let p2Washed = new Set();
let p2TrapSolved = false;
let p2TrapWrongTried = false;

function setupPhase2() {
    appState.phase = 2;
    appState.phaseMisses = 0;
    p2Washed = new Set();
    p2TrapSolved = false;
    p2TrapWrongTried = false;
    updateStepPills(2);
    setProgress(24);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = '工程2：表記ゆれ＆コーディング洗濯機';
    if (sEl) sEl.textContent = 'バラバラの模擬店データを洗濯統一し、コード化のワナを見抜け！';
    setOyakata('文化祭の模擬店アンケートが<strong>「表記ゆれ」</strong>でぐちゃぐちゃだ！<br>3つの洗濯ボタンで統一＆<strong>識別コード化（コーディング）</strong>しろ！', 'normal', '洗濯機スタンバイ');
    setHelperMutter('🐧 チルペンギン助手', '「全角・半角・ひらがな・カタカナが混ざって集計グラフが9本に分裂してるペン…」');
    setLiveLog('PHASE 2 START: 表記ゆれ9件を検出。コード統一待機中');
    renderPhase2();
}

function renderPhase2() {
    const wa = document.getElementById('work-area');
    if (!wa) return;

    const countsMap = new Map();
    LAUNDRY_RAW_RECORDS.forEach(rec => {
        const key = p2Washed.has(rec.group) ? rec.clean : rec.raw;
        countsMap.set(key, (countsMap.get(key) || 0) + 1);
    });
    const maxCnt = Math.max(1, ...countsMap.values());
    const allWashed = p2Washed.size >= LAUNDRY_GROUPS.length;

    const chipsHtml = LAUNDRY_RAW_RECORDS.map(rec => {
        const isClean = p2Washed.has(rec.group);
        return `<span class="dirty-chip ${isClean ? 'cleaned' : ''}">${escapeHtml(isClean ? rec.clean : rec.raw)}</span>`;
    }).join('');

    const btnsHtml = LAUNDRY_GROUPS.map(g => {
        const done = p2Washed.has(g.id);
        return `
            <button type="button" class="wash-drum-btn ${done ? 'washed' : ''}" data-wash-group="${g.id}" ${done ? 'disabled' : ''}>
                <span>${done ? '✨ 洗浄済：' : '🫧 洗う：'}${escapeHtml(g.label)}</span>
                <span>→ <code>${escapeHtml(g.code)}</code></span>
            </button>
        `;
    }).join('');

    const barsHtml = Array.from(countsMap.entries()).map(([k, v]) => {
        const pct = Math.round((v / maxCnt) * 100);
        const isClean = k.includes(':');
        return `
            <div class="mini-bar-row">
                <span>${escapeHtml(k)}</span>
                <div class="mini-bar-track"><div class="mini-bar-fill ${isClean ? 'clean' : ''}" style="width:${pct}%"></div></div>
                <span>${v}票</span>
            </div>
        `;
    }).join('');

    const trapHtml = allWashed ? `
        <div class="trap-challenge-box" id="p2-trap-box">
            <h4 class="trap-title">🚨 2026共通テスト追試トラップ！ボクバナナ助手の暴走を止めろ！</h4>
            <p style="margin:0; font-size:0.86rem;">
                🍌 ボクバナナ助手：「おお〜全部コード番号（<code>1001</code>, <code>2001</code>, <code>3001</code>）になりましたね！<br>
                じゃあついでに<strong>全9票のコード番号の『平均値』と『標準偏差』も計算</strong>しておきますね〜！」
            </p>
            ${p2TrapWrongTried ? `<div class="zero-trap-alert">💥 洗濯機が泡吹いた！「模擬店 2223.2番」って何味だよ！？<br>識別コードは<strong>名義尺度</strong>なので、平均や標準偏差を計算しても<strong>完全に無意味</strong>だ！</div>` : ''}
            <div class="trap-btn-row">
                <button type="button" class="trap-btn" id="btn-p2-stop">✋ ちょっと待った！（コード番号の平均は無意味！）</button>
                <button type="button" class="trap-btn" id="btn-p2-allow">🧮 数値になったから平均も計算してOK！</button>
            </div>
        </div>
    ` : '';

    wa.innerHTML = `
        <div class="laundry-split">
            <div class="wash-panel">
                <h3 class="sub-panel-title"><span>🧺 生データ（全9票）</span><span>${allWashed ? '✨ 3コードに統一完了！' : `⚠️ 現在 ${countsMap.size} 種類に分裂中`}</span></h3>
                <div class="dirty-chip-grid">${chipsHtml}</div>
                <div class="wash-action-list">${btnsHtml}</div>
            </div>
            <div class="chart-panel">
                <h3 class="sub-panel-title"><span>📊 リアルタイム集計グラフ</span><span>${allWashed ? '✅ 正確に集計！' : '💥 表記ゆれで崩壊'}</span></h3>
                <div class="mini-bars">${barsHtml}</div>
            </div>
        </div>
        ${trapHtml}
    `;

    wa.querySelectorAll('[data-wash-group]').forEach(btn => {
        btn.addEventListener('click', () => {
            const gid = btn.dataset.washGroup;
            if (p2Washed.has(gid)) return;
            p2Washed.add(gid);
            playSe('wash');
            addScore(20, true);
            const gMeta = LAUNDRY_GROUPS.find(x => x.id === gid);
            setProgress(24 + Math.round((p2Washed.size / LAUNDRY_GROUPS.length) * 14));
            setLiveLog(`[WASH] ${gMeta.label} => コード ${gMeta.code} へ統一 (+20pt)`);
            if (p2Washed.size < LAUNDRY_GROUPS.length) {
                setOyakata(`ゴォォォ！いい洗いっぷりだ！<strong>${escapeHtml(gMeta.clean)}</strong> にピシッと揃ったな！<br>右の集計グラフが合体するのを見ろ！`, 'good', '爽快洗浄中');
            } else {
                setOyakata('よし、全部の表記ゆれが3つのコードに統一されたな！<br>……おい待て、下の<strong>ボクバナナ助手</strong>が何かヤバいことを言い出したぞ！？', 'warn', 'トラップ警報！');
                setHelperMutter('🍌 ボクバナナ助手', '「コード番号の平均は 2223.2番…うーん、たこ焼きと焼きそばの合体メシかな…」');
            }
            renderPhase2();
        });
    });

    const stopBtn = document.getElementById('btn-p2-stop');
    const allowBtn = document.getElementById('btn-p2-allow');
    if (stopBtn) {
        stopBtn.addEventListener('click', () => {
            if (p2TrapSolved) return;
            p2TrapSolved = true;
            playSe('ok');
            addScore(40, true);
            const stars = calcStars(appState.phaseMisses);
            appState.phaseStars[2] = stars;
            const bonus = stars * 40;
            addScore(bonus, true);
            setProgress(42);
            setLiveLog(`PHASE 2 CLEAR: 表記ゆれ統一＆識別コード平均トラップ回避 (+${bonus + 40}pt)`);
            openEventModal(
                `🧺 工程2 洗濯＆コード化完了！ ${'⭐'.repeat(stars)}`,
                `見事に助手の暴走を止めたな！（ミス ${appState.phaseMisses}回 ／ ボーナス +${bonus}pt）<br><br>` +
                `<strong>【2026共通テスト追試の重要ポイント】</strong><br>` +
                `・コーディングの利点：<strong>表記ゆれ防止・データ量削減・データ修正が容易</strong>。<br>` +
                `・<strong>⚠️ 最大の罠</strong>：模擬店IDなどの識別コードは<strong>名義尺度</strong>なので、数値にしても<strong>平均値や標準偏差は計算しても無意味</strong>！`,
                '工程3：外れ値＆グラフ回復へ ▶',
                setupPhase3
            );
        });
    }
    if (allowBtn) {
        allowBtn.addEventListener('click', () => {
            playSe('harisen');
            appState.phaseMisses++;
            addScore(0, false);
            p2TrapWrongTried = true;
            shakeWorkspace();
            setOyakata('コラァ！！「1001番と3001番の平均は2001番」なんて意味があるわけないだろ！<br>識別コードは<strong>名義尺度</strong>だ。もう一度よく考えろ！', 'warn', '親方ハリセン！');
            setLiveLog('[TRAP] 識別コードの平均計算はNG！名義尺度を忘れるな！');
            renderPhase2();
        });
    }
}

// ============================================================================
// 5. 工程3：外れ値スキャナー ＆ リアルタイム・グラフ回復ラボ
// ============================================================================
const P3_INITIAL_ROWS = [
    { id: 0, name: 'ミケ',   age: 3,   weight: 4.2, visits: 5,  rating: 4 },
    { id: 1, name: 'タマ',   age: 2,   weight: 500, visits: 3,  rating: 3 },
    { id: 2, name: 'クロ',   age: 300, weight: 3.8, visits: 2,  rating: 3 },
    { id: 3, name: 'シロ',   age: 5,   weight: 5.1, visits: -7, rating: 5 },
    { id: 4, name: 'ハナ',   age: 4,   weight: 4.5, visits: 8,  rating: 5 },
    { id: 5, name: 'モモ',   age: 2,   weight: 3.6, visits: 1,  rating: 1 },
    { id: 6, name: 'チビ',   age: 6,   weight: 4.8, visits: 6,  rating: 4 },
    { id: 7, name: 'ソラ',   age: 3,   weight: 4.0, visits: 4,  rating: 4 }
];

const P3_TARGETS = [
    {
        id: 't_weight', row: 1, col: 'weight', label: 'タマの体重：500 kg',
        correctAction: 'exclude',
        explainOk: '体重500kgは軽自動車レベル！明らかな入力ミスだ。除外した瞬間、<strong>平均体重が66.3kg→4.3kgに劇的回復</strong>したのを見ろ！（中央値はほぼ動かんだろ？）',
        explainNg: '500kgの猫をそのまま残したら、平均体重が66kgになって分析が大崩壊するぞ！入力ミスは除外しろ！'
    },
    {
        id: 't_age', row: 2, col: 'age', label: 'クロの年齢：300 歳',
        correctAction: 'exclude',
        explainOk: '猫が300歳は妖怪レベルだ！明らかな入力ミスなので除外して正解！',
        explainNg: '300歳の猫が実在するわけなかろう！明らかに0を多く打った入力ミスだぞ！'
    },
    {
        id: 't_visits', row: 3, col: 'visits', label: 'シロの来店回数：-7 回',
        correctAction: 'exclude',
        explainOk: 'マイナスの来店回数は物理的にありえない！これを除外したことで、<strong>散布図の回帰直線がピシッと正常な右上がり</strong>に戻ったぞ！',
        explainNg: '来店回数マイナス7回ってタイムトラベラーか！？ありえない異常値は除外しろ！'
    },
    {
        id: 't_honest_low', row: 5, col: 'rating', label: 'モモの満足度：★1（不満）',
        correctAction: 'keep',
        explainOk: 'よく見抜いた！！★1は低い評価だが<strong>正当な本物の回答</strong>だ。見栄えを良くするために低い評価だけ消すのは<strong>データ改ざん（信頼性崩壊）</strong>になるから、しっかり残すのが正解だぞ！',
        explainNg: 'コラァ！！★1の低いレビューを「見栄えが悪いから外れ値扱いして消す」のは<strong>データ改ざん（NG）</strong>だ！本物のデータなら残さなきゃダメだぞ！'
    }
];

let p3Resolved = {};
let p3SelectedId = null;

function setupPhase3() {
    appState.phase = 3;
    appState.phaseMisses = 0;
    p3Resolved = {};
    p3SelectedId = 't_weight';
    updateStepPills(3);
    setProgress(44);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = '工程3：外れ値スキャナー ＆ グラフ回復ラボ';
    if (sEl) sEl.textContent = '黄色セル4か所を検査し「入力ミス」と「消してはいけない本物データ」を見極めろ！';
    setOyakata('黄色く光る<strong>4つの要注意セル</strong>をクリックして処置を決めろ！<br>ただし<strong>「都合の悪い本物データ」を勝手に消すと雷が落ちるぞ！</strong>', 'normal', 'スキャン開始');
    setHelperMutter('🐧 チルペンギン助手', '「体重500kgのせいで右のグラフが変なことになってるペン…あとモモの★1レビューどうするペン？」');
    setLiveLog('PHASE 3 START: 要注意セル4件を検出（入力ミス＋改ざんトラップ混在）');
    renderPhase3();
}

function getPhase3ActiveWeights() {
    return P3_INITIAL_ROWS
        .filter((r, idx) => !(idx === 1 && p3Resolved.t_weight === 'exclude'))
        .map(r => r.weight);
}

function getPhase3ScatterPoints() {
    return P3_INITIAL_ROWS
        .filter((r, idx) => !(idx === 3 && p3Resolved.t_visits === 'exclude'))
        .map(r => ({ x: r.visits, y: r.rating, isBad: r.id === 3 }));
}

function drawPhase3Canvas() {
    const cv = document.getElementById('p3-live-canvas');
    if (!cv) return;
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, W, H);

    const padL = 28, midX = Math.floor(W * 0.48);
    c.fillStyle = '#18181B';
    c.font = '900 11px "M PLUS Rounded 1c", sans-serif';
    c.fillText('📊 体重(kg)分布', 10, 16);

    const wRows = P3_INITIAL_ROWS.filter((r, idx) => !(idx === 1 && p3Resolved.t_weight === 'exclude'));
    const maxW = Math.max(6, ...wRows.map(r => r.weight));
    const chartBottom = H - 24;
    const chartTop = 28;
    const chartH = chartBottom - chartTop;
    const barGap = 4;
    const barW = Math.max(10, Math.floor((midX - padL - 12 - barGap * wRows.length) / wRows.length));

    wRows.forEach((r, i) => {
        const bh = Math.max(4, Math.round((r.weight / maxW) * chartH));
        const bx = padL + i * (barW + barGap);
        const by = chartBottom - bh;
        c.fillStyle = r.weight > 50 ? '#EF4444' : '#06B6D4';
        c.fillRect(bx, by, barW, bh);
        c.strokeStyle = '#18181B';
        c.lineWidth = 1.5;
        c.strokeRect(bx, by, barW, bh);
        c.fillStyle = '#18181B';
        c.font = '700 9px "JetBrains Mono", monospace';
        c.textAlign = 'center';
        c.fillText(r.name.slice(0, 2), bx + barW / 2, H - 9);
    });
    c.textAlign = 'left';

    c.strokeStyle = '#D4D4D8';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(midX + 4, 8);
    c.lineTo(midX + 4, H - 8);
    c.stroke();

    const sx0 = midX + 26, sx1 = W - 14;
    const sy0 = 28, sy1 = H - 24;
    const pts = getPhase3ScatterPoints();
    const reg = calcRegression(pts);

    c.fillStyle = '#18181B';
    c.font = '900 11px "M PLUS Rounded 1c", sans-serif';
    c.fillText(`📈 来店×満足度 (r=${reg.r.toFixed(2)})`, midX + 12, 16);

    c.strokeStyle = '#71717A';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(sx0, sy0);
    c.lineTo(sx0, sy1);
    c.lineTo(sx1, sy1);
    c.stroke();

    const minX = Math.min(0, ...pts.map(p => p.x)) - 1;
    const maxX = Math.max(9, ...pts.map(p => p.x)) + 1;
    const mapX = x => sx0 + ((x - minX) / (maxX - minX)) * (sx1 - sx0);
    const mapY = y => sy1 - ((y - 0) / 5.6) * (sy1 - sy0);

    c.strokeStyle = p3Resolved.t_visits === 'exclude' ? '#10B981' : '#EF4444';
    c.lineWidth = 2.5;
    c.beginPath();
    const lx1 = minX + 0.5, lx2 = maxX - 0.5;
    c.moveTo(mapX(lx1), Math.max(sy0, Math.min(sy1, mapY(reg.slope * lx1 + reg.intercept))));
    c.lineTo(mapX(lx2), Math.max(sy0, Math.min(sy1, mapY(reg.slope * lx2 + reg.intercept))));
    c.stroke();

    pts.forEach(p => {
        c.beginPath();
        c.arc(mapX(p.x), mapY(p.y), p.x < 0 ? 5.5 : 4.2, 0, Math.PI * 2);
        c.fillStyle = p.x < 0 ? '#EF4444' : '#06B6D4';
        c.fill();
        c.strokeStyle = '#18181B';
        c.lineWidth = 1.5;
        c.stroke();
    });

    c.fillStyle = '#52525B';
    c.font = '700 9px "JetBrains Mono", monospace';
    c.fillText('来店回数', sx1 - 44, H - 8);
}

function renderPhase3() {
    const wa = document.getElementById('work-area');
    if (!wa) return;

    const doneCount = Object.keys(p3Resolved).length;
    const weights = getPhase3ActiveWeights();
    const meanW = calcMean(weights);
    const medW = calcMedian(weights);
    const wClean = p3Resolved.t_weight === 'exclude';

    const colKeys = ['name', 'age', 'weight', 'visits', 'rating'];
    const headers = ['回答者', '年齢', '体重(kg)', '来店回数', '満足度'];

    const rowsHtml = P3_INITIAL_ROWS.map((row, ri) => {
        const tds = colKeys.map(ck => {
            const t = P3_TARGETS.find(x => x.row === ri && x.col === ck);
            let disp = ck === 'rating' ? `★${row[ck]}` : String(row[ck]);
            if (t) {
                const res = p3Resolved[t.id];
                if (res === 'exclude') return `<td class="cell-fixed">除外済</td>`;
                if (res === 'keep') return `<td class="cell-kept">${escapeHtml(disp)} ✅残す</td>`;
                const sel = p3SelectedId === t.id ? 'cell-selected' : '';
                return `<td class="cell-target ${sel}" data-p3-target="${t.id}">🔍 ${escapeHtml(disp)}</td>`;
            }
            return `<td>${escapeHtml(disp)}</td>`;
        }).join('');
        return `<tr>${tds}</tr>`;
    }).join('');

    const curTarget = P3_TARGETS.find(t => t.id === p3SelectedId && !p3Resolved[t.id]) || P3_TARGETS.find(t => !p3Resolved[t.id]);
    if (curTarget) p3SelectedId = curTarget.id;

    const drawerHtml = curTarget ? `
        <div class="inspect-drawer">
            <h4 class="inspect-title">🔬 検査中（残り ${P3_TARGETS.length - doneCount}件）：「${escapeHtml(curTarget.label)}」をどう処理する？</h4>
            <div class="choice-grid">
                <button type="button" class="choice-card-btn" data-p3-act="exclude">
                    <strong>🗑️ 異常値（入力ミス）として除外する</strong>
                    <small>ありえない入力ミスなら取り除いて分析精度を上げる</small>
                </button>
                <button type="button" class="choice-card-btn" data-p3-act="keep">
                    <strong>✅ 正当な本物データとして残す</strong>
                    <small>都合が悪いだけで本物の回答なら、消すと改ざんになる！</small>
                </button>
            </div>
        </div>
    ` : '';

    wa.innerHTML = `
        <div class="laundry-split">
            <div class="wash-panel">
                <h3 class="sub-panel-title"><span>📋 来店データ表（🔍4か所を検査）</span><span>完了 ${doneCount}/${P3_TARGETS.length}</span></h3>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                </div>
            </div>
            <div class="chart-panel">
                <h3 class="sub-panel-title"><span>📡 リアルタイム影響</span><span>${wClean ? '✅ 正常値へ回復！' : '⚠️ 外れ値で汚染中'}</span></h3>
                <div class="metric-compare-grid">
                    <div class="metric-box ${wClean ? 'clean-state' : 'danger-state'}">
                        <span class="metric-lbl">体重の平均値（外れ値に弱い！）</span>
                        <span class="metric-val">${meanW.toFixed(1)} kg</span>
                    </div>
                    <div class="metric-box clean-state">
                        <span class="metric-lbl">体重の中央値（外れ値に強い！）</span>
                        <span class="metric-val">${medW.toFixed(2)} kg</span>
                    </div>
                </div>
                <canvas id="p3-live-canvas" class="live-canvas" width="440" height="175" aria-label="外れ値と回帰直線のリアルタイムグラフ"></canvas>
            </div>
        </div>
        ${drawerHtml}
    `;

    drawPhase3Canvas();

    wa.querySelectorAll('[data-p3-target]').forEach(td => {
        td.addEventListener('click', () => {
            p3SelectedId = td.dataset.p3Target;
            playSe('click');
            renderPhase3();
        });
    });

    wa.querySelectorAll('[data-p3-act]').forEach(btn => {
        btn.addEventListener('click', () => handlePhase3Action(btn.dataset.p3Act));
    });
}

function handlePhase3Action(action) {
    const t = P3_TARGETS.find(x => x.id === p3SelectedId && !p3Resolved[x.id]);
    if (!t) return;
    if (action === t.correctAction) {
        p3Resolved[t.id] = action;
        playSe(action === 'exclude' ? 'wash' : 'stamp');
        addScore(25, true);
        const done = Object.keys(p3Resolved).length;
        setProgress(44 + Math.round((done / P3_TARGETS.length) * 18));
        setOyakata(t.explainOk, 'good', action === 'keep' ? '改ざん阻止！' : '異常値クリア！');
        setLiveLog(`[OK] ${t.label} => ${action === 'exclude' ? '異常値除外' : '本物データ保護'} (+25pt)`);
        const nextUn = P3_TARGETS.find(x => !p3Resolved[x.id]);
        p3SelectedId = nextUn ? nextUn.id : null;
        renderPhase3();

        if (done >= P3_TARGETS.length) {
            const stars = calcStars(appState.phaseMisses);
            appState.phaseStars[3] = stars;
            const bonus = stars * 40;
            addScore(bonus, true);
            setProgress(62);
            setTimeout(() => {
                openEventModal(
                    `🔍 工程3 外れ値検査完了！第3世代へ進化！ ${'⭐'.repeat(stars)}`,
                    `全4か所を正しく判断できたな！（ミス ${appState.phaseMisses}回 ／ ボーナス +${bonus}pt）<br><br>` +
                    `<strong>【共通テスト・模試の超重要ポイント】</strong><br>` +
                    `・外れ値を放置すると<strong>平均値</strong>や<strong>回帰直線の傾き</strong>が大きく歪む（中央値は影響を受けにくい）。<br>` +
                    `・ただし、<strong>都合の悪い本物データ（低い評価など）を勝手に消すのはデータ改ざん（NG）！</strong>根拠ある判断が命だ！`,
                    '工程4：隠れ欠損値リペアへ ▶',
                    setupPhase4
                );
            }, 450);
        }
    } else {
        playSe('harisen');
        appState.phaseMisses++;
        addScore(0, false);
        shakeWorkspace();
        setOyakata(t.explainNg, 'warn', '喝！！やり直し');
        setLiveLog(`[MISS] ${t.label} の判断ミス！`);
    }
}

// ============================================================================
// 6. 工程4：隠れ欠損値リペア ＆「0埋め大爆発」実験室
// ============================================================================
const P4_ROWS = [
    { id: 0, place: '東京ドーム前',   diff: 12,  temp: 18.5, guests: 120 },
    { id: 1, place: '南大東島',       diff: '-', temp: 22.0, guests: 95  },
    { id: 2, place: '山奥ペンギン駅', diff: 15,  temp: '不明', guests: 110 },
    { id: 3, place: 'バナナ港',       diff: 11,  temp: 19.2, guests: ''  },
    { id: 4, place: '柴犬公園',       diff: 14,  temp: 17.8, guests: 135 },
    { id: 5, place: 'たこ焼き岬',     diff: 13,  temp: 20.1, guests: 140 }
];

const P4_MISSING = [
    {
        id: 'm_dash', row: 1, col: 'diff', rawLabel: '「-」（ハイフン）', field: '開花差(日)',
        validNums: [12, 15, 11, 14, 13], unit: '日',
        note: '2026年共通テスト本試験そのまま！表の「-」は記録なし＝<strong>欠損値</strong>だ！'
    },
    {
        id: 'm_unknown', row: 2, col: 'temp', rawLabel: '「不明」', field: '気温(℃)',
        validNums: [18.5, 22.0, 19.2, 17.8, 20.1], unit: '℃',
        note: '文字の「不明」や「N/A」も分析ソフトでは数値にならず<strong>欠損値</strong>扱いだ！'
    },
    {
        id: 'm_blank', row: 3, col: 'guests', rawLabel: '（空欄）', field: '来場者数(人)',
        validNums: [120, 95, 110, 135, 140], unit: '人',
        note: '入力漏れによる空白セル＝定番の<strong>欠損値</strong>だ！'
    }
];

let p4Fixed = {};
let p4SelectedId = null;
let p4ZeroTrapMsg = '';

function setupPhase4() {
    appState.phase = 4;
    appState.phaseMisses = 0;
    p4Fixed = {};
    p4SelectedId = 'm_dash';
    p4ZeroTrapMsg = '';
    updateStepPills(4);
    setProgress(64);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = '工程4：隠れ欠損値リペア ＆ 0埋めトラップ実験室';
    if (sEl) sEl.textContent = '空白だけでなく「-」や「不明」などの隠れ欠損値を見つけ出し適切に処置しろ！';
    setOyakata('おい新人！2026年本試験でも出た<strong>「隠れ欠損値（<code>-</code> や <code>不明</code>）」</strong>が紛れてるぞ！<br>3か所の欠損セルを正しく処置しろ！（※あえて「0で埋める」を押すとヤバい実験が見れるぞ…）', 'normal', '欠損スキャン');
    setHelperMutter('🍌 ボクバナナ助手', '「空欄めんどくさいし全部 0 入れとけばいいんじゃないすか〜？（フラグ）」');
    setLiveLog('PHASE 4 START: 隠れ欠損値（"-", "不明", 空欄）を3件検出');
    renderPhase4();
}

function drawPhase4Canvas(mc, showZeroCrash) {
    const cv = document.getElementById('p4-live-canvas');
    if (!cv || !mc) return;
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, W, H);

    const trueMean = calcMean(mc.validNums);
    const zeroMean = calcMean([...mc.validNums, 0]);
    const maxV = Math.max(1, trueMean * 1.25);

    c.fillStyle = '#18181B';
    c.font = '900 11px "M PLUS Rounded 1c", sans-serif';
    c.fillText(`📊 「${mc.field}」平均値シミュレーション比較`, 10, 18);

    const rows = [
        { lbl: '✅ 正しい平均(除外/補完)', val: trueMean, col: '#10B981' },
        { lbl: showZeroCrash ? '💥 0埋めした大惨事平均' : '⚠️ 仮に0埋めした場合', val: zeroMean, col: showZeroCrash ? '#EF4444' : '#F59E0B' }
    ];

    rows.forEach((rw, i) => {
        const y = 36 + i * 52;
        c.fillStyle = '#18181B';
        c.font = '800 11px "M PLUS Rounded 1c", sans-serif';
        c.fillText(`${rw.lbl}：${rw.val.toFixed(1)}${mc.unit}`, 12, y);
        const trackX = 12, trackY = y + 6, trackW = W - 24, trackH = 20;
        c.fillStyle = '#E4E4E7';
        c.fillRect(trackX, trackY, trackW, trackH);
        const fw = Math.max(8, Math.round((rw.val / maxV) * trackW));
        c.fillStyle = rw.col;
        c.fillRect(trackX, trackY, fw, trackH);
        c.strokeStyle = '#18181B';
        c.lineWidth = 2;
        c.strokeRect(trackX, trackY, trackW, trackH);
    });
}

function renderPhase4() {
    const wa = document.getElementById('work-area');
    if (!wa) return;

    const doneCount = Object.keys(p4Fixed).length;
    const headers = ['観測点', '開花差(日)', '気温(℃)', '来場者数(人)'];
    const cols = ['place', 'diff', 'temp', 'guests'];

    const rowsHtml = P4_ROWS.map((row, ri) => {
        const rowExcl = P4_MISSING.some(m => m.row === ri && p4Fixed[m.id]?.mode === 'exclude');
        const tds = cols.map(ck => {
            const m = P4_MISSING.find(x => x.row === ri && x.col === ck);
            if (m) {
                const fx = p4Fixed[m.id];
                if (fx) return `<td class="cell-fixed">${escapeHtml(fx.fillText)}</td>`;
                const sel = p4SelectedId === m.id ? 'cell-selected' : '';
                const rawDisp = row[ck] === '' ? '❓空欄' : `❓${row[ck]}`;
                return `<td class="cell-target ${sel}" data-p4-target="${m.id}">${escapeHtml(rawDisp)}</td>`;
            }
            return `<td>${escapeHtml(row[ck])}</td>`;
        }).join('');
        return `<tr class="${rowExcl ? 'row-excluded' : ''}">${tds}</tr>`;
    }).join('');

    const curMc = P4_MISSING.find(m => m.id === p4SelectedId && !p4Fixed[m.id]) || P4_MISSING.find(m => !p4Fixed[m.id]) || P4_MISSING[0];
    if (curMc && !p4Fixed[curMc.id]) p4SelectedId = curMc.id;
    const avgVal = calcMean(curMc.validNums).toFixed(1);

    const drawerHtml = doneCount < P4_MISSING.length ? `
        <div class="inspect-drawer">
            <h4 class="inspect-title">🔧 修復対象（残り ${P4_MISSING.length - doneCount}件）：${escapeHtml(P4_ROWS[curMc.row].place)}の「${escapeHtml(curMc.field)}」が ${escapeHtml(curMc.rawLabel)}！</h4>
            <p style="margin:0 0 8px; font-size:0.83rem; color:#52525B;">${curMc.note}</p>
            <div class="choice-grid">
                <button type="button" class="choice-card-btn" data-p4-act="exclude">
                    <strong>🗑️ この行ごと除外する（2026本試の手法）</strong>
                    <small>データ数は1件減るが、誤った値が入らず安全</small>
                </button>
                <button type="button" class="choice-card-btn" data-p4-act="mean">
                    <strong>📊 平均値（${avgVal}${curMc.unit}）で補完する</strong>
                    <small>データ数を保てる（※補完した記録を残すのが鉄則）</small>
                </button>
                <button type="button" class="choice-card-btn" data-p4-act="zero">
                    <strong>0️⃣ とりあえず「0」で埋める</strong>
                    <small>空欄より0を入れといた方が計算できそう…？</small>
                </button>
                <button type="button" class="choice-card-btn" data-p4-act="leave">
                    <strong>🙈 そのまま放置する</strong>
                    <small>面倒なので見なかったことにする</small>
                </button>
            </div>
            ${p4ZeroTrapMsg ? `<div class="zero-trap-alert">${p4ZeroTrapMsg}</div>` : ''}
        </div>
    ` : '';

    wa.innerHTML = `
        <div class="laundry-split">
            <div class="wash-panel">
                <h3 class="sub-panel-title"><span>🌡️ 観測データ表（欠損3か所）</span><span>修復 ${doneCount}/${P4_MISSING.length}</span></h3>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                </div>
            </div>
            <div class="chart-panel">
                <h3 class="sub-panel-title"><span>🧪 0埋め実験モニター</span><span>平均ズレ比較</span></h3>
                <canvas id="p4-live-canvas" class="live-canvas" width="420" height="142" aria-label="0埋め平均値比較グラフ"></canvas>
            </div>
        </div>
        ${drawerHtml}
    `;

    drawPhase4Canvas(curMc, Boolean(p4ZeroTrapMsg));

    wa.querySelectorAll('[data-p4-target]').forEach(td => {
        td.addEventListener('click', () => {
            p4SelectedId = td.dataset.p4Target;
            p4ZeroTrapMsg = '';
            playSe('click');
            renderPhase4();
        });
    });

    wa.querySelectorAll('[data-p4-act]').forEach(btn => {
        btn.addEventListener('click', () => handlePhase4Action(btn.dataset.p4Act));
    });
}

function handlePhase4Action(act) {
    const mc = P4_MISSING.find(m => m.id === p4SelectedId && !p4Fixed[m.id]);
    if (!mc) return;
    const trueMean = calcMean(mc.validNums);
    const zeroMean = calcMean([...mc.validNums, 0]);

    if (act === 'exclude' || act === 'mean') {
        p4ZeroTrapMsg = '';
        p4Fixed[mc.id] = act === 'exclude'
            ? { mode: 'exclude', fillText: '行除外済' }
            : { mode: 'mean', fillText: `${trueMean.toFixed(1)}${mc.unit}(補完)` };
        playSe('wash');
        addScore(25, true);
        const done = Object.keys(p4Fixed).length;
        setProgress(64 + Math.round((done / P4_MISSING.length) * 16));
        if (act === 'exclude') {
            setOyakata(`よし、<strong>行ごと除外</strong>したな！2026年本試験でも「欠損値 <code>-</code> を含む行を除外する」がそのまま出題された重要ワザだ！`, 'good', '的確な処置！');
            setLiveLog(`[REPAIR] ${mc.field} (${mc.rawLabel}) => 行除外 (+25pt)`);
        } else {
            setOyakata(`よし、<strong>平均値（${trueMean.toFixed(1)}${mc.unit}）で補完</strong>したな！データ数を保てるが、<strong>「補完した事実を記録する」</strong>のを忘れるなよ！`, 'good', 'データ数キープ');
            setLiveLog(`[REPAIR] ${mc.field} (${mc.rawLabel}) => 平均値補完 (+25pt)`);
        }
        const nextUn = P4_MISSING.find(m => !p4Fixed[m.id]);
        p4SelectedId = nextUn ? nextUn.id : null;
        renderPhase4();

        if (done >= P4_MISSING.length) {
            const stars = calcStars(appState.phaseMisses);
            appState.phaseStars[4] = stars;
            const bonus = stars * 40;
            addScore(bonus, true);
            setProgress(80);
            setTimeout(() => {
                openEventModal(
                    `🔧 工程4 欠損値リペア完了！最終世代へ進化！ ${'⭐'.repeat(stars)}`,
                    `隠れ欠損値まで全部キレイに処理できたな！（ミス ${appState.phaseMisses}回 ／ ボーナス +${bonus}pt）<br><br>` +
                    `<strong>【2026年本試験・欠損値の鉄則】</strong><br>` +
                    `・空欄だけでなく <code>-</code> や <code>不明</code> も欠損値。<br>` +
                    `・<strong>0で埋めるのは絶対NG！</strong>（「記録なし」が「数値の0」に化けて平均値が激減するため）`,
                    '最終工程5：共通テスト品質検査へ ▶',
                    setupPhase5
                );
            }, 450);
        }
    } else if (act === 'zero') {
        playSe('harisen');
        appState.phaseMisses++;
        addScore(0, false);
        shakeWorkspace();
        p4ZeroTrapMsg = `💥 0埋め大爆発！！「記録なし」を 0${mc.unit} にしたせいで、平均が ${trueMean.toFixed(1)}${mc.unit} → ${zeroMean.toFixed(1)}${mc.unit} にガクッと激減したぞ！行除外か平均値補完を選べ！`;
        setOyakata(`バカヤロウ！！「記録なし」と「数値の0」は全然別物だ！<br>右のグラフを見ろ、<strong>0埋めしたせいで平均が暴落</strong>しただろうが！`, 'warn', '0埋め大爆発！');
        setLiveLog(`[TRAP] 0埋めにより平均値が ${trueMean.toFixed(1)} -> ${zeroMean.toFixed(1)} へ破壊！`);
        renderPhase4();
    } else {
        playSe('ng');
        appState.phaseMisses++;
        addScore(0, false);
        shakeWorkspace();
        p4ZeroTrapMsg = '🚫 放置は厳禁！文字「-」「不明」や空欄が残ったままだと、集計エラーや母数ズレが起きるぞ！';
        setOyakata('見なかったことにするな！欠損値を放置すると表計算や統計ソフトがエラーを吐くぞ！', 'warn', 'サボり禁止！');
        setLiveLog('[MISS] 欠損値放置はNG！');
        renderPhase4();
    }
}

// ============================================================================
// 7. 工程5：共通テスト実戦・品質検査（全8問・文長均等化＆均等シャッフル）
// ============================================================================
const QUIZ_BANK = [
    {
        id: 'q1',
        tag: '尺度水準・定番',
        q: 'クラスの「出席番号（1番〜40番）」はどの尺度水準に分類されるか？',
        opts: ['名義尺度（質的データ）', '順序尺度（質的データ）', '間隔尺度（量的データ）', '比例尺度（量的データ）'],
        answer: 0,
        exp: '出席番号は数字で書かれていても単なる個人識別のラベル。足し算や平均に意味がないため<strong>名義尺度（質的データ）</strong>だ！'
    },
    {
        id: 'q2',
        tag: '2025本試系統',
        q: '4つの尺度水準のうち「量的データ（定量的データ）」に分類される組み合わせとして正しいものは？',
        opts: ['名義尺度 と 順序尺度', '順序尺度 と 間隔尺度', '間隔尺度 と 比例尺度', '名義尺度 と 比例尺度'],
        answer: 2,
        exp: '<strong>名義・順序＝質的データ</strong>、<strong>間隔・比例＝量的データ</strong>！共通テスト第6章の超定番だぞ。'
    },
    {
        id: 'q3',
        tag: '間隔 vs 比例',
        q: '「気温 20℃ は 10℃ の2倍暑いとは言えないが、体重 6kg は 3kg の2倍重いと言える」理由として最も適切なものは？',
        opts: [
            '気温は名義尺度に分類される質的なデータだから',
            '気温の0℃は絶対的な無を表すゼロではないから',
            '体重は整数単位でしか測定できないデータだから',
            '気温はマイナスの値をとることが絶対にないから'
        ],
        answer: 1,
        exp: '間隔尺度（気温℃・偏差値）は0に「絶対的な無」の意味がないため<strong>比（2倍）はNG</strong>、比例尺度（体重・身長・回数）は0が真のゼロなので比もOK！'
    },
    {
        id: 'q4',
        tag: '2026追試系統',
        q: '文化祭アンケートで「たこ焼き」「タコヤキ」「ﾀｺﾔｷ」を識別コード「3001」に統一する（コーディング）メリットとして、<strong>誤っているもの</strong>はどれ？',
        opts: [
            '表記ゆれを気にせず正確に集計・検索ができる',
            '長い文字列より表全体のデータ量を削減できる',
            'コード番号の平均や標準偏差で人気傾向を出せる',
            '模擬店名を変更するときコード対応表の修正で済む'
        ],
        answer: 2,
        exp: '2026年追試験の超名作トラップ！模擬店の識別コードは名義尺度なので、<strong>コード番号の平均値や標準偏差を計算しても完全に無意味</strong>だぞ！'
    },
    {
        id: 'q5',
        tag: '2025模試系統',
        q: 'データの中に極端に大きい「外れ値」が1個混ざったまま放置した場合、起きやすい影響として正しいものは？',
        opts: [
            '中央値だけが極端に大きくなり平均値はほぼ変わらない',
            '平均や回帰直線の傾きが歪み中央値は影響を受けにくい',
            '平均値も中央値もすべての代表値がまったく変化しない',
            'データの個数（総件数）が表計算ソフトで自動的に減る'
        ],
        answer: 1,
        exp: '<strong>平均値</strong>と<strong>回帰直線</strong>は外れ値に強く引っ張られる！一方、真ん中の順位を見る<strong>中央値</strong>は外れ値に強いのが特徴だ。'
    },
    {
        id: 'q6',
        tag: '2026本試系統',
        q: '気象観測データの表で、ある観測点の開花日欄に「-（ハイフン）」が入っていた。これは何を意味し、どう扱うのが適切か？',
        opts: [
            '補数を意味するので0に書き換えて平均を出す',
            '欠損値を意味するので行除外や適切な補完を行う',
            '乱数を意味するのでそのまま足し算の計算に使う',
            '最頻値を意味するので一番多い日付として数える'
        ],
        answer: 1,
        exp: '2026年本試験そのまま！記録がない「-」は<strong>欠損値</strong>。0を入れると平均が壊れるため、行除外（または記録付きで代表値補完）で対処するぞ！'
    },
    {
        id: 'q7',
        tag: '2024進研模試系統',
        q: '商品の満足度アンケートを分析するとき、「星1の低いレビューは平均点が下がって見栄えが悪いので外れ値として全部削除する」行為がNGな理由は？',
        opts: [
            '行を削除するとファイル全体の保存容量が増えてしまうから',
            '正当な低評価を勝手に省くと分析の信頼性が損なわれるから',
            '満足度は比例尺度のため削除操作がソフト上で行えないから',
            '星1の回答は欠損値に当たるため0点へ一括置換すべきだから'
        ],
        answer: 1,
        exp: '入力ミス（体重500kg等）は除外すべきだが、<strong>都合の悪い本物データを消すのはデータ改ざん！</strong>分析の妥当性が崩壊するぞ。'
    },
    {
        id: 'q8',
        tag: '2025進研模試系統',
        q: 'データ分析を始める前に「異常値や欠損値の有無」を必ず確認する理由として、最も適切なものは？',
        opts: [
            '質問設計の不備に気づけ、統計値の信頼性も守れるから',
            '名義尺度のデータにしか異常値は含まれない仕様だから',
            '事前に確認すれば母集団の人数そのものを増やせるから',
            '欠損値が多いほど相関係数が必ず 1 に近づく性質だから'
        ],
        answer: 0,
        exp: '2025年進研模試の重要ポイント！事前の異常値・欠損値チェックは、<strong>①分散・平均など統計値の信頼性確保</strong>だけでなく、<strong>②質問設計の不備発見</strong>にもつながるぞ！'
    }
];

let p5Queue = [];
let p5Idx = 0;
let p5Answered = false;

function setupPhase5(customQueue = null) {
    appState.phase = 5;
    appState.phaseMisses = 0;
    appState.isRetryWrongMode = Array.isArray(customQueue);
    const source = customQueue ? [...customQueue] : [...QUIZ_BANK];
    const balancedSlots = buildBalancedSlots(source.length, 4);
    p5Queue = source.map((q, i) => shuffleQuizQuestion(q, balancedSlots[i]));
    p5Idx = 0;
    p5Answered = false;
    if (!appState.isRetryWrongMode) {
        appState.quizResults = [];
    }
    updateStepPills(5);
    setProgress(80);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = appState.isRetryWrongMode ? '🔥 弱点リベンジ：間違えた問題だけ再特訓！' : '工程5：共通テスト実戦・品質検査（全8問）';
    if (sEl) sEl.textContent = appState.isRetryWrongMode ? '苦手をゼロにして完全合格をもぎ取れ！' : '焦らず1問ずつ見抜いて、全ライン完全出荷を目指せ！';
    setOyakata(
        appState.isRetryWrongMode
            ? 'よし、さっき間違えた<strong>弱点問題だけ再特訓</strong>だ！今度は一発で仕留めろよ！'
            : 'いよいよ最終の<strong>品質検査（全8問）</strong>だ！<br>共通テスト本番の引っかけを全部見抜いて、一人前のクリーナーになれ！',
        'normal',
        appState.isRetryWrongMode ? '特訓モード！' : '最終品質検査'
    );
    setHelperMutter('🐧 チルペンギン助手', '「これが終わったらみんなで熱いお茶飲んで帰れるペン…がんばれペン…」');
    setLiveLog(`PHASE 5 START: 品質検査開始（全${p5Queue.length}問）`);
    renderPhase5();
}

function renderPhase5() {
    const wa = document.getElementById('work-area');
    if (!wa) return;
    if (p5Idx >= p5Queue.length) {
        const correctCnt = p5Queue.length - appState.phaseMisses;
        const stars = calcStars(appState.phaseMisses);
        if (!appState.isRetryWrongMode) {
            appState.phaseStars[5] = stars;
            const bonus = stars * 50;
            addScore(bonus, true);
        } else {
            addScore(correctCnt * 10, true);
        }
        setProgress(100);
        setLiveLog(`QUALITY CHECK COMPLETE: ${correctCnt}/${p5Queue.length}問正解`);
        openEventModal(
            appState.isRetryWrongMode ? '🔥 弱点再特訓 完了！' : `📋 品質検査 完了！ ${'⭐'.repeat(stars)}`,
            `結果：<strong>${correctCnt} / ${p5Queue.length} 問正解！</strong><br><br>` +
            `データは「集めて終わり」じゃない。<strong>尺度を見極め・表記を揃え・外れ値と欠損値を正しく洗って初めて価値が生まれる</strong>んだぞ！`,
            '結果＆あいことばを見る 🎉',
            showClearScreen
        );
        return;
    }

    const q = p5Queue[p5Idx];
    p5Answered = false;
    setProgress(80 + Math.round((p5Idx / p5Queue.length) * 20));
    const labels = ['ア', 'イ', 'ウ', 'エ'];
    wa.innerHTML = `
        <div class="quiz-box">
            <div class="quiz-meta-row">
                <span class="quiz-tag">📌 ${escapeHtml(q.tag)}</span>
                <strong style="font-size:0.86rem;">Q ${p5Idx + 1} / ${p5Queue.length}</strong>
            </div>
            <p class="quiz-q-text">${q.q}</p>
            <div class="quiz-options">
                ${q.shuffledOpts.map((opt, idx) => `
                    <button type="button" class="quiz-opt-btn" data-q-opt="${idx}">
                        <strong>${labels[idx]}.</strong> ${escapeHtml(opt)}
                    </button>
                `).join('')}
            </div>
            <div id="quiz-feedback-slot"></div>
        </div>
    `;

    wa.querySelectorAll('[data-q-opt]').forEach(btn => {
        btn.addEventListener('click', () => handlePhase5Answer(Number(btn.dataset.qOpt)));
    });
}

function handlePhase5Answer(chosenIdx) {
    if (p5Answered) return;
    p5Answered = true;
    const q = p5Queue[p5Idx];
    const isOk = chosenIdx === q.shuffledAnswer;
    const btns = document.querySelectorAll('[data-q-opt]');
    btns.forEach((b, idx) => {
        b.disabled = true;
        if (idx === q.shuffledAnswer) b.classList.add('correct');
        else if (idx === chosenIdx && !isOk) b.classList.add('wrong');
    });

    const baseQ = QUIZ_BANK.find(x => x.id === q.id) || q;
    const existing = appState.quizResults.find(r => r.qObj.id === q.id);
    if (existing) {
        existing.chosenText = q.shuffledOpts[chosenIdx];
        existing.correct = isOk;
    } else {
        appState.quizResults.push({ qObj: baseQ, chosenText: q.shuffledOpts[chosenIdx], correct: isOk });
    }

    if (isOk) {
        playSe('ok');
        addScore(30, true);
        setOyakata('ふふん、お見事！しっかり本質が見えてるじゃないか！', 'good', '合格スタンプ！');
        setLiveLog(`[PASS] Q${p5Idx + 1} (${q.tag}) 正解 +30pt`);
    } else {
        playSe('ng');
        appState.phaseMisses++;
        addScore(0, false);
        shakeWorkspace();
        setOyakata('惜しいな新人！解説をよく読んで、あとで「弱点再特訓」でリベンジするんだぞ！', 'warn', '要チェック！');
        setLiveLog(`[FAIL] Q${p5Idx + 1} (${q.tag}) 不正解 → 復習リスト登録`);
    }

    const slot = document.getElementById('quiz-feedback-slot');
    if (slot) {
        slot.innerHTML = `
            <div class="quiz-feedback-box">
                <strong>${isOk ? '✅ 正解！' : '❌ 不正解…'}</strong> ${q.exp}
            </div>
            <div class="quiz-next-row">
                <button type="button" class="btn-main" id="btn-quiz-next">
                    ${p5Idx + 1 >= p5Queue.length ? '検査を終了する 🎉' : '次の問題へ ▶'}
                </button>
            </div>
        `;
        const nextBtn = document.getElementById('btn-quiz-next');
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                playSe('click');
                p5Idx++;
                renderPhase5();
            });
        }
    }
}

// ============================================================================
// 8. クリア画面・完全復習レビュー・あいことばコピー
// ============================================================================
function showClearScreen() {
    switchScreen('screen-clear');
    playSe('clear');

    let rank = 'C';
    let comment = '「まだまだ修行が足りんぞ！虎の巻を読んで再挑戦だ！」';
    let starCnt = 2;
    if (appState.score >= 820) {
        rank = 'S';
        starCnt = 5;
        comment = '「ふっ、伝説級のデータ洗濯職人だな！特別に定時退勤＆おやつを許してやろう！」';
    } else if (appState.score >= 660) {
        rank = 'A';
        starCnt = 4;
        comment = '「うむ、なかなかの腕前だ！もう立派な工場の主力メンバーだな！」';
    } else if (appState.score >= 480) {
        rank = 'B';
        starCnt = 3;
        comment = '「まあまあだな。間違えた問題だけ再特訓すれば完璧になるぞ！」';
    }

    const rEl = document.getElementById('rank-display');
    const stEl = document.getElementById('stars-display');
    const scEl = document.getElementById('score-final');
    const cmEl = document.getElementById('clear-comment');
    if (rEl) rEl.textContent = rank;
    if (stEl) stEl.textContent = '⭐'.repeat(starCnt) + '☆'.repeat(5 - starCnt);
    if (scEl) scEl.textContent = `${appState.score} pt`;
    if (cmEl) cmEl.textContent = comment;

    const phaseNames = { 1: '①尺度', 2: '②表記ゆれ', 3: '③外れ値', 4: '④欠損値', 5: '⑤品質検査' };
    const starList = document.getElementById('phase-star-list');
    if (starList) {
        starList.innerHTML = [1, 2, 3, 4, 5].map(n => {
            const s = appState.phaseStars[n] || 1;
            return `<span class="phase-star-chip">${phaseNames[n]} ${'⭐'.repeat(s)}</span>`;
        }).join('');
    }

    const wrongItems = appState.quizResults.filter(r => !r.correct);
    const totalQuiz = appState.quizResults.length || QUIZ_BANK.length;
    const okQuiz = totalQuiz - wrongItems.length;
    const revTxt = document.getElementById('review-status-text');
    const retryBtn = document.getElementById('btn-retry-wrong');
    if (revTxt) {
        revTxt.textContent = wrongItems.length === 0
            ? `🏆 品質検査：${okQuiz}/${totalQuiz}問 パーフェクト達成！`
            : `📋 品質検査：${okQuiz}/${totalQuiz}問 正解（あと ${wrongItems.length} 問を復習しよう！）`;
    }
    if (retryBtn) {
        retryBtn.style.display = wrongItems.length > 0 ? 'inline-block' : 'none';
    }
}

function openReviewModal() {
    const modal = document.getElementById('review-modal');
    const list = document.getElementById('review-list');
    if (!modal || !list) return;
    const items = appState.quizResults.length ? appState.quizResults : QUIZ_BANK.map(q => ({ qObj: q, chosenText: '', correct: false }));
    list.innerHTML = items.map((r, i) => `
        <div class="review-item ${r.correct ? 'ok' : 'ng'}">
            <div class="review-item-head">
                ${r.correct ? '✅' : '❌'} Q${i + 1} [${escapeHtml(r.qObj.tag)}] ${r.qObj.q}
            </div>
            <div class="review-item-exp">
                <strong>正解：${escapeHtml(r.qObj.opts[r.qObj.answer])}</strong><br>
                ${r.qObj.exp}
            </div>
        </div>
    `).join('');
    modal.classList.remove('hidden');
    playSe('click');
}

function copyKeyword() {
    const el = document.getElementById('keyword-val');
    const btn = document.getElementById('btn-copy-keyword');
    if (!el) return;
    const text = el.textContent.trim();
    const markDone = () => {
        playSe('ok');
        if (btn) {
            const orig = btn.textContent;
            btn.textContent = '✅ コピー完了！';
            btn.classList.add('copied');
            setTimeout(() => {
                btn.textContent = orig;
                btn.classList.remove('copied');
            }, 2000);
        }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markDone).catch(() => {
            fallbackCopy(text);
            markDone();
        });
    } else {
        fallbackCopy(text);
        markDone();
    }
}

function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
}

// ============================================================================
// 9. イベント配線・初期化（物理A/B/Cミニボタン含む）
// ============================================================================
function goHome() {
    playSe('click');
    document.getElementById('event-overlay')?.classList.add('hidden');
    switchScreen('screen-title');
}

function startFullGame() {
    appState.score = 0;
    appState.combo = 0;
    appState.phaseStars = {};
    appState.quizResults = [];
    appState.isRetryWrongMode = false;
    addScore(0, false);
    playSe('click');
    switchScreen('screen-game');
    setupPhase1();
}

function bindEvents() {
    document.getElementById('btn-start-game')?.addEventListener('click', startFullGame);
    document.getElementById('btn-replay-all')?.addEventListener('click', startFullGame);
    document.getElementById('btn-home')?.addEventListener('click', goHome);
    document.getElementById('btn-clear-home')?.addEventListener('click', goHome);
    document.getElementById('event-btn')?.addEventListener('click', closeEventModalAndRun);
    document.getElementById('btn-bgm')?.addEventListener('click', toggleBgm);
    document.getElementById('btn-se')?.addEventListener('click', toggleSe);
    document.getElementById('btn-copy-keyword')?.addEventListener('click', copyKeyword);

    // 携帯端末の物理A/B/Cボタン
    document.getElementById('btn-pet-clean')?.addEventListener('click', () => {
        playSe('wash');
        const wrap = document.getElementById('lcd-creature-wrap');
        if (wrap) {
            wrap.classList.remove('bubble-pop');
            void wrap.offsetWidth;
            wrap.classList.add('bubble-pop');
        }
        rotateHelperMutter();
        setLiveLog('[CARE] 🫧 あわ撫で実行！ダストっちが少しツヤツヤした！');
    });

    document.getElementById('btn-tip-charge')?.addEventListener('click', () => {
        playSe('stamp');
        const tip = PHASE_TIPS[appState.phase] || PHASE_TIPS[1];
        setHelperMutter('📟 CLEAN-V10 テスト豆知識', tip);
        setLiveLog('[TIP] 共通テスト要点メモを端末へ表示');
    });

    const openGuide = () => {
        playSe('click');
        document.getElementById('guide-modal')?.classList.remove('hidden');
    };
    const closeGuide = () => {
        playSe('click');
        document.getElementById('guide-modal')?.classList.add('hidden');
    };
    document.getElementById('btn-guide')?.addEventListener('click', openGuide);
    document.getElementById('btn-title-guide')?.addEventListener('click', openGuide);
    document.getElementById('btn-unit-guide')?.addEventListener('click', openGuide);
    document.getElementById('btn-close-guide')?.addEventListener('click', closeGuide);
    document.getElementById('btn-close-guide-foot')?.addEventListener('click', closeGuide);

    document.getElementById('btn-open-review')?.addEventListener('click', openReviewModal);
    const closeReview = () => {
        playSe('click');
        document.getElementById('review-modal')?.classList.add('hidden');
    };
    document.getElementById('btn-close-review')?.addEventListener('click', closeReview);
    document.getElementById('btn-close-review-foot')?.addEventListener('click', closeReview);

    document.getElementById('btn-retry-wrong')?.addEventListener('click', () => {
        const wrongQs = appState.quizResults.filter(r => !r.correct).map(r => r.qObj);
        if (!wrongQs.length) return;
        playSe('click');
        switchScreen('screen-game');
        setupPhase5(wrongQs);
    });

    ['guide-modal', 'review-modal'].forEach(id => {
        const m = document.getElementById(id);
        m?.addEventListener('click', e => {
            if (e.target === m) m.classList.add('hidden');
        });
    });

    renderLcdCreature(0);
}

document.addEventListener('DOMContentLoaded', bindEvents);
