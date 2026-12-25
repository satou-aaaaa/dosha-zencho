// 土砂の前ぶれの問題を作る（ブラウザと node の両方で使う）。
// 中身は、国土交通省・気象庁（福岡管区気象台）・内閣府の土砂災害のページに書いてあることだけ（2026-12-25 に読んだ。要点は共有フォルダ games/dosha-research.md）。
// 前ぶれは、土石流・がけ崩れ・地すべりのどれの前ぶれと書かれているかが、2つ以上の資料でそろったものだけを使う。どの現象にも書かれている前ぶれ（山鳴りなど）は使わない。
// 実際の避難の判断には使わず、市町村の避難情報や気象庁などの最新の情報を見る練習のゲーム。避難の基準の数字は出さない。
// 1問は、前ぶれ（水・音やにおい・割れ目）から土砂災害（3）を選ぶか、行動の決まりの問いに答える。ふつうの用語の問題は、正解したら2段目「きっかけは？」（3つ）も選ぶ。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    mlit: ["国土交通省「土砂災害と前兆現象の種類」（土砂災害警戒避難に関わる前兆現象情報検討会 資料）", "https://www.mlit.go.jp/common/001021009.pdf"],
    jma: ["福岡管区気象台「土砂災害の前兆現象」（気象庁）", "https://www.data.jma.go.jp/fukuoka/yoho/kisyousaigai_sonae_zentyou.html"],
    cao: ["内閣府「広報ぼうさい」特集 土砂災害に備える", "https://www.bousai.go.jp/kohou/kouhoubousai/h27/79/special_02.html"],
  };

  // 1段目の答えになる土砂災害（番号で持つ）
  const TERMS = ["土石流", "がけ崩れ", "地すべり"];

  // 2段目「きっかけは？」の3つ。名前と sub に1段目の答えの言葉を書かない。土砂災害ごとに1つ
  const GROUPS = {
    g0: { name: "長雨や集中豪雨", sub: "例：川底の石・山腹の土砂が動く" },
    g1: { name: "雨水のしみこみや地震", sub: "例：斜面の地表に近い所がゆるむ" },
    g2: { name: "地下水と重力", sub: "例：斜面の一部が下へ動く" },
  };
  const GK = Object.keys(GROUPS);
  const GOF = [0, 1, 2]; // 土砂災害の番号 → きっかけの番号
  const GWHY = [
    "長雨や集中豪雨で、山腹や川底の石や土砂が動きはじめます。",
    "雨水がしみこんだり地震があったりして、斜面の地表に近い所がゆるみます。",
    "地下水のはたらきと重力で、斜面の一部や全部が動きます。",
  ];
  const GSRC = Object.fromEntries(GK.map((g) => [g, ["cao"]]));

  // 前ぶれ（資料に、その災害の前ぶれと書いてあるもの）。a：災害の番号, t：前ぶれの言い方（資料のまま）, s：どの資料にあるか
  const SIGNS = {
    // 土石流（0）
    oto: { a: 0, t: "石のぶつかり合う音が聞こえる", s: ["mlit"], c: "mono" },
    ika: { a: 0, t: "雨が続くのに川の水位が下がる", s: ["mlit", "jma"], c: "mizu" },
    nigo: { a: 0, t: "川の水が濁り、流木が流れる", s: ["mlit", "jma"], c: "mizu" },
    doro: { a: 0, t: "土臭いにおいがする", s: ["mlit"], c: "mono" },
    // がけ崩れ（1）
    kois: { a: 1, t: "がけから小石がパラパラと落ちてくる", s: ["mlit", "jma"], c: "mono" },
    waki: { a: 1, t: "がけから水がわき出てくる", s: ["mlit", "jma"], c: "mizu" },
    ware: { a: 1, t: "がけに割れ目ができる", s: ["mlit", "jma"], c: "katachi" },
    gnig: { a: 1, t: "がけからの水が濁る", s: ["mlit"], c: "mizu" },
    // 地すべり（2）
    ido: { a: 2, t: "井戸の水が濁る", s: ["mlit", "jma"], c: "mizu" },
    hibi: { a: 2, t: "地面がひび割れたり、陥没したりする", s: ["mlit", "jma"], c: "katachi" },
    ike: { a: 2, t: "池や沼の水が急に変わる", s: ["mlit", "jma"], c: "mizu" },
    dan: { a: 2, t: "山腹や地面に段差ができる", s: ["mlit"], c: "katachi" },
  };
  const SK = Object.keys(SIGNS);
  const signsOf = (c) => SK.filter((k) => SIGNS[k].c === c);
  const signsOfA = (a) => SK.filter((k) => SIGNS[k].a === a);

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  const MEDIA = { mizu: "水のようす", mono: "音・におい・落ちるもの", katachi: "割れ目・ひび・段差", ugoki: "動き方", futatsu: "ふたつの前ぶれ", mikake: "前ぶれ", sagasu: "前ぶれさがし", chigau: "ちがう前ぶれ", fact: "身を守るきまり" };

  // 前ぶれから土砂災害を選ぶ問題。選び肢は3つの土砂災害のぜんぶ（まぎらわしい相手はどれも入る）
  const OPTS = (R) => shuffle(R, TERMS.slice());
  const CTX = ["", "雨が降り続くなか、", "大雨のあと、", "朝、", "散歩の途中で、"];
  const ASK = ["どの土砂災害の前ぶれ？", "どの土砂災害が起きるかも？", "どの土砂災害に気をつける？"];
  function signQ(col, pool, ctxOn) {
    return (R) => {
      const id = pool[ri(R, 0, pool.length - 1)], x = SIGNS[id], c = ctxOn ? ri(R, 0, CTX.length - 1) : 0, s = ri(R, 0, ASK.length - 1);
      return { type: "act", media: MEDIA[col], q: `${CTX[c]}${x.t}。${ASK[s]}`, opts: OPTS(R), ans: TERMS[x.a], rev: false, why: `「${x.t}」は、${TERMS[x.a]}の前ぶれです。`, srcs: x.s, v: `${id}.${c}.${s}` };
    };
  }
  // ふたつの前ぶれ：同じ土砂災害の前ぶれ2つ
  function pairQ(R) {
    const a = ri(R, 0, 2), p = signsOfA(a), i = ri(R, 0, p.length - 1), j = (i + ri(R, 1, p.length - 1)) % p.length, s = ri(R, 0, ASK.length - 1);
    return { type: "act", media: MEDIA.futatsu, q: `${SIGNS[p[i]].t}。さらに、${SIGNS[p[j]].t}。${ASK[s]}`, opts: OPTS(R), ans: TERMS[a], rev: false, why: `どちらも、${TERMS[a]}の前ぶれです。`, srcs: [...new Set([...SIGNS[p[i]].s, ...SIGNS[p[j]].s])], v: `${p[i]}.${p[j]}.${s}` };
  }
  // 動き方（内閣府の説明）。言い方を3つずつ
  const MOVE = [
    ["石や土砂が、一気に下流へ押し流される", "山腹や川底の石や土砂が、一気に下流へ流される", "石や土砂が、勢いよくまとまって流れ下る"],
    ["斜面の地表に近い所が、突然崩れ落ちる", "斜面の表面がゆるんで、突然崩れ落ちる", "斜面の地表に近い部分が、とつぜん崩れ落ちる"],
    ["斜面の一部または全部が、ゆっくり下へ移動する", "斜面が、ゆっくり斜面の下の方へ動く", "斜面の一部または全部が、ゆっくり斜面下方へ移る"],
  ];
  const MOVEQ = ["{d}。この土砂災害は？", "{d}。どの土砂災害のこと？", "次のようすの土砂災害は？「{d}」"];
  function moveQ(R) {
    const a = ri(R, 0, 2), m = ri(R, 0, 2), s = ri(R, 0, 2);
    return { type: "act", media: MEDIA.ugoki, q: MOVEQ[s].replace("{d}", MOVE[a][m]), opts: OPTS(R), ans: TERMS[a], rev: false, why: `${TERMS[a]}は、${["山腹や川底の石や土砂が、一気に下流へ押し流されるもの", "斜面の地表に近い部分が、突然崩れ落ちるもの", "斜面の一部または全部が、ゆっくり斜面下方へ移動するもの"][a]}です。`, srcs: ["cao"], v: `${a}.${m}.${s}` };
  }
  // 前ぶれさがし：その土砂災害の前ぶれを選ぶ（答えは前ぶれの言葉。選び肢はほかの2つの災害の前ぶれ3つ）
  function sagasuQ(R) {
    const a = ri(R, 0, 2), mine = signsOfA(a), other = SK.filter((k) => SIGNS[k].a !== a), id = mine[ri(R, 0, mine.length - 1)], s = ri(R, 0, 2), ds = pickN(R, other, 3);
    const q = [`${TERMS[a]}の前ぶれは、どれ？`, `次のうち、${TERMS[a]}の前ぶれはどれ？`, `${TERMS[a]}が起きるかもしれないしるしは？`][s];
    return { type: "fact", media: MEDIA.sagasu, q, opts: shuffle(R, [SIGNS[id].t, ...ds.map((k) => SIGNS[k].t)]), ans: SIGNS[id].t, rev: false, why: `「${SIGNS[id].t}」は、${TERMS[a]}の前ぶれです。`, srcs: SIGNS[id].s, v: `${a}.${id}.${s}.${ds.join(".")}` };
  }
  // ちがう前ぶれ：その土砂災害の前ぶれでないものを選ぶ
  function chigauQ(R) {
    const a = ri(R, 0, 2), mine = signsOfA(a), other = SK.filter((k) => SIGNS[k].a !== a), id = other[ri(R, 0, other.length - 1)], s = ri(R, 0, 2), ds = pickN(R, mine, 3);
    const q = [`次のうち、${TERMS[a]}の前ぶれでないものは？`, `${TERMS[a]}の前ぶれではないのは、どれ？`, `${TERMS[a]}の前ぶれに入らないのは？`][s];
    return { type: "fact", media: MEDIA.chigau, q, opts: shuffle(R, [SIGNS[id].t, ...ds.map((k) => SIGNS[k].t)]), ans: SIGNS[id].t, rev: false, why: `「${SIGNS[id].t}」は、${TERMS[SIGNS[id].a]}の前ぶれです。${TERMS[a]}の前ぶれではありません。`, srcs: SIGNS[id].s, v: `${a}.${id}.${s}.${ds.join(".")}` };
  }
  // 行動の決まり。sit：問いの言い方、ans：答え、ws：まちがいの選び肢の候補（3つ使う）
  function fact(sit, ans, ws, why, srcs) {
    return (R) => {
      const si = ri(R, 0, sit.length - 1), ds = pickN(R, ws, 3);
      return { type: "fact", media: MEDIA.fact, q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, why, srcs, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  // A：土砂災害を答える問題（ふつうは正解したあと2段目あり。grp は make で付く）。F：決まりの問題
  const A = (id, lv, col, name, look, key, make) => ({ id, lv, a: 0, ans: null, grp: lv === 1, col, name, look, key, why: "", src: ["mlit"], make });
  const F = (id, lv, name, look, key, make) => ({ id, lv, a: -1, ans: null, grp: false, col: "fact", name, look, key, why: "", src: ["mlit"], make });

  const KINDS = [
    // ---- やさしい ----
    A("mizu", 0, "mizu", "水のようす", "川・がけ・井戸・池の水のようすを見ます。", "川は土石流、がけは がけ崩れ、井戸や池は地すべり。", signQ("mizu", signsOf("mizu"), true)),
    A("mono", 0, "mono", "音・におい・落ちるもの", "音やにおい、落ちてくる小石に気づきます。", "石の音とにおいは土石流、小石はがけ崩れです。", signQ("mono", signsOf("mono"), true)),
    A("katachi", 0, "katachi", "割れ目・ひび・段差", "どこに割れ目や段差ができたかを見ます。", "がけの割れ目は がけ崩れ、地面は地すべりです。", signQ("katachi", signsOf("katachi"), true)),
    // ---- ふつう ----
    A("mikake", 1, "mikake", "前ぶれ（ぜんぶ）", "前ぶれの言葉の、場所（川・がけ・地面）を見ます。", "川は土石流、がけは がけ崩れ、地面や井戸は地すべり。", signQ("mikake", SK, false)),
    A("futatsu", 1, "futatsu", "ふたつの前ぶれ", "2つの前ぶれに、同じ場所の言葉があるかを見ます。", "同じ災害の前ぶれを2つ聞いて、災害を選びます。", pairQ),
    A("ugoki", 1, "ugoki", "動き方", "一気に・突然・ゆっくり、の言葉を見ます。", "一気は土石流、突然は がけ崩れ、ゆっくりは地すべり。", moveQ),
    F("sagasu", 1, "前ぶれさがし", "その災害の前ぶれを、ならんだ中から見つけます。", "場所の言葉（川・がけ・地面）が手がかりです。", sagasuQ),
    // ---- むずかしい ----
    F("chigau", 2, "ちがう前ぶれ", "3つはその災害の前ぶれ。1つだけちがいます。", "場所の言葉がちがうものを選びます。", chigauQ),
    F("kodo", 2, "気づいたとき", "前ぶれに気づいたときの行動です。", "まわりの人にも伝え、すぐ避難します。",
      fact(["前ぶれに気づいたら、まず何をする？", "前ぶれを見つけた。このあと、どうする？", "土砂災害の前ぶれに気づいたとき、大切なのは？"], "まわりの人にも伝え、すぐ避難する", ["しばらく様子を見る", "雨がやむまで家で待つ", "まわりには知らせず、ひとりで確かめに行く", "斜面のそばまで近づいて、くわしく調べる", "夜が明けるまで待つ", "写真をとって、あとで考える"], "前ぶれに気づいたら、周囲の人にも伝え、すぐに避難することが大切です。", ["cao"])),
    F("joho", 2, "土砂災害警戒情報", "情報が出たときの動き方です。", "出たら、早めの避難を考えます。",
      fact(["「土砂災害警戒情報」が発表されたら？", "土砂災害警戒情報が出た。どうする？", "土砂災害警戒情報が発表されたとき、考えることは？"], "早めの避難を考える", ["雨がやむまで外で待つ", "斜面のようすを見に行く", "避難はしなくてよい", "川の水のようすを見守る", "まだ早いと考える"], "「土砂災害警戒情報」が発表されたら、早めの避難を検討します。", ["cao"])),
    F("kijun", 2, "基準に達したとき", "危険度分布の濃い紫色のメッシュのときです。", "土砂災害警戒区域などの人は、避難を終えておきます。",
      fact(["実況で土砂災害警戒情報の基準に達した（濃い紫色のメッシュ）。警戒区域などにいる人は？", "危険度分布で、基準に達した濃い紫色のメッシュが出た。警戒区域などにいる人は？", "濃い紫色のメッシュが出たとき、土砂災害警戒区域などにいる人は？"], "もう避難を終えておく", ["これから避難を考える", "しばらく様子を見る", "斜面のそばで見張りをする", "もう避難はしなくてよい", "雨がやんでから動きだす"], "実況で土砂災害警戒情報の基準に達した（濃い紫色のメッシュ）ら、土砂災害警戒区域などにいる人は、避難を終えておくよう求められています。", ["cao"])),
    F("nige", 2, "避難がむずかしいとき（1）", "避難場所へ行くのがむずかしいときです。", "近くの頑丈な建物の2階以上へ避難します。",
      fact(["避難場所へ行くのがむずかしいとき、まず向かうのは？", "避難場所まで行けないとき、近くで向かうのは？", "避難場所への避難がむずかしいとき、次に選ぶのは？"], "近くの頑丈な建物の2階以上", ["がけのすぐ下にある建物の1階", "沢のそばに立っている木の下", "川ぞいの低い場所にある道", "山の斜面の上の方にある小屋", "川にかかる橋の上で待つ"], "避難場所への避難がむずかしいときは、近くの頑丈な建物の2階以上に避難します。", ["cao"])),
    F("nige2", 2, "避難がむずかしいとき（2）", "頑丈な建物にも行けないときの、家の中です。", "がけや沢筋から離れた部屋・2階へ退避します。",
      fact(["近くの頑丈な建物にも行けないとき、家の中ではどこへ？", "頑丈な建物にも避難できないとき、家の中で動くのは？", "家の中に退避するとき、選ぶのは？"], "がけや沢筋から離れた部屋・2階", ["がけ側の1階にある窓ぎわの部屋", "沢に面した大きな窓がある部屋", "がけに面した玄関のすぐそばのあたり", "斜面に面した縁側のすぐ近く", "川の方を向いた1階の長い廊下"], "避難がむずかしいときは、家の中で、がけや沢筋から離れた部屋や2階などへ退避します。", ["cao"])),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "ji|2026-12-25:d0"）。同じ tag なら、いつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag))), srcs = p.srcs; delete p.srcs;
    const grp = k.grp ? GK[GOF[TERMS.indexOf(p.ans)]] : null;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, ...p, grp, gwhy: grp ? GWHY[GK.indexOf(grp)] : "", src: [...new Set([...srcs, ...(grp ? GSRC[grp] : [])])].map((s) => SRC[s]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 上級の種類は前の日と重ならないよう回して選ぶ（公開の日から。むずかしい6種類から3つ）。今日のむずかしい1問は上級の3種類のほかから選ぶ
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2).filter((x) => !hardWin(date).includes(x)), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) { return hardWin(date).map((id, i) => `${id}|${date}:h${i}`); }

  const DSZ = { KINDS, BY, GROUPS, GOF, GWHY, GSRC, LV, SRC, TERMS, ORGS: TERMS, MEDIA, SIGNS, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = DSZ; else root.DSZ = DSZ;
})(typeof self !== "undefined" ? self : this);
