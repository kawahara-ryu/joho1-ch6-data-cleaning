/**
 * 共通テスト実戦演習 ＆ LegoSuite 全マシマシ統合モジュール
 * 対象: （6章体験型）データクリーニング工場
 * ポータルID: ch6-cleaning（完全同期）
 */
(function initCh6CleaningSuite() {
    if (typeof LegoSuite === 'undefined') return;

    const sound = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : null;
    const APP_ID = 'ch6-cleaning';
    const PASSCODE = '外れ値として検出され、工場長に呼び出されたねこ';

    let suiteScore = 0;
    const syncStampIfReady = () => {
        if (typeof LegoUI !== 'undefined' && LegoUI.recordStamp) {
            LegoUI.recordStamp(APP_ID, {
                title: 'データクリーニング工場',
                chapter: 6,
                charName: '洗濯親方ハムスター',
                bestScore: Math.max(1800, suiteScore),
                rank: suiteScore >= 2400 ? 'SSS' : 'AAA',
                passcode: PASSCODE
            });
        }
    };

    const suite = LegoSuite.create({
        appId: APP_ID,
        appTitle: 'データクリーニング工場',
        chapter: 6,
        unitTitle: 'データの前処理・尺度水準＆クロス集計',
        charName: '洗濯親方＆脱力助手猫',
        mascotSrc: './boss_oyakata.jpg',
        mascotQuote: '欠損値を雑に0埋めすると平均が壊れるぞ！まずはデータの中身を洗え！',
        passcode: PASSCODE,
        sound,
        getScore: () => suiteScore,
        addScore: (pts) => {
            suiteScore += pts;
            if (suiteScore >= 1200) syncStampIfReady();
        },
        onMiss: () => {},
        jobLadder: [
            { minScore: 0, title: '泥データ仕分け見習い' },
            { minScore: 1000, title: 'クレンジング主任' },
            { minScore: 2200, title: 'データ品質管理課長' },
            { minScore: 3400, title: '洗濯親方直伝マイスター' }
        ],
        cramFormulas: [
            { head: '前処理の3大トラブル', body: '欠損値（未記入）・外れ値（極端な異常値）・表記ゆれ（全角/半角・漢字/カナ）' },
            { head: '欠損値0埋めの大罠', body: '未回答を0に置換すると平均値が実態より大きく低下！除外や代表値補完を判断' },
            { head: '4つの尺度水準', body: '名義(番号)→順序(順位)→間隔(気温℃・差OK)→比例(身長/金額・比OK)' },
            { head: 'クロス集計と層別', body: '度数だけでなく構成比(％)で比較！全体と層別で傾向が逆転する交絡に注意' }
        ],
        diagnoseMistake: (q) => {
            if (['ア', 'イ', 'ウ', 'エ'].includes(q.label)) {
                return { id: 'dirty_data', name: '前処理トラブル見落とし症候群', tip: '未入力＝欠損値、表記バラつき＝表記ゆれ、桁違い＝外れ値を表の実物から区別！' };
            }
            if (['オ', 'カ'].includes(q.label)) {
                return { id: 'scale_mix', name: '尺度水準・計算可否ごっちゃ病', tip: '郵便番号や男女コード（名義尺度）の平均や大小比較は無意味！' };
            }
            return { id: 'cross_trap', name: '度数そのまま比較トラップ', tip: '母数（合計人数）が違うグループは必ず割合（構成比％）と層別で比べよう！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：汚れたCSVの前処理 ＆ 4尺度水準',
                badge: '生データ実物表・4尺度比較表（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：生データの不備', body: '表1の「表記バラつき＝表記ゆれ」「空欄＝欠損値」「950分＝外れ値」を区別！' },
                    { head: 'STEP 2：欠損値0埋めの罠', body: '未記入を0に置換すると分子が増えず分母だけ増えて<b>平均が実態より低下</b>！' },
                    { head: 'STEP 3：4つの尺度水準', body: '名義(分類のみ) → 順序(大小) → 間隔(差OK/℃) → 比例(絶対0あり/比OK)！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        収集したままの生データには、分析を歪める不備が混在している。<strong>表1</strong>のID002のように同じ意味なのに「自転車」「チャリ」と記載が統一されていない状態を <span class="ls-blank-chip" id="ls-chip-0">ア</span> といい、ID003のように値が抜けている状態を <span class="ls-blank-chip" id="ls-chip-1">イ</span> という。またID004の「950分」のように他の値から極端に離れた値は <span class="ls-blank-chip" id="ls-chip-2">ウ</span> と呼ばれる。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🏭 図1：工場に届いた汚れたアンケートCSV（表1）＆ 4つの尺度水準（表2）</div>
                        <div class="ls-img-figure">
                            <img src="./hero_factory.jpg" alt="データクリーニング工場" class="ls-img-thumb">
                            <div style="flex:1;min-width:210px;">
                                <table class="ls-table">
                                    <thead><tr><th>ID</th><th>学年</th><th>通学手段</th><th>時間(分)</th><th>異常タイプ</th></tr></thead>
                                    <tbody>
                                        <tr><td>001</td><td>1年</td><td>自転車</td><td>15</td><td>正常データ</td></tr>
                                        <tr><td>002</td><td>2年</td><td>チャリ</td><td>20</td><td class="hl-blank">［ア］</td></tr>
                                        <tr><td>003</td><td>1年</td><td>徒歩</td><td>（空欄）</td><td class="hl-blank">［イ］</td></tr>
                                        <tr><td>004</td><td>3年</td><td>電車</td><td>950</td><td class="hl-blank">［ウ］</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <table class="ls-table" style="margin-top:8px;">
                            <thead><tr><th>尺度水準</th><th>具体例</th><th>できる比較・計算</th></tr></thead>
                            <tbody>
                                <tr><td class="hl-blank">［エ］尺度</td><td>性別コード(1:男,2:女)・郵便番号</td><td>分類・最頻値のみ（平均不可）</td></tr>
                                <tr><td>順序尺度</td><td>成績ランク(A/B/C)・満足度5段階</td><td>大小の順番比較・中央値</td></tr>
                                <tr><td>間隔尺度</td><td>摂氏温度(℃)・西暦年</td><td>差の計算・平均値（比率は不可）</td></tr>
                                <tr><td class="hl-blank">［オ］尺度</td><td>通学時間(分)・身長(cm)・金額(円)</td><td>絶対0があり「2倍」等の比率もOK</td></tr>
                            </tbody>
                        </table>
                        <div class="ls-mini-note">💡 ID004の「950分（約16時間）」は「95分」の入力ミスが疑われるため、原因確認後に処理方針を決める！</div>
                    </div>

                    <p class="ls-passage-text">
                        データの性質を分類する4つの尺度水準のうち、<strong>表2</strong>で番号自体に大小の意味がないものは <span class="ls-blank-chip" id="ls-chip-3">エ</span> 尺度、絶対的な0が存在し「2倍・半分」の計算ができるものは <span class="ls-blank-chip" id="ls-chip-4">オ</span> 尺度である。なお、表1のID003の空欄に機械的に「0」を入力して平均を求めると、通学時間の平均値は実態より <span class="ls-blank-chip" id="ls-chip-5">カ</span> なる危険がある。このように分析前にデータを整える一連の工程を <span class="ls-blank-chip" id="ls-chip-6">キ</span> という。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：「自転車」「チャリ」など表記の不統一（表1 ID002）', opts: ['表記ゆれ', '欠損値', '外れ値', '多重共線性'], ans: 0, hint: '同じ言葉なのに漢字・カナ・略称などがバラバラに書かれた状態！', exp: '同義の語が異なる表記で混在し別集計されてしまう現象を<strong>表記ゆれ</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：値が未記入・空欄になっている状態（表1 ID003）', opts: ['欠損値', '外れ値', '中央値', '特異値'], ans: 0, hint: 'データの一部が欠けて損なわれている値のこと！', exp: '未回答や計測失敗で値が抜け落ちているものを<strong>欠損値</strong>といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：他のデータ群から極端にかけ離れた値（表1 ID004）', opts: ['外れ値', '最頻値', '基準値', '理論値'], ans: 0, hint: '15〜20分の中に950分が混ざっているよ！', exp: '他のデータから大きく外れた値を<strong>外れ値</strong>といい、入力ミスか実データか確認が必要です。' },
                    { label: 'エ', title: '空欄［エ］：郵便番号や性別コードなど分類のみに使う尺度（表2）', opts: ['名義', '比例', '間隔', '順序'], ans: 0, hint: '名前（名義）の代わりに番号を振っているだけの尺度！', exp: '<strong>名義尺度</strong>は分類用ラベルであり、平均や大小比較には意味がありません。' },
                    { label: 'オ', title: '空欄［オ］：絶対0があり「2倍」などの比が成り立つ尺度（表2）', opts: ['比例', '名義', '順序', '間隔'], ans: 0, hint: '身長・時間・金額など比率（何倍）を語れる最上位の尺度！', exp: '絶対原点0をもつ時間・長さ・金額などは<strong>比例尺度</strong>です（摂氏温度℃は間隔尺度）。' },
                    { label: 'カ', title: '空欄［カ］：欠損値を機械的に「0」で埋めて平均をとった場合の影響', opts: ['低く', '高く', '不変に', '無限に'], ans: 0, hint: '分母（人数）が増えるのに分子（合計）は0しか増えないよ！', exp: '未記入を0分扱いすると合計は増えず人数だけ増えるため、平均値が実態より<strong>低く</strong>歪みます。' },
                    { label: 'キ', title: '空欄［キ］：分析前に欠損・表記ゆれ・外れ値を整える工程の総称', opts: ['データクレンジング', '暗号化処理', 'パケット交換', '標本化処理'], ans: 0, hint: 'データを洗濯してキレイにする（cleansing）前処理工程！', exp: '分析に適した品質へデータを洗浄・整形する前処理を<strong>データクレンジング</strong>といいます。' }
                ]
            },
            {
                shortName: '類題2（応用）：クロス集計表 ＆ 層別逆転（交絡）',
                badge: 'クロス集計表・全体vs層別比較SVG（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：母数の違いに注意', body: '表1はA店100人 vs B店200人！人数ではなく<b>構成比（％）＝度数÷合計×100</b>で比べる！' },
                    { head: 'STEP 2：層別分析で分解', body: '図1のように「昼層」「夕方層」へ分けると、どちらの層でもB店が勝っている！' },
                    { head: 'STEP 3：シンプソンのパラドックス', body: '全体集計と層別集計で大小が逆転する現象！黒幕は時間帯などの<b>交絡因子</b>！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        2つ以上の質的変数を縦と横に掛け合わせて集計した<strong>表1</strong>のような表を <span class="ls-blank-chip" id="ls-chip-0">ア</span> という。表1のリピート人数だけ見るとB店（90人）がA店（60人）より多いが、母数が異なるため構成比で比較すると、A店は <span class="ls-blank-chip" id="ls-chip-1">イ</span> %、B店は <span class="ls-blank-chip" id="ls-chip-2">ウ</span> %となり、全体ではA店の方が高い。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">📊 表1：購買ログのクロス集計表 ＆ 図1：全体 vs 時間帯別（層別）リピート率</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">表1：店舗別アンケート集計</div>
                                <table class="ls-table">
                                    <thead><tr><th>店舗</th><th>リピート</th><th>初回</th><th>合計</th><th>割合</th></tr></thead>
                                    <tbody>
                                        <tr><td>A店</td><td>60人</td><td>40人</td><td>100人</td><td class="hl-blank">［イ］%</td></tr>
                                        <tr><td>B店</td><td>90人</td><td>110人</td><td>200人</td><td class="hl-blank">［ウ］%</td></tr>
                                    </tbody>
                                </table>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：時間帯別（層別）で見ると逆転！</div>
                                <svg class="ls-svg-light" viewBox="0 0 270 128" aria-label="層別比較グラフ">
                                    <text x="10" y="16" font-size="10" font-weight="800" fill="#0f172a">全体合計：B店(45%) &lt; A店(60%)</text>
                                    <text x="10" y="34" font-size="9.5" font-weight="700" fill="#334155">▼ 昼ピーク層</text>
                                    <rect x="85" y="24" width="54" height="13" rx="3" fill="#0ea5e9"/>
                                    <text x="144" y="34" font-size="9.5" font-weight="800" fill="#0369a1">A: 45%</text>
                                    <rect x="85" y="40" width="60" height="13" rx="3" fill="#f97316"/>
                                    <text x="150" y="50" font-size="9.5" font-weight="800" fill="#c2410c">B: 50% (勝!)</text>
                                    <text x="10" y="76" font-size="9.5" font-weight="700" fill="#334155">▼ 夕方常連層</text>
                                    <rect x="85" y="66" width="96" height="13" rx="3" fill="#0ea5e9"/>
                                    <text x="186" y="76" font-size="9.5" font-weight="800" fill="#0369a1">A: 80%</text>
                                    <rect x="85" y="82" width="102" height="13" rx="3" fill="#f97316"/>
                                    <text x="192" y="92" font-size="9.5" font-weight="800" fill="#c2410c">B: 85% (勝!)</text>
                                    <rect x="8" y="102" width="254" height="20" rx="4" fill="#fef3c7" stroke="#f59e0b"/>
                                    <text x="135" y="115" text-anchor="middle" font-size="9" font-weight="800" fill="#92400e">※B店は昼客が多くA店は夕方客が多いため全体で逆転!</text>
                                </svg>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        ところが、顧客を「昼ピーク層」と「夕方常連層」に分けて比較する <span class="ls-blank-chip" id="ls-chip-3">エ</span> を行うと、<strong>図1</strong>のようにどちらの層でもB店がA店を上回っている。このように集団を分けると全体の傾向と逆転する現象は、背後にある時間帯という <span class="ls-blank-chip" id="ls-chip-4">オ</span> の偏りが原因であり、統計ではこれを <span class="ls-blank-chip" id="ls-chip-5">カ</span> のパラドックスと呼ぶ。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：2つの質的項目を縦横に組み合わせて集計した表（表1）', opts: ['クロス集計表', '真理値表', '正規分布表', 'ハッシュ表'], ans: 0, hint: '「店舗」×「リピート有無」を交差（クロス）させて集計しているよ！', exp: '2つ以上の属性を掛け合わせて度数や構成比を整理した表を<strong>クロス集計表</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：表1におけるA店のリピート構成比（％）', opts: ['60', '40', '50', '75'], ans: 0, hint: '60人 ÷ 100人 × 100 で計算しよう！', exp: 'A店は 60 ÷ 100 ＝ <strong>60%</strong> です。' },
                    { label: 'ウ', title: '空欄［ウ］：表1におけるB店のリピート構成比（％）', opts: ['45', '35', '55', '90'], ans: 0, hint: '90人 ÷ 200人 × 100（度数90に釣られない！）', exp: 'B店は 90 ÷ 200 ＝ <strong>45%</strong> です。度数90人だけ見て誤認するのが定番の罠です。' },
                    { label: 'エ', title: '空欄［エ］：データを共通の条件・グループごとに分けて分析する手法', opts: ['層別分析', '暗号解析', '符号変換', '補数演算'], ans: 0, hint: '「昼層」「夕方層」のように層（グループ）に分けて調べるよ！', exp: '特徴の異なるグループ（層）に分けて集計し直す手法を<strong>層別分析</strong>といいます。' },
                    { label: 'オ', title: '空欄［オ］：全体の割合を歪めていた「時間帯」のような背後の要因', opts: ['交絡因子', '量子化幅', '制御信号', '冗長符号'], ans: 0, hint: '2つの変数の関係に絡み合って見かけの傾向を狂わせる第3の要因！', exp: '店舗とリピート率の双方に影響し全体集計を歪める要因を<strong>交絡因子</strong>といいます。' },
                    { label: 'カ', title: '空欄［カ］：全体集計と層別集計で大小関係が逆転する統計現象', opts: ['シンプソン', 'チューリング', 'シャノン', 'ド・モルガン'], ans: 0, hint: 'データサイエンス・共通テストでも有名な逆転のパラドックス！', exp: '各層ではBが勝つのに全体合算ではAが勝つ現象を<strong>シンプソンのパラドックス</strong>といいます。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'clean-rp1', tab: '答案1：欠損値0埋め事件', student: '🐱 脱力バイト猫の答案',
                intro: 'テスト未受験者（欠損値）3名の扱いが大惨事だ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'アンケート・テストデータに未記入（欠損値）が3件見つかったニャ。', isWrong: false },
                    { text: '平均値を出すため、3件の空欄に機械的に「0」を入力して全員で割って報告したニャ！', isWrong: true },
                    { text: '本来は欠損の理由を確認し、除外や別途扱いなど適切な前処理方針を決めるべきだニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 欠損値0埋めの何がマズいのかビシッと指摘せよ！',
                tsukkomiOpts: [
                    '欠損値を0埋めすると平均値が不当に低下する！除外等の判断が必要！',
                    '欠損値はすべて100点で埋めると平均が綺麗になるからそちらにすべき！',
                    '欠損値はそのまま文字の「欠」を入れて足し算すれば問題ない！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'dirty_data', name: '欠損値安易0埋め症候群', tip: '未記入を0に置換すると分母だけ増え平均値が実態より低下する！' },
                exp: '欠損値を安易に0置換するのは最大のNG。除外して母数を減らすか欠損理由に応じて処理します。'
            },
            {
                id: 'clean-rp2', tab: '答案2：名義尺度の平均値', student: '🐹 洗濯見習いハムの答案',
                intro: '好きな科目（1:国語, 2:数学, 3:情報）の要約方法がヤバい！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '回答を 1:国語, 2:数学, 3:情報 のコード番号に置き換えて入力したハム。', isWrong: false },
                    { text: 'コード番号の平均値 2.1 を計算し「みんなの好みは数学寄り」と結論づけたハム！', isWrong: true },
                    { text: '本来は各科目の度数（人数）や最頻値・構成比で比較すべきだったハム。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 尺度水準のルールで論破せよ！',
                tsukkomiOpts: [
                    '科目コードは名義尺度なので平均は無意味！最頻値や度数分布で比較せよ！',
                    'コード番号は比例尺度なので「数学は国語の2倍好き」と比率計算せよ！',
                    '名義尺度は中央値と標準偏差を計算すれば正確に比較できる！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'scale_mix', name: '尺度水準・計算可否ごっちゃ病', tip: '名義尺度のコード番号に平均・大小の意味はない！' },
                exp: '名義尺度の番号は単なる分類ラベル。使えるのは<strong>最頻値</strong>と各項目の度数・構成比だけです。'
            },
            {
                id: 'clean-rp3', tab: '答案3：度数そのまま比較', student: '🐧 寝起きペンギンの答案',
                intro: '1年(200人中80人賛成)と2年(100人中60人賛成)の比較がズレてる！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '1年生は200人中80人が賛成、2年生は100人中60人が賛成だったペン。', isWrong: false },
                    { text: '人数だけ比べて「80人＞60人なので1年生の方が賛成の割合が高い」と断定したペン！', isWrong: true },
                    { text: '構成比で見ると1年生は40%、2年生は60%で2年生の方が高いペン。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ クロス集計の比較鉄則を叩き込め！',
                tsukkomiOpts: [
                    '母数が違うグループは度数ではなく割合（構成比％）で比べないと逆になる！',
                    '人数が多い方が常に正しいので割合を計算する必要はない！',
                    '1年生の母数を勝手に100人削って比較すればよい！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'cross_trap', name: '度数そのまま比較トラップ', tip: '母数（合計）が違う2群は必ず構成比（％）に直して比較！' },
                exp: 'クロス集計表で母数が異なる行・列を比べるときは、必ず<strong>構成比（％）</strong>へ変換します。'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: '前処理', text: '未記入・空欄のままになっているデータの名称は？', o: ['欠損値', '外れ値', '中央値', '最頻値'], a: 0 },
                { tag: '前処理', text: '「東京」「東京都」「トウキョウ」が混在する不備は？', o: ['表記ゆれ', '情報落ち', '桁あふれ', '丸め誤差'], a: 0 },
                { tag: '尺度', text: '郵便番号や学籍番号は何尺度に分類される？', o: ['名義尺度', '順序尺度', '間隔尺度', '比例尺度'], a: 0 },
                { tag: '尺度', text: '摂氏温度(℃)のように差は意味あるが2倍は言えない尺度は？', o: ['間隔尺度', '比例尺度', '名義尺度', '順序尺度'], a: 0 },
                { tag: '尺度', text: '身長(cm)や通学時間(分)のように絶対0がある尺度は？', o: ['比例尺度', '間隔尺度', '順序尺度', '名義尺度'], a: 0 },
                { tag: 'クロス集計', text: '母数が違う2群をクロス集計で比べるとき使うのは？', o: ['構成比(％)', '度数のみ', 'IDの合計', '文字数'], a: 0 },
                { tag: '罠', text: '欠損値を0埋めして平均を求めると平均値はどう歪む？', o: ['低く歪む', '高く歪む', '変化しない', '2倍になる'], a: 0 },
                { tag: '交絡', text: '全体集計と層別集計で傾向が逆転する現象は？', o: ['シンプソンのパラドックス', '大数の法則', 'ド・モルガンの法則', 'シャノンの定理'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // 表記ゆれ', q: '「自転車」「チャリ」「じてんしゃ」が混在するデータ不備を何という？', choices: ['① 欠損値', '② 表記ゆれ', '③ 外れ値', '④ 情報落ち'], ans: 1, exp: '同じ意味の語が異なる表記で混在する「表記ゆれ」！集計前に正規化（統一）が必要！' },
            { badge: 'LIVE Q2 // 欠損値の罠', q: '未回答（欠損値）を機械的に「0」で埋めて平均をとるとどうなる？', choices: ['① 実態より高く歪む', '② 実態より低く歪む', '③ 全く変わらない', '④ 必ず中央値と一致'], ans: 1, exp: '分母（件数）だけ増えて分子が増えないため、平均値が実態より低く歪む！' },
            { badge: 'LIVE Q3 // 4尺度水準', q: '「郵便番号」「性別コード(1:男,2:女)」の尺度水準はどれ？', choices: ['① 名義尺度', '② 順序尺度', '③ 間隔尺度', '④ 比例尺度'], ans: 0, exp: '単なる分類番号は「名義尺度」！平均値を計算してはいけない！' },
            { badge: 'LIVE Q4 // 間隔vs比例', q: '摂氏温度(℃)は「間隔尺度」「比例尺度」のどちら？', choices: ['① 間隔尺度（差はOK・比はNG）', '② 比例尺度（20℃は10℃の2倍）', '③ 名義尺度', '④ 順序尺度'], ans: 0, exp: '0℃は無ではないので間隔尺度！「10℃高い」はOKだが「2倍暑い」はNG！' },
            { badge: 'LIVE Q5 // 層別逆転', q: '全体集計と層別集計で勝敗が逆転する統計現象を何という？', choices: ['① 大数の法則', '② 最小二乗法', '③ シンプソンのパラドックス', '④ モンテカルロ法'], ans: 2, exp: '背後の交絡因子の偏りによる逆転＝シンプソンのパラドックス！' }
        ]
    });

    window.appExamSuite = suite;
    const bindBtns = () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bindBtns);
    else bindBtns();
})();
