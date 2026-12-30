// ==UserScript==
// @name         YTM IZU - year lookup (helper)
// @namespace    izu
// @version      4.43
// @updateURL    https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-lookup.user.js
// @downloadURL  https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-lookup.user.js
// @description  Release year + AI / human badge. Uses YouTube's AI label, a community list of AI channels, AI wording in many languages, release/upload dates, Wikipedia + Wikidata (many languages), MusicBrainz, Apple Music and Deezer history, and your own marks (click the badge). Install it NEXT TO "YTM IZU - all in one".
// @match        https://music.youtube.com/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM_info
// @grant        unsafeWindow
// @connect      itunes.apple.com
// @connect      music.163.com
// @connect      html.duckduckgo.com
// @connect      c.y.qq.com
// @connect      mobilecdn.kugou.com
// @connect      www.last.fm
// @connect      bandcamp.com
// @connect      genius.com
// @connect      vocadb.net
// @connect      zh.moegirl.org.cn
// @connect      api.bilibili.com
// @connect      www.discogs.com
// @connect      www.jiosaavn.com
// @connect      lrclib.net
// @connect      www.bing.com
// @connect      cn.bing.com
// @connect      baike.baidu.com
// @connect      musicbrainz.org
// @connect      en.wikipedia.org
// @connect      zh.wikipedia.org
// @connect      ja.wikipedia.org
// @connect      ko.wikipedia.org
// @connect      th.wikipedia.org
// @connect      wikipedia.org
// @connect      es.wikipedia.org
// @connect      fr.wikipedia.org
// @connect      ru.wikipedia.org
// @connect      de.wikipedia.org
// @connect      pt.wikipedia.org
// @connect      it.wikipedia.org
// @connect      ms.wikipedia.org
// @connect      id.wikipedia.org
// @connect      ta.wikipedia.org
// @connect      hi.wikipedia.org
// @connect      si.wikipedia.org
// @connect      bo.wikipedia.org
// @connect      ur.wikipedia.org
// @connect      bn.wikipedia.org
// @connect      te.wikipedia.org
// @connect      ml.wikipedia.org
// @connect      kn.wikipedia.org
// @connect      mr.wikipedia.org
// @connect      gu.wikipedia.org
// @connect      pa.wikipedia.org
// @connect      ne.wikipedia.org
// @connect      ar.wikipedia.org
// @connect      fa.wikipedia.org
// @connect      tr.wikipedia.org
// @connect      vi.wikipedia.org
// @connect      tl.wikipedia.org
// @connect      my.wikipedia.org
// @connect      km.wikipedia.org
// @connect      lo.wikipedia.org
// @connect      uk.wikipedia.org
// @connect      pl.wikipedia.org
// @connect      nl.wikipedia.org
// @connect      he.wikipedia.org
// @connect      el.wikipedia.org
// @connect      ka.wikipedia.org
// @connect      hy.wikipedia.org
// @connect      bg.wikipedia.org
// @connect      sr.wikipedia.org
// @connect      kk.wikipedia.org
// @connect      sv.wikipedia.org
// @connect      cs.wikipedia.org
// @connect      ro.wikipedia.org
// @connect      hu.wikipedia.org
// @connect      fi.wikipedia.org
// @connect      da.wikipedia.org
// @connect      no.wikipedia.org
// @connect      www.youtube.com
// @connect      youtube.com
// @connect      raw.githubusercontent.com
// @connect      izu-community.workers.dev
// @connect      workers.dev
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @connect      www.wikidata.org
// @connect      query.wikidata.org
// @connect      api.deezer.com
// @connect      api.audius.co
// @connect      api.mixcloud.com
// @connect      api.lyrics.ovh
// @connect      api.jamendo.com
// @connect      api.secondhandsongs.com
// @connect      search.kuwo.cn
// @connect      www.melon.com
// @connect      apis.naver.com
// ==/UserScript==

// Registered first (this script starts before the page does), so that when one of our scripts reloads the page on purpose
// (switching to or from the "Original look") YouTube's own "Leave site?" question can be stopped.
try { window.addEventListener("beforeunload", (e) => { if (document.documentElement.hasAttribute("data-izu-reload")) { try { e.stopImmediatePropagation(); } catch (x) {} } }, true); } catch (e) {}
const __izuStart = function () {
  "use strict";

  const ATTR = "data-izu-year";
  const CACHE_KEY = "izuLookupYear_v2";
  const AI_CACHE_KEY = "izuLookupAi_v39";
  const HUMAN_BEFORE = 2023;                 // released/uploaded before this (2022 or earlier) = before AI songs were common
  const AI_CACHE_MS = 7 * 24 * 3600 * 1000;  // re-check after a week (labels can be added later)
  // Everything is saved in the userscript manager's own storage, NOT the page's localStorage
  // (YouTube Music shares that one, it is small, and the browser can wipe it when it is full).
  const load = (key) => {
    let o = null;
    try { const v = GM_getValue(key, ""); if (v) o = JSON.parse(v); } catch (e) {}
    try { const old = localStorage.getItem(key); if (old) { if (!o) o = JSON.parse(old); localStorage.removeItem(key); } } catch (e) {}   // one-time move out of localStorage
    return o || {};
  };
  const save = (key, o) => { try { GM_setValue(key, JSON.stringify(o)); } catch (e) {} };
  try { localStorage.removeItem("izuLookupAi_v6"); GM_deleteValue("izuAiList_v2"); GM_deleteValue("izuAiListAt_v2"); } catch (e) {}   // clean up older versions
  let cache = load(CACHE_KEY), aiCache = load(AI_CACHE_KEY);
  const trim = (o, max) => { const k = Object.keys(o); if (k.length > max) for (const x of k.slice(0, Math.ceil(max / 4))) delete o[x]; };
  const store = (key, o) => { trim(o, key === AI_CACHE_KEY ? 400 : 300); save(key, o); };

  // ---------- matching ----------
  // YouTube titles often use traditional characters (張妙格) while music databases use simplified (张妙格).
  const T2S = (() => { const m = {}; for (const p of "愛爱 罷罢 備备 筆笔 邊边 變变 賓宾 別别 並并 補补 參参 蒼苍 倉仓 層层 產产 長长 場场 嘗尝 車车 陳陈 稱称 誠诚 遲迟 齒齿 衝冲 蟲虫 處处 傳传 創创 詞词 從从 達达 帶带 單单 當当 黨党 導导 燈灯 鄧邓 敵敌 遞递 點点 電电 東东 動动 鬥斗 獨独 讀读 對对 隊队 噸吨 奪夺 兒儿 爾尔 發发 閥阀 範范 飛飞 風风 豐丰 馮冯 婦妇 復复 負负 該该 蓋盖 幹干 趕赶 剛刚 鋼钢 個个 給给 貢贡 溝沟 構构 購购 夠够 顧顾 觀观 關关 館馆 貫贯 廣广 歸归 規规 貴贵 國国 過过 漢汉 號号 華华 畫画 話话 懷怀 壞坏 歡欢 環环 還还 換换 黃黄 會会 機机 積积 極极 級级 計计 記记 際际 濟济 繼继 價价 間间 檢检 見见 薦荐 劍剑 將将 講讲 醬酱 腳脚 較较 節节 傑杰 結结 屆届 緊紧 進进 盡尽 勁劲 經经 驚惊 競竞 舊旧 舉举 據据 劇剧 開开 凱凯 殼壳 課课 誇夸 寬宽 禮礼 麗丽 歷历 隸隶 連连 練练 戀恋 臉脸 兩两 輛辆 臨临 靈灵 嶺岭 領领 劉刘 龍龙 樓楼 盧卢 魯鲁 陸陆 錄录 論论 羅罗 買买 麥麦 賣卖 滿满 貓猫 髮发 門门 夢梦 彌弥 麵面 滅灭 鳴鸣 銘铭 謀谋 內内 難难 腦脑 鬧闹 擬拟 釀酿 鳥鸟 寧宁 農农 歐欧 盤盘 蘋苹 憑凭 氣气 棄弃 錢钱 淺浅 親亲 輕轻 慶庆 窮穷 區区 啟启 確确 讓让 熱热 認认 榮荣 傘伞 殺杀 紗纱 傷伤 賞赏 燒烧 設设 紹绍 聲声 勝胜 師师 時时 識识 實实 蝕蚀 壽寿 獸兽 書书 樹树 雙双 誰谁 說说 絲丝 蘇苏 雖虽 隨随 歲岁 孫孙 態态 臺台 壇坛 彈弹 嘆叹 湯汤 騰腾 體体 條条 鐵铁 聽听 頭头 圖图 團团 為为 衛卫 圍围 偉伟 緯纬 溫温 聞闻 問问 無无 務务 習习 係系 戲戏 細细 現现 線线 鄉乡 響响 項项 協协 懸悬 學学 尋寻 訊讯 壓压 煙烟 嚴严 顏颜 陽阳 養养 樣样 藥药 業业 葉叶 億亿 義义 藝艺 憶忆 陰阴 銀银 隱隐 應应 營营 擁拥 優优 郵邮 憂忧 遊游 與与 語语 預预 願愿 園园 員员 圓圆 遠远 約约 躍跃 雲云 運运 韻韵 雜杂 災灾 載载 贊赞 臟脏 責责 則则 贈赠 張张 帳帐 這这 陣阵 鎮镇 爭争 徵征 證证 質质 鍾钟 鐘钟 種种 眾众 週周 豬猪 莊庄 裝装 狀状 準准 資资 總总 組组 醜丑 蟬蝉 鴻鸿 鳳凤 隻只 帥帅 靜静 淚泪 淒凄 瀟潇 瑩莹 鑰钥 舖铺 墳坟 悅悦 閱阅 戰战 腸肠 償偿 澤泽 擇择 蘭兰 爛烂 藍蓝 襲袭 寫写 謝谢 緣缘 絕绝 覺觉 決决 魚鱼 鱗鳞 鷗鸥 鯨鲸 鯊鲨 鵝鹅 鴨鸭 鷹鹰 鶴鹤 馬马 驗验 騎骑 驅驱 驢驴 麼么 齊齐 龜龟 戶户 護护 誤误 誼谊 詩诗 試试 詳详 誘诱 請请 諾诺 謎谜 謊谎 謠谣 諒谅 謂谓 譜谱 譯译 議议 讚赞 豈岂 貝贝 財财 貨货 販贩 貧贫 費费 賀贺 賜赐 賢贤 賤贱 賭赌 賴赖 贏赢 贖赎 趨趋 跡迹 蹤踪 軀躯 軌轨 軍军 軟软 轉转 轟轰 辦办 辭辞 辯辩 遙遥 遜逊 遺遗 邁迈 邏逻 鄰邻 醫医 釋释 鈴铃 鉛铅 銅铜 銳锐 鋪铺 錯错 鍵键 鎖锁 鏡镜 閃闪 閉闭 閒闲 闊阔 闖闯 險险 雞鸡 離离 靚靓 韓韩 頁页 頂顶 順顺 須须 頑顽 頓顿 頗颇 頻频 題题 額额 顆颗 顯显 颱台 飄飘 飲饮 飯饭 飽饱 餓饿 饒饶 駐驻 駕驾 騙骗 騷骚 驕骄 髒脏 鬆松 鬱郁 鮮鲜 鯉鲤 鵲鹊 鷺鹭 殘残 殤殇 憐怜 擔担 擊击 擾扰 擠挤 擺摆 攜携 敘叙 斬斩 於于 晝昼 曉晓 暫暂 曆历 朧胧 楓枫 樂乐 檔档 櫃柜 櫻樱 欄栏 沒没 況况 洶汹 淨净 淪沦 滄沧 滯滞 漲涨 潔洁 潛潜 潤润 澀涩 澗涧 濃浓 濕湿 濤涛 濫滥 瀉泻 瀏浏 灣湾 灘滩 灑洒 烏乌 煉炼 煩烦 熾炽 燦灿 燭烛 爲为 牆墙 犧牺 狹狭 猶犹 獄狱 獎奖 獲获 獵猎 獻献 瓊琼 瑪玛 瑤瑶 璽玺 畢毕 異异 疊叠 瘋疯 矚瞩 礦矿 礙碍 禍祸 禪禅 稅税 穩稳 竅窍 簡简 簫箫 籠笼 籤签 粵粤 糧粮 糾纠 紅红 紀纪 紙纸 紛纷 紡纺 終终 絡络 絨绒 統统 綁绑 綠绿 維维 綱纲 網网 綿绵 緒绪 締缔 編编 緩缓 縷缕 縫缝 縱纵 績绩 織织 繞绕 繡绣 繪绘 纏缠 纖纤 續续 罰罚 罵骂 羈羁 翹翘 聖圣 聯联 聰聪 職职 聶聂 肅肃 脅胁 脈脉 膽胆 臘腊 艦舰 艱艰 莖茎 菸烟 萬万 蓮莲 薑姜 薔蔷 薩萨 蘆芦 蘊蕴 蠟蜡 蠻蛮 裏里 裡里 製制 複复 襪袜 視视 覽览 觸触 訂订 託托 訪访 許许 訴诉 註注 評评 詐诈 詠咏 詢询 誌志 誡诫 誣诬 調调 談谈 諸诸 諷讽 諺谚 謹谨 譁哗 譽誉 豔艳 貳贰 貿贸 賬账 賺赚 賽赛 踐践 軒轩 轄辖 輔辅 輝辉 輩辈 輪轮 輸输 轎轿 迴回 遷迁 選选 遼辽 鄭郑 針针 釘钉 鈍钝 鈔钞 鈕钮 鉤钩 銜衔 銷销 鋒锋 錶表 鍊炼 鎊镑 鏈链 鑑鉴 鑽钻 閣阁 闡阐 階阶 隣邻 雛雏 霧雾 頸颈 頰颊 顛颠 類类 顫颤 餘余 饑饥 駁驳 驛驿 鬪斗 鮑鲍 鯽鲫 鳩鸠 鴿鸽 鵑鹃 鶯莺 黴霉 龐庞 龔龚 楊杨 趙赵 蕭萧 蔣蒋 賈贾 鄒邹 譚谭 閻阎 呂吕 邱丘 鄔邬 嬋婵 嫻娴 嬌娇 嶽岳 崑昆 檸柠 玨珏 瑋玮 鈺钰 錦锦 灝灏 煒炜 碩硕 禎祯 穎颖 紓纾 絢绚 綺绮 緋绯 縈萦 繽缤 謙谦 鈞钧 鎧铠 韜韬 頤颐 頴颖 驊骅 驍骁".split(" ")) m[p[0]] = p[1]; return m; })();
  const toSimp = (s) => String(s).replace(/[\u3400-\u9fff]/g, (c) => T2S[c] || c);
  const norm0 = (s) => String(s || "").normalize("NFKC").toLowerCase()
    .replace(/[\(\[\{【][^\)\]\}】]*[\)\]\}】]/g, " ")
    .replace(/\b(feat|ft|featuring|official|video|music|audio|lyrics?|lyric video|mv|hd|4k)\b\.?/g, " ")
    .replace(new RegExp("[^\\p{L}\\p{M}\\p{N}]+", "gu"), " ").trim();
  const norm = (s) => toSimp(norm0(s));
  const CJK = /[぀-ヿ㐀-鿿가-힯]/;
  const longEnough = (s) => s.length >= (CJK.test(s) ? 2 : 4);
  const overlap = (a, b) => {
    a = norm(a); b = norm(b);
    if (!a || !b) return false;
    return a === b || (longEnough(b) && a.includes(b)) || (longEnough(a) && b.includes(a));
  };
  // "まふまふちゃんねる" -> "まふまふ", "程今 - Topic" -> "程今"
  const cleanArtist = (s) => String(s || "").normalize("NFKC")
    .replace(/\s*-\s*topic$/i, "")
    .replace(/(ちゃんねる|チャンネル|公式|官方(频道|頻道)?|공식|\s*official(\s+(channel|music))?|\s*vevo|\s+channel)\s*$/i, "")
    .replace(/\s+/g, " ").trim();
  const stripArtist = (title, artist) => { const t = norm(title), a = norm(artist); return a && t.startsWith(a + " ") ? t.slice(a.length + 1) : t; };
  // "Uratanuki and Mafumafu" -> ["Uratanuki", "Mafumafu"]
  const splitArtists = (s) => cleanArtist(s)
    .split(/\s*(?:,|、|&|＆|\bw\/|\/|×|\bx\b|\band\b|\bfeat\.?|\bft\.?|\bwith\b|\bvs\.?)\s*/i)
    .map(cleanArtist).filter((p) => norm(p).length >= 2);
  const yearOf = (d) => { const m = String(d || "").match(/^(\d{4})/); return m ? +m[1] : 0; };

  function pickItunes(json, title, artist) {
    const want = stripArtist(title, artist);
    let best = 0, aid = 0;
    for (const r of (json && json.results) || []) {
      if (r.kind && r.kind !== "song") continue;
      const okTitle = overlap(r.trackName, want) || overlap(r.trackName, title);
      const okArtist = overlap(r.artistName, artist) || overlap(title, r.artistName);
      const y = yearOf(r.releaseDate);
      if (okTitle && okArtist && y && (!best || y < best)) { best = y; aid = r.artistId || aid; }
    }
    return { year: best, aid };
  }
  function pickMusicBrainz(json, title, artist) {
    const want = stripArtist(title, artist);
    let best = 0;
    for (const r of (json && json.recordings) || []) {
      if ((r.score || 0) < 85) continue;
      const okTitle = overlap(r.title, want) || overlap(r.title, title);
      const names = (r["artist-credit"] || []).map((c) => (c.name || (c.artist && c.artist.name) || ""));
      const okArtist = names.some((n) => overlap(n, artist) || overlap(title, n));
      const y = yearOf(r["first-release-date"]);
      if (okTitle && okArtist && y && (!best || y < best)) best = y;
    }
    return best;
  }

  // ---------- requests ----------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // At most 6 requests at once (a burst of 30+ makes servers and the userscript manager refuse some of them: "no answer").
  // Why a request failed is kept per site, so the panel can show it.
  const fails = {};
  let inflight = 0, mbNext = 0; const waitQ = [];
  const hostName = (u) => { try { return new URL(u).hostname; } catch (e) { return String(u).slice(0, 30); } };
  const request = (url, accept, timeout) => new Promise((resolve0) => {
    let finished = false;
    const resolve = (v, why) => {
      if (finished) return; finished = true;
      if (v == null && why) { fails[hostName(url)] = { why, at: Date.now() }; console.log("[IZU] no answer from " + hostName(url) + ": " + why); }
      inflight--; const nx = waitQ.shift(); if (nx) nx();
      resolve0(v);
    };
    const go = () => { inflight++; setTimeout(() => resolve(null, "no response at all (gave up)"), (timeout || 12000) + 6000); send(resolve); };   // a request that never reports back must not hold one of the 6 slots forever
    const start = () => { if (inflight < 6) go(); else waitQ.push(go); };
    if (/musicbrainz\.org/.test(url)) { mbNext = Math.max(Date.now(), mbNext) + 1100; setTimeout(start, mbNext - 1100 - Date.now()); }   // MusicBrainz allows about 1 request per second: more and it stops answering
    else start();
    function send(resolve) { try {
    GM_xmlhttpRequest({
      method: "GET", url, timeout: timeout || 12000,
      headers: Object.assign({ Accept: accept, "Accept-Language": "en-US,en;q=0.9" },
        /musicbrainz\.org/.test(url) ? { "User-Agent": "YTM-IZU-userscript/3.2 (personal use)" } : /music\.163\.com/.test(url) ? { Referer: "https://music.163.com/" } : /c\.y\.qq\.com/.test(url) ? { Referer: "https://y.qq.com/" } : /bilibili\.com/.test(url) ? { Referer: "https://www.bilibili.com/" } : {}),
      onload: (r) => resolve(r.status === 200 ? r.responseText : null, "HTTP " + r.status),
      onerror: () => resolve(null, "blocked or network error (check the userscript manager's connection permission for this site)"), ontimeout: () => resolve(null, "timed out"), onabort: () => resolve(null, "aborted"),
    });
    } catch (e) { resolve(null, "request could not start: " + e); } }
  });
  const get = async (url) => {
    for (let i = 0; i < 2; i++) {            // MusicBrainz often refuses fast requests: try twice
      const t = await request(url, "application/json");
      if (t) { try { return JSON.parse(t); } catch (e) { return null; } }
      if (i === 0) await sleep(1500);
    }
    return null;
  };

  // iTunes stores to try, most likely first (script of the name decides)
  const STORE_HINTS = [
    [/[぀-ヿ]/, ["JP"]], [/[㐀-鿿]/, ["CN", "TW", "HK", "JP"]], [/[가-힯]/, ["KR"]], [/[฀-๿]/, ["TH"]],
    [/[ऀ-ॿ]/, ["IN", "NP"]], [/[஀-௿]/, ["IN", "LK", "SG", "MY"]], [/[඀-෿]/, ["LK"]],
    [/[Ѐ-ӿ]/, ["RU", "UA", "KZ"]], [/[؀-ۿ]/, ["SA", "AE", "EG", "PK"]], [/[ঀ-৿]/, ["BD", "IN"]],
    [/[ఀ-೿ഀ-ൿ]/, ["IN"]], [/[က-႟]/, ["MM"]], [/[Ͱ-Ͽ]/, ["GR"]], [/[֐-׿]/, ["IL"]],
  ];
  function countriesFor(text) {
    const first = [];
    for (const [re, cs] of STORE_HINTS) if (re.test(text)) first.push(...cs);
    return [...new Set([...first, "US", "JP", "TW", "KR", "IN", "MY", "ES", "MX", "FR", "RU", "DE", "BR", "TR", "ID", "LK", "SG", "HK", "TH"])].slice(0, 13);
  }

  async function lookup(title, artist) {
    const want = stripArtist(title, artist);
    const term = encodeURIComponent(want + " " + artist);
    for (const country of countriesFor(title + " " + artist)) {
      const j = await get("https://itunes.apple.com/search?media=music&entity=song&limit=8&country=" + country + "&term=" + term);
      const p = pickItunes(j, title, artist);
      if (p.year) return { year: p.year, aid: p.aid, ctry: country, src: "iTunes " + country };
    }
    const q = encodeURIComponent('recording:"' + want.replace(/"/g, "") + '" AND artist:"' + String(artist).replace(/"/g, "") + '"');
    const j = await get("https://musicbrainz.org/ws/2/recording/?fmt=json&limit=6&query=" + q);
    const y = pickMusicBrainz(j, title, artist);
    return y ? { year: y, src: "MusicBrainz" } : null;
  }

  // ---------- community list of AI channels (github.com/mankidev/aimusic-blocklist) ----------
  // Most entries are heuristic guesses (lots of releases, few fans, no description...).
  // Only "disclosed" entries are confirmed by the channel itself. So:
  //   disclosed (the channel itself says AI) -> "AI"
  //   any score without that                 -> "AI?" (likely), and real proof of a human beats it:
  //   the list's own README says "real artists who release a lot of singles can score high"
  const LIST_URL = "https://raw.githubusercontent.com/mankidev/aimusic-blocklist/main/data/blocklist.json";
  const LIST_KEY = "izuAiList_v3", LIST_AT_KEY = "izuAiListAt_v3";
  const LIST_MS = 24 * 3600 * 1000;
  const STRONG_SCORE = 9;
  let byId = new Map(), byName = new Map();
  function indexList(rows) {                 // rows: [channelId, name, score, disclosed]
    byId = new Map(); byName = new Map();
    for (const r of rows) {
      const e = { id: r[0], name: r[1], score: r[2], disc: !!r[3] };
      byId.set(e.id, e);
      const k = norm(e.name);
      if (!k || !longEnough(k)) continue;
      byName.set(k, byName.has(k) ? null : e);   // null = several channels share this name: can't tell
    }
  }
  try { indexList(GM_getValue(LIST_KEY, [])); } catch (e) {}


  // ---------- "my art": keep the song, change the picture. Save covers you like into a pool (one tap), then swap a song's picture for one from the pool ----------
  const artPool = () => (load("izuArt").list || []).filter((u) => typeof u === "string");
  const artMap = () => load("izuArtMap").m || {};
  const artKey = () => { const n = nowKey(); if (!n) return ""; const v = videoNow(); return (v && v.id && overlap(v.title, n.title) ? v.id : "") || "k:" + n.key; };
  function coverUrl() {
    const md = navigator.mediaSession && navigator.mediaSession.metadata, a = md && md.artwork && md.artwork.length ? md.artwork[md.artwork.length - 1].src : "";
    return a ? a.replace(/=w\d+-h\d+[^&]*/, "=w544-h544-l90-rj") : "";
  }
  function artSave() {
    const u = coverUrl(); if (!u) return "No cover found.";
    const list = artPool(); if (list.includes(u)) return "That cover is already in your art pool (" + list.length + ").";
    list.push(u); save("izuArt", { list: list.slice(-80) }); return "Saved to your art pool (" + Math.min(list.length, 80) + " pictures).";
  }
  function artUse(on) {
    const k = artKey(); if (!k) return "";
    const m = artMap();
    if (!on) { delete m[k]; save("izuArtMap", { m }); artPaint(); return "Original cover is back."; }
    const own = coverUrl(), pool = artPool().filter((u) => u !== own);
    if (!pool.length) return "Your art pool is empty. Play a song whose cover you like and tap \u201cSave this cover to my art pool\u201d first.";
    m[k] = pool[Math.floor(Math.random() * pool.length)];
    const ks = Object.keys(m); if (ks.length > 300) delete m[ks[0]];
    save("izuArtMap", { m }); artPaint(); return "Done: this song now shows a picture from your pool.";
  }
  let artEl = null;
  function artPaint() {
    try {
      const k = artKey(), u = k && artMap()[k];
      const v = document.querySelector("ytmusic-player video, #movie_player video, video"), r = v && v.getBoundingClientRect();
      if (!u || !r || r.width < 160 || r.height < 90 || r.bottom < 0 || r.top > innerHeight) { if (artEl) artEl.style.display = "none"; return; }
      if (!artEl) { artEl = document.createElement("img"); artEl.id = "izu-art"; artEl.style.cssText = "position:fixed;z-index:4;object-fit:cover;pointer-events:none;border-radius:12px"; document.body.appendChild(artEl); }
      if (artEl.dataset.u !== u) { artEl.dataset.u = u; artEl.src = u; }
      artEl.style.cssText += ";display:block;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px";
    } catch (e) {}
  }
  setInterval(artPaint, 500);


  // ---------- auto-share to the community inbox (opt-in): strong AI / strong human results go to a public inbox with their evidence ----------
  // The inbox checks every report by itself (format, limits, how many different devices agree) and a person reviews the doubtful ones.
  const INBOX_URL = "https://izu-community.izu-community.workers.dev/";   // the public community inbox (Cloudflare Worker, community-inbox/); empty = sharing is not set up
  const shareCfg = () => { const c = load("izuShare"); if (!c.dev) { c.dev = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10); c.on = false; c.h = 20; c.a = 90; c.sent = {}; save("izuShare", c); } return c; };
  const shareSave = (c) => { const ks = Object.keys(c.sent || {}); if (ks.length > 400) for (const k of ks.slice(0, ks.length - 400)) delete c.sent[k]; save("izuShare", c); };
  let shareBusy = false;
  function shareTick(n, j, sure) {
    try {
      if (!INBOX_URL || shareBusy || !sure || !j || typeof j.oas !== "number" || j.manual || !j.cid) return;
      const c = shareCfg(); if (!c.on) return;
      if (curRelay && curRelay.on) return;                                   // a re-upload says nothing about the uploading channel
      const tip = String(j.tip || "");
      if (/^On the (shared IZU|community AI)/.test(tip)) return;              // do not echo lists back
      const type = j.kind === "human" && j.oas <= Math.min(60, c.h) ? "human" : j.kind === "ai" && j.oas >= Math.max(70, c.a) ? "ai" : "";
      if (!type) return;
      const key = type + ":" + j.cid, now = Date.now();
      if (c.sent[key] && now - c.sent[key] < 14 * 86400000) return;
      const day = new Date().toISOString().slice(0, 10); if (c.day !== day) { c.day = day; c.nDay = 0; } if ((c.nDay || 0) >= 25) return;
      const src = /^YouTube Music labels/.test(tip) ? "label" : /disclosed|says its music is AI/.test(tip) ? "disclosed" : /^Marked as AI by/.test(tip) ? "web" : /^Probably human|^Rated human/.test(tip) ? "check" : "other";
      const ev = tip.replace(/\s+/g, " ").replace(/^⚠[^.]*\.\s*/, "").trim().slice(0, 300);
      if (ev.length < 20) return;
      const v = videoNow();
      shareBusy = true; c.sent[key] = now; c.nDay = (c.nDay || 0) + 1; shareSave(c);
      GM_xmlhttpRequest({ method: "POST", url: INBOX_URL, headers: { "Content-Type": "text/plain;charset=utf-8" }, timeout: 20000,
        data: JSON.stringify({ v: 1, type, cid: j.cid, name: String(n.artist || "").slice(0, 80), song: String(n.title || "").slice(0, 120), vid: v && v.id || "", score: Math.round(j.oas), src, ev, dev: c.dev, ver: (() => { try { return GM_info.script.version; } catch (e) { return ""; } })() }),
        onload: (r) => { shareBusy = false; if (String(r.responseText || "").trim().slice(0, 2) !== "ok") { const c2 = shareCfg(); delete c2.sent[key]; c2.nDay = Math.max(0, (c2.nDay || 1) - 1); shareSave(c2); } },
        onerror: () => { shareBusy = false; const c2 = shareCfg(); delete c2.sent[key]; shareSave(c2); }, ontimeout: () => { shareBusy = false; } });
    } catch (e) { shareBusy = false; }
  }

  // ---------- the shared IZU community list (lists/community.json in the GitHub repository): channels / artists that people reported WITH evidence ----------
  const COMM_URL = "https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/lists/community.json";
  let comm = new Map();
  function commIndex(j) {
    const m = new Map();
    for (const e of (j && j.entries) || []) {
      if (!e || (e.type !== "ai" && e.type !== "human") || !(e.evidence || "").trim()) continue;     // no evidence, no entry
      if (e.channelId) m.set("c:" + e.channelId, e);
      if (e.name) m.set("n:" + norm(e.name), e);
    }
    comm = m;
  }
  async function loadComm() {
    try { const c = load("izuComm"); if (c && c.j) commIndex(c.j); } catch (e) {}
    try { const at = (load("izuCommAt") || {}).t || 0; if (comm.size && Date.now() - at < 6 * 3600 * 1000) return; } catch (e) {}
    const text = await request(COMM_URL + "?t=" + Math.floor(Date.now() / 600000), "application/json", 30000);
    let j; try { j = text && JSON.parse(text); } catch (e) { return; }
    if (!j || !Array.isArray(j.entries)) return;
    if (INBOX_URL) { const t2 = await request(INBOX_URL + "?export=1", "application/json", 30000); try { const j2 = t2 && JSON.parse(t2); if (j2 && Array.isArray(j2.entries)) j.entries = j.entries.concat(j2.entries); } catch (e) {} }
    commIndex(j); save("izuComm", { j }); save("izuCommAt", { t: Date.now() });
  }
  loadComm().catch(() => {});
  function commHit(names, cid) {
    if (cid && comm.has("c:" + cid)) return comm.get("c:" + cid);
    for (const nm of names) { const k = norm(nm || ""); if (k && comm.has("n:" + k)) return comm.get("n:" + k); }
    return null;
  }
  // One-tap report: the person only says AI or human, the script adds channel, score and its own evidence and sends it to the community inbox.
  // Taps alone never publish anything: the inbox holds them for review until several different devices agree.
  function sendReport(type, done) {
    try {
      const n = nowKey(), v = videoNow(), j = lastJudge, cid = (j && j.cid) || (v && v.channelId) || "";
      if (!INBOX_URL || !n || !/^UC[0-9A-Za-z_-]{22}$/.test(cid)) { window.open(reportUrl(n), "_blank"); done("No channel id for this song, so the GitHub form was opened instead."); return; }
      const c = shareCfg(); c.rep = c.rep || {}; const key = type + ":" + cid, now = Date.now();
      if (c.rep[key] && now - c.rep[key] < 14 * 86400000) { done("You already reported this one. Thank you!"); return; }
      const ev = ("Listener report: marked as " + (type === "ai" ? "AI" : "human") + " by one listener. IZU score " + (j && typeof j.oas === "number" ? Math.round(j.oas) : "n/a") + ". " + String(j && typeof j.oas === "number" && j.tip || "").replace(/\s+/g, " ")).slice(0, 300);
      GM_xmlhttpRequest({ method: "POST", url: INBOX_URL, headers: { "Content-Type": "text/plain;charset=utf-8" }, timeout: 20000,
        data: JSON.stringify({ v: 1, type, cid, name: String(n.artist || "").slice(0, 80), song: String(n.title || "").slice(0, 120), vid: v && v.id || "", score: j && typeof j.oas === "number" ? Math.round(j.oas) : (type === "ai" ? 90 : 10), src: "user", ev, dev: c.dev, ver: (() => { try { return GM_info.script.version; } catch (e) { return ""; } })() }),
        onload: (r) => { const t = String(r.responseText || "").trim(); if (t.slice(0, 2) === "ok") { const c2 = shareCfg(); c2.rep = c2.rep || {}; c2.rep[key] = Date.now(); shareSave(c2); done("Thank you! Sent. It goes live once other listeners agree or it has been checked."); } else done("Not sent (" + t.slice(0, 60) + "). Try again later."); },
        onerror: () => done("Could not reach the community list. Try again later."), ontimeout: () => done("Timed out. Try again later.") });
    } catch (e) { done("Could not send."); }
  }
  function reportUrl(n) {
    const v = videoNow(), q = new URLSearchParams({ template: "report.yml", title: "Report: " + (n ? n.artist : ""), artist: n ? n.artist : "", song: n ? n.title : "", channel_id: v && v.channelId || "", url: v && v.id ? "https://music.youtube.com/watch?v=" + v.id : "" });
    return "https://github.com/IZU2IZu/ytm-izu/issues/new?" + q.toString();
  }
  async function loadList() {
    if (byId.size && Date.now() - GM_getValue(LIST_AT_KEY, 0) < LIST_MS) return;
    const text = await request(LIST_URL, "application/json", 90000);   // big file (a few MB): give it time
    if (!text) return;                                                  // keep the old copy if it fails
    let j; try { j = JSON.parse(text); } catch (e) { return; }
    const rows = ((j && j.artists) || []).filter((a) => a.channelId)
      .map((a) => { const d = (a.signals || []).includes("disclosed"); return [a.channelId, d || (a.score || 0) >= STRONG_SCORE ? (a.name || "") : "", a.score || 0, d ? 1 : 0]; });
    if (!rows.length) return;
    indexList(rows);
    try { GM_setValue(LIST_KEY, rows); GM_setValue(LIST_AT_KEY, Date.now()); } catch (e) {}
    console.log("[IZU] AI channel list loaded:", rows.length);
  }
  loadList().catch(() => {});
  function listHit(artist, channelId) {
    let e = channelId && byId.get(channelId), via = "channel";
    if (!e) { e = byName.get(norm(cleanArtist(artist))); via = "name"; }
    if (!e) return null;
    const strong = !!e.disc;
    if (via === "name" && !strong) return null;      // a weak match by name only is too risky
    return { strong, via, score: e.score, disc: e.disc, name: e.name };
  }

  // ---------- verified-human artist list ----------
  // Built from Wikidata (singers, musicians, composers, bands with articles in many languages = real, established people),
  // refreshed monthly by itself and kept on this computer. Nothing to maintain by hand.
  // Matching is by name only, so it counts as proof for the credited artist, like a Wikipedia article would.
  const HUMAN_KEY = "izuHumanList_v1", HUMAN_AT_KEY = "izuHumanListAt_v1", HUMAN_MS = 30 * 24 * 3600 * 1000;
  let humanSet = new Set();
  const LANGS = '"en","zh","zh-hans","zh-hant","ja","ko","hi","es","pt","fr","de","ru","th","id","ar","tr","it"';
  const HUMAN_QUERIES = [
    "SELECT DISTINCT ?l WHERE { VALUES ?o { wd:Q177220 wd:Q639669 wd:Q36834 wd:Q753110 wd:Q488205 } ?a wdt:P106 ?o ; wikibase:sitelinks ?s . FILTER(?s >= 12) ?a rdfs:label ?l . FILTER(LANG(?l) IN (" + LANGS + ")) } LIMIT 40000",
    "SELECT DISTINCT ?l WHERE { ?a wdt:P31 wd:Q215380 ; wikibase:sitelinks ?s . FILTER(?s >= 10) ?a rdfs:label ?l . FILTER(LANG(?l) IN (" + LANGS + ")) } LIMIT 20000",
  ];
  try { humanSet = new Set(GM_getValue(HUMAN_KEY, [])); } catch (e) {}
  async function loadHumans(force) {
    if (!force && humanSet.size && Date.now() - GM_getValue(HUMAN_AT_KEY, 0) < HUMAN_MS) return;
    const got = new Set();
    for (const q of HUMAN_QUERIES) {
      const t = await request("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), "application/sparql-results+json", 90000);
      let j = null; try { j = t && JSON.parse(t); } catch (e) {}
      for (const b of (j && j.results && j.results.bindings) || []) { const k = norm(b.l && b.l.value); if (k && k.length >= 2) got.add(k); }
      await sleep(1000);
    }
    if (got.size < 500) return;                       // looks incomplete: keep the old copy
    humanSet = got;
    try { GM_setValue(HUMAN_KEY, [...got]); GM_setValue(HUMAN_AT_KEY, Date.now()); } catch (e) {}
    console.log("[IZU] verified-human list loaded:", got.size);
  }
  loadHumans().catch(() => {});
  function humanHit(names) {
    for (const n of names) {
      const k = norm(n);
      if (!k) continue;
      if (longEnough(k) && humanSet.has(k)) return { name: n };
    }
    return null;
  }

  // ---------- your own marks (Shift+click the badge: automatic > human > AI > automatic) ----------
  const MARK_KEY = "izuMyMarks_v1";
  let marks = {};
  marks = load(MARK_KEY);
  const nameKey = (artist) => "n:" + norm0(cleanArtist(artist));   // unchanged, so older saved marks still match
  const markOf = (artist, cid) => (cid && marks[cid]) || marks[nameKey(artist)] || "";
  let markStamp = 0;                                   // when you last changed a tag: auto-skip waits a few seconds after that, so you can click on to the next one
  function cycleMark(artist, cid) {
    markStamp = Date.now();
    const cur = markOf(artist, cid);
    const next = !cur ? "human" : cur === "human" ? "ai" : "";
    for (const k of [cid, nameKey(artist)]) if (k) delete marks[k];
    if (next) marks[cid || nameKey(artist)] = next;
    save(MARK_KEY, marks);
  }

  // ---------- re-uploads (ORT Music and similar), detected automatically ----------
  // A re-upload: the title STARTS with a singer who is not the uploader, e.g. "李安然 - 一曲相思" on ORT Music.
  // Then the useful question is "is that singer real?", and a click on the badge marks the singer, not the channel.
  const leadName = (title) => {
    const m = String(title || "").normalize("NFKC").match(/^\s*([^\-–—|:~《「『【\[(（]{1,40}?)\s*(?:\s[-–—|:~]\s|[《「『])/);
    return m ? cleanArtist(m[1]) : "";
  };
  // a cover: the song belongs to someone else, the singer is the uploader (or the "cover by" name)
  const COVER = /歌ってみた|うたってみた|歌わせて|カバー|翻唱|翻自|cover(?:ed)?\s+by|\(cover\)|\bcover\b|ver\.?\s*by/i;
  const isCover = (title) => COVER.test(String(title || "").normalize("NFKC"));
  // a mix / medley / playlist upload: many songs by other people, so the title holds song names, not an artist
  const MIX = /串燒|串烧|合輯|合辑|合集|歌單|歌单|精選|精选|懶人包|メドレー|作業用|総集編|non-?stop|\bmix\b|\bmedley\b|playlist|compilation|\d+\s*(?:小時|小时|hours?|hrs?|時間|时间)|\bhits\b|\bbest of\b/i;
  const isMix = (title) => MIX.test(String(title || "").normalize("NFKC"));
  const relayInfo = (artist, title) => {
    if (isCover(title) || isMix(title)) return { on: false, who: "", all: [] };
    const who = leadName(title);
    const mine = [cleanArtist(artist), ...splitArtists(artist)].map(norm);
    const on = !!who && norm(who).length >= 2 && !mine.includes(norm(who));
    return { on, who: on ? who : "", all: on ? [who] : [] };
  };
  function cycleMarkKey(k) {
    markStamp = Date.now();
    const cur = marks[k] || "";
    const next = !cur ? "human" : cur === "human" ? "ai" : "";
    if (next) marks[k] = next; else delete marks[k];
    save(MARK_KEY, marks);
  }

  // ---------- artists confirmed human earlier (grows by itself, never expires) ----------
  // Saved only after SOLID proof (Wikipedia / Wikidata / MusicBrainz / Apple Music history before 2022).
  // Saved by YouTube channel when known, otherwise by name, so an AI channel with a copied name is not trusted.
  const KNOWN_KEY = "izuKnownHuman_v1";
  // v3.72: the memory is switched OFF. Every song is checked again from scratch, and nothing is remembered between songs.
  const REMEMBER = false;
  let known = {};
  if (!REMEMBER) {
    try { GM_deleteValue(KNOWN_KEY); } catch (e) {}
    try {                                                        // one time only: forget every earlier result so all songs are checked again
      if (!GM_getValue("izuWiped_v376", 0)) { cache = {}; aiCache = {}; save(CACHE_KEY, cache); save(AI_CACHE_KEY, aiCache); GM_setValue("izuWiped_v376", Date.now()); }
    } catch (e) {}
  } else known = load(KNOWN_KEY);
  const knownHuman = (artist, cid) => REMEMBER ? ((cid && known[cid]) || (!cid && known[nameKey(artist)]) || null) : null;
  function learnHuman(artist, cid, why) {
    if (!REMEMBER) return;
    const k = cid || nameKey(artist);
    if (!k || known[k]) return;
    known[k] = { at: Date.now(), why: String(why || "confirmed earlier").slice(0, 60) };
    const keys = Object.keys(known);                  // browser storage is small: keep it small
    if (keys.length > 1500) for (const x of keys.slice(0, 300)) delete known[x];
    save(KNOWN_KEY, known);
  }

  // ---------- backup file, no extra program needed ----------
  // Click your userscript manager's icon (Violentmonkey / Tampermonkey) while on YouTube Music:
  //   "IZU: save backup file" puts ytm-izu-backup.json in your Downloads folder
  //   "IZU: load backup file" lets you pick that file again (adds what is missing, never deletes)
  const BACKUP_VERSION = 1;
  function saveBackup() {
    const blob = new Blob([JSON.stringify({ izu: BACKUP_VERSION, humans: known, marks }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "ytm-izu-backup.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function mergeBackup(d) {
    if (!d || d.izu !== BACKUP_VERSION) throw new Error("not an IZU backup");
    let added = 0;
    for (const [store, target] of [["humans", known], ["marks", marks]]) {
      const from = d[store];
      if (!from || typeof from !== "object") continue;
      for (const k of Object.keys(from)) {
        const v = from[k];
        if (k in target || k.length > 300 || !(typeof v === "string" || (v && typeof v === "object"))) continue;
        target[k] = v; added++;
      }
    }
    save(KNOWN_KEY, known); save(MARK_KEY, marks);
    return added;
  }
  function loadBackup() {
    const input = document.createElement("input");
    input.type = "file"; input.accept = ".json,application/json";
    input.onchange = () => {
      const f = input.files && input.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try { alert("IZU: added " + mergeBackup(JSON.parse(String(rd.result))) + " new entries."); }
        catch (e) { alert("IZU: that file is not an IZU backup."); }
      };
      rd.readAsText(f);
    };
    input.click();
  }
  try {
    GM_registerMenuCommand("IZU: open settings", () => { panelTab = "set"; showPanel(); });
    GM_registerMenuCommand("IZU: Full IZU look", () => fxSetAll(true));
    GM_registerMenuCommand("IZU: Original look (score diamond only)", () => fxSetAll(false));
    GM_registerMenuCommand("IZU: save backup file", saveBackup);
    GM_registerMenuCommand("IZU: load backup file", loadBackup);
  } catch (e) {}

  // ---------- AI wording, many languages ----------
  // Sentences that mention AI but do NOT mean the song is AI (very common on Japanese/Chinese channels)
  const NOT_AI = [
    /(?:AI|人工知能|人工智能|人工智慧)\s*(?:への|の|による)?\s*(?:学習|利用|使用|训练|訓練|学习|學習)[^。\n!！]{0,30}?(?:禁止|禁じ|お断り|ご遠慮|不可)/gi,
    /(?:禁止|严禁|嚴禁|拒绝|拒絕|请勿|請勿)[^。\n]{0,20}?(?:AI|人工智能|人工智慧)[^。\n,，]{0,12}/gi,
    /(?:AI)\s*(?:학습|사용|이용)[^.\n]{0,20}?(?:금지|불가)/gi,
    /\b(?:no|not|non|without|zero|anti)[\s-]+(?:use of\s+)?(?:AI|A\.I\.)(?:[\s-]*(?:generated|music|training|used|involved))?/gi,
    /\b(?:do not|don't|never|prohibit\w*|forbid\w*)[^.\n]{0,50}?\bAI\b[^.\n]{0,20}?(?:training|learning|use)?/gi,
    /\b(?:AI)[\s-]*(?:art|artwork|illustrations?|images?|thumbnails?|picture)\b/gi,   // AI picture, not AI song
    /AI\s*(?:イラスト|画像|绘图|繪圖|插画|插畫|그림)/gi,
  ];
  const AI_STRONG = new RegExp([
    "\\bai[\\s-]*(?:generated|music|songs?|artist|singer|band|vocals?|voice|covers?|produced|created|made|composed)\\b",
    "(?:made|created|generated|produced|composed|sung)\\s+(?:with|by|using|via)\\s+(?:an?\\s+)?(?:ai\\b|a\\.i\\.|artificial intelligence)",
    "artificial intelligence", "\\bsuno\\b", "\\budio\\b", "\\bmureka\\b", "\\bsoundraw\\b", "\\baiva\\b", "\\briffusion\\b",
    "\\bso-?vits\\b", "\\bRVC\\b", "synthetic (?:voice|vocals)", "voice (?:clone|model)", "synthesizer\\s*v\\s*ai", "cevio\\s*ai",
    // Chinese
    "AI\\s*(?:生成|歌手|歌姬|翻唱|音乐|音樂|歌曲|作曲|创作|創作|演唱|合成|虚拟|虛擬)", "人工智能", "人工智慧",
    // Japanese
    "AI\\s*(?:歌唱|カバー|ボーカル|が歌|で作|音楽|曲)", "人工知能", "生成AI",
    // Korean
    "AI\\s*(?:커버|생성|가수|음악|노래|보컬|작곡)", "인공지능",
    // Thai, Vietnamese, Malay / Indonesian
    "ปัญญาประดิษฐ์", "เพลง\\s*(?:AI|เอไอ)", "trí tuệ nhân tạo", "nhạc AI", "kecerdasan buatan", "(?:lagu|muzik|musik|dijana|dibuat)\\s+(?:oleh\\s+|dengan\\s+)?AI\\b",
    // European, Russian, Arabic, Hindi
    "inteligencia artificial", "intelig[êe]ncia artificial", "intelligence artificielle", "intelligenza artificiale",
    "k[üu]nstliche[rn]? intelligenz", "нейросет", "искусственн\\S* интеллект", "الذكاء الاصطناعي", "कृत्रिम बुद्धिमत्ता",
  ].join("|"), "i");
  const AI_CAPS = /(^|[^A-Za-z])AI([^A-Za-z]|$)/;
  function aiWording(text) {
    let t = String(text || "").normalize("NFKC").replace(/\s+/g, " ");   // NFKC turns ＡＩ into AI
    for (const re of NOT_AI) t = t.replace(re, " ");
    const m = t.match(AI_STRONG) || t.match(AI_CAPS);
    if (!m) return "";
    return t.slice(Math.max(0, m.index - 40), m.index + 70).trim();
  }

  // ---------- what is playing ----------
  const ytWin = (typeof unsafeWindow !== "undefined" && unsafeWindow) || window;
  function playerNow() {
    try {
      const mp = ytWin.document.getElementById("movie_player");
      return mp && typeof mp.getPlayerResponse === "function" ? mp.getPlayerResponse() : null;
    } catch (e) { return null; }
  }
  function videoNow() {
    const pr = playerNow();
    const vd = (pr && pr.videoDetails) || {};
    const mf = (pr && pr.microformat) || {};
    const m = mf.microformatDataRenderer || mf.playerMicroformatRenderer || {};
    let channelId = vd.channelId || "";
    if (!channelId) {
      const a = document.querySelector("ytmusic-player-bar a[href*='channel/']");
      const x = a && (a.getAttribute("href") || "").match(/channel\/(UC[\w-]{22})/);
      if (x) channelId = x[1];
    }
    return {
      id: vd.videoId || "", title: vd.title || "", channelId,
      text: [vd.title, vd.shortDescription, (vd.keywords || []).join(" ")].filter(Boolean).join("\n"),
      uploaded: yearOf(m.uploadDate || m.publishDate),
    };
  }
  // YouTube Music's own "AI" label on the player
  function officialLabelNow() {
    for (const root of document.querySelectorAll("ytmusic-player-bar, ytmusic-player-page")) {
      for (const el of root.querySelectorAll("span, yt-formatted-string, button, div")) {
        if (el.closest("#ytm-np, ytmusic-player-queue, ytmusic-tab-renderer, .title, .byline")) continue;
        const label = el.getAttribute("aria-label") || "";
        if (/made with ai/i.test(label) || (!el.children.length && el.textContent.trim() === "AI")) return true;
      }
    }
    return false;
  }

  // ---------- online checks ----------
  const unescapeJson = (s) => { try { return JSON.parse('"' + s + '"'); } catch (e) { return s; } };
  async function watchCheck(id) {               // "How this was made" disclosure on the video page
    const html = await request("https://www.youtube.com/watch?hl=en&v=" + id, "text/html");
    if (!html || !/ytInitialData/.test(html)) return null;
    const i = html.indexOf('"howThisWasMadeSectionViewModel"');
    const hit = i >= 0 && /Made with AI|altered or (?:synthetic|fully generated)|digitally generated|synthetically generated/i.test(html.slice(i, i + 2000));
    const d = html.match(/"(?:uploadDate|publishDate)":"(\d{4})/);
    const oi = html.indexOf('"videoOwnerRenderer"');
    const oac = oi >= 0 && /OFFICIAL_ARTIST_BADGE|VERIFIED_ARTIST/.test(html.slice(oi, oi + 4000));   // the music-note badge (also on auto-made Topic channels, so only a small nudge)
    return { hit, uploaded: d ? +d[1] : 0, oac };
  }
  async function channelCheck(id) {
    const html = await request("https://www.youtube.com/channel/" + id + "/about?hl=en", "text/html");
    if (!html || !/channelMetadataRenderer/.test(html)) return null;
    const field = (f) => {
      const m = html.match(new RegExp('"channelMetadataRenderer":\\{[\\s\\S]*?"' + f + '":"((?:[^"\\\\]|\\\\.)*)"'));
      return m ? unescapeJson(m[1]) : "";
    };
    return { hit: aiWording(field("title") + " \n " + field("description")) };
  }
  // words for "singer / musician / band" in many languages (Wikipedia's first lines)
  const MUSIC = new RegExp("\\b(?:" + [
    "singer", "band", "musician", "rapper", "songwriter", "vocalist", "duo", "composer", "recording artist", "boy group", "girl group", "dj",
    "cantante", "cantautor(?:a)?", "m[úu]sic[oa]", "grupo musical", "banda", "cantor(?:a)?", "compositor(?:a)?",
    "chanteu[rs]e?", "auteur-compositeur", "groupe de musique", "musicien(?:ne)?",
    "s[äa]nger(?:in)?", "musiker(?:in)?", "cantautore", "musicista", "gruppo musicale",
    "penyanyi", "musisi", "biduan(?:ita)?", "pencipta lagu", "kumpulan muzik", "grup musik",
    "[şs]ark[ıi]c[ıi]", "m[üu]zisyen", "ca s[ĩi]", "nh[ạa]c s[ĩi]", "mang-aawit", "musikero",
    "zanger(?:es)?", "muzikant", "piosenkar(?:z|ka)", "muzyk", "zpěvák", "zpěvačka", "énekes", "cântăreț", "cântăreață", "sångare", "sångerska",
  ].join("|") + ")\\b|" + [
    "歌手", "乐团", "樂團", "组合", "組合", "音乐人", "音樂人", "バンド", "ミュージシャン", "シンガー", "ラッパー", "作曲家", "音楽ユニット", "가수", "밴드", "래퍼", "음악 그룹",
    "นักร้อง", "วงดนตรี",
    "певец", "певица", "музыкант", "музыкальн\\S* (?:группа|коллектив)", "рэпер", "композитор", "співак", "співачка", "музикант", "гурт", "певач", "певачка", "музичар",
    "गायक", "गायिका", "संगीतकार", "பாடகர்", "பாடகி", "இசையமைப்பாளர்", "ගායක", "ගායිකාව", "གཞས་པ", "ཀྲོང་འཕྲིན", "རོལ་རྩེད",
    "مغني", "مغنية", "موسيقي", "خواننده", "گلوکار", "آهنگساز", "گانے والا", "গায়ক", "গায়িকা", "గాయకుడు", "గాయని", "ഗായകൻ", "ഗായിക", "ಗಾಯಕ", "ಗಾಯಕಿ", "ਗਾਇਕ", "ગાયક",
    "အဆိုတော်", "ນັກຮ້ອງ", "ນັກດົນຕີ", "ចម្រៀង", "მომღერალი", "երգիչ", "τραγουδιστ", "μουσικ", "זמר", "מוזיקאי",
  ].join("|"), "i");

  // which Wikipedia editions to ask, by the script the name is written in
  const WIKI_SCRIPTS = [
    [/[㐀-鿿]/, ["zh", "ja"]], [/[぀-ヿ]/, ["ja"]], [/[가-힯]/, ["ko"]], [/[฀-๿]/, ["th"]],
    [/[ऀ-ॿ]/, ["hi", "mr", "ne"]], [/[஀-௿]/, ["ta"]], [/[඀-෿]/, ["si"]], [/[ༀ-࿿]/, ["bo"]],
    [/[؀-ۿݐ-ݿ]/, ["ar", "fa", "ur"]], [/[Ѐ-ӿ]/, ["ru", "uk", "bg", "sr", "kk"]],
    [/[ঀ-৿]/, ["bn"]], [/[ఀ-౿]/, ["te"]], [/[ഀ-ൿ]/, ["ml"]], [/[ಀ-೿]/, ["kn"]],
    [/[઀-૿]/, ["gu"]], [/[਀-੿]/, ["pa"]], [/[က-႟]/, ["my"]], [/[ក-៿]/, ["km"]],
    [/[຀-໿]/, ["lo"]], [/[Ⴀ-ჿ]/, ["ka"]], [/[԰-֏]/, ["hy"]], [/[Ͱ-Ͽ]/, ["el"]], [/[֐-׿]/, ["he"]],
  ];
  const LATIN_WIKIS = ["en", "es", "fr", "pt", "de", "it", "id", "ms", "tr", "vi", "tl", "nl", "pl", "ru"];
  async function wikiCheck(name) {
    const langs = new Set(["en"]);
    for (const [re, ls] of WIKI_SCRIPTS) if (re.test(name)) ls.forEach((l) => langs.add(l));
    if (/[A-Za-zÀ-ɏ]/.test(name)) LATIN_WIKIS.forEach((l) => langs.add(l));
    let answered = false, found = null;
    await Promise.all([...langs].map(async (lang) => {
      const j = await get("https://" + lang + ".wikipedia.org/w/api.php?action=query&format=json&prop=extracts&exintro=1&explaintext=1&redirects=1&converttitles=1&origin=*&titles=" + encodeURIComponent(name));
      const pages = j && j.query && j.query.pages;
      if (!pages) return;
      answered = true;
      for (const id in pages) {
        const ex = pages[id].extract;
        if (ex && !found && MUSIC.test(ex.slice(0, 500))) found = { found: true, lang };
      }
    }));
    return found || (answered ? { found: false } : null);
  }
  async function mbCheck(name) {
    const j = await get("https://musicbrainz.org/ws/2/artist/?fmt=json&limit=8&query=" + encodeURIComponent('"' + name.replace(/"/g, "") + '"'));
    if (!j || !j.artists) return null;
    const same = j.artists.filter((a) => [a.name, ...(a.aliases || []).map((x) => x.name)].some((n) => norm(n) === norm(name)));
    if (same.length !== 1) return { since: 0, shared: same.length > 1 };   // several artists share the name: can't tell which
    const y = yearOf(same[0]["life-span"] && same[0]["life-span"].begin);
    return { since: y && y < HUMAN_BEFORE ? y : 0, kind: same[0].type || "" };
  }

  // Wikidata: one search that covers every language, and its short description says "singer", "band"...
  async function wikidataCheck(name) {
    const langs = ["en"];
    for (const [re, ls] of WIKI_SCRIPTS) if (re.test(name)) langs.push(...ls.slice(0, 2));
    if (/[A-Za-zÀ-ɏ]/.test(name)) langs.push("es", "fr", "pt");
    let answered = false, hit = null;
    await Promise.all([...new Set(langs)].slice(0, 6).map(async (lang) => {
      const j = await get("https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&type=item&limit=6&search=" +
        encodeURIComponent(name) + "&language=" + lang + "&uselang=" + lang);
      if (!j || !Array.isArray(j.search)) return;
      answered = true;
      for (const r of j.search) {
        const same = norm(r.label) === norm(name) || norm(r.match && r.match.text) === norm(name);
        if (same && r.description && MUSIC.test(r.description) && !hit) hit = { found: true, lang, id: r.id, desc: r.description };
      }
    }));
    return hit || (answered ? { found: false } : null);
  }
  // Apple Music: when did this artist first release anything, and how many releases in the last year?
  async function appleArtist(names, found, hintText) {
    const read = async (id, c) => {
      const k = await get("https://itunes.apple.com/lookup?id=" + id + "&entity=album&limit=200&country=" + c);
      const al = ((k && k.results) || []).filter((r) => r.wrapperType === "collection" && r.releaseDate);
      if (!al.length) return null;
      const ys = al.map((r) => yearOf(r.releaseDate)).filter(Boolean);
      const cut = Date.now() - 365 * 864e5;
      const variant = /伴奏|纯音乐|純音樂|instrumental|karaoke|off vocal|inst\.?|\bdj\b|remix|混音|串烧|串燒|版|ver\.?|version|live|cover|翻唱|acoustic|sped up|slowed|reverb/i;
      const recentAl = al.filter((r) => Date.parse(r.releaseDate) >= cut);
      const who = k && k.results && k.results[0] && k.results[0].artistName;
      return { artist: who || "", first: ys.length ? Math.min(...ys) : 0, total: al.length, recentAll: recentAl.length, recent: recentAl.filter((r) => !variant.test(r.collectionName || "")).length };
    };
    if (found && found.aid && found.ctry) {
      const r = await read(found.aid, found.ctry);
      if (r) return Object.assign({ name: r.artist || names[0] }, r);
    }
    for (const n of names.slice(0, 4)) {
      for (const c of countriesFor(hintText).slice(0, 2)) {
        const j = await get("https://itunes.apple.com/search?media=music&entity=musicArtist&limit=5&country=" + c + "&term=" + encodeURIComponent(n));
        const same = ((j && j.results) || []).filter((r) => r.artistId && norm(r.artistName) === norm(n));
        if (same.length !== 1) continue;                     // nobody, or several artists with this name
        const r = await read(same[0].artistId, c);
        if (r) return Object.assign({ name: n }, r);
      }
    }
    return null;
  }
  // Deezer: many albums but almost no fans is a typical AI-upload pattern
  async function deezerCheck(name) {
    const j = await get("https://api.deezer.com/search/artist?limit=5&q=" + encodeURIComponent(name));
    if (!j || !Array.isArray(j.data)) return null;
    const same = j.data.filter((a) => norm(a.name) === norm(name));
    if (same.length !== 1) return { hit: false };
    return { hit: true, albums: same[0].nb_album || 0, fans: same[0].nb_fan || 0 };
  }
  // NetEase Cloud Music: the biggest Chinese catalogue. Gives a first-release year for singers Apple Music does not carry.
  async function neteaseCheck(name) {
    const j = await get("https://music.163.com/api/search/get/web?csrf_token=&type=100&offset=0&limit=6&s=" + encodeURIComponent(name));
    const list = j && j.result && j.result.artists;
    if (!j || !j.result) return j ? { found: false } : null;
    const same = (list || []).filter((a) => a && a.id && norm(a.name) === norm(name));
    if (same.length !== 1) return { found: false };
    const k = await get("https://music.163.com/api/artist/albums/" + same[0].id + "?offset=0&limit=100");
    const al = ((k && k.hotAlbums) || []).filter((a) => a && a.publishTime > 0);
    if (!al.length) return { found: false };
    const cut = Date.now() - 365 * 864e5;
    const variant = /伴奏|纯音乐|純音樂|instrumental|karaoke|off vocal|inst\.?|\bdj\b|remix|混音|串烧|串燒|版|ver\.?|version|live|cover|翻唱|acoustic|sped up|slowed|reverb/i;
    const first = Math.min(...al.map((a) => new Date(a.publishTime).getFullYear()));
    const recent = al.filter((a) => a.publishTime >= cut && !variant.test(a.name || "")).length;
    return { found: true, first, total: al.length, recent };
  }
  // Baidu Baike: the Chinese encyclopedia; most mainland singers have an entry, even small ones
  async function baikeCheck(name) {
    const j = await get("https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_length=300&bk_key=" + encodeURIComponent(name));
    if (!j) return null;
    const text = toSimp([j.title, j.abstract, j.desc && [].concat(j.desc).join(" ")].filter(Boolean).join(" "));
    if (!text) return { found: false };
    if (norm(j.title || "") !== norm(name)) return { found: false };
    return { found: /歌手|音乐人|唱作人|歌唱家|乐队|组合|演唱|作曲|作词|说唱|singer|musician|rapper/i.test(text), desc: String(j.abstract || "").slice(0, 60) };
  }
  // ---------- deep search: ask two web search engines about the name and read what comes back ----------
  // Used only when every database above knew nothing. It looks for pages about the name outside YouTube:
  // streaming profiles, lyrics sites, social accounts, news. Finding such pages is NOT proof of a human.
  const stripHtml = (h) => String(h || "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x?27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  function parseDDG(html) {
    return String(html).split('class="result__a"').slice(1).map((c) => {
      const h = (c.match(/href="([^"]+)"/) || [])[1] || "";
      const u = (h.match(/uddg=([^&]+)/) || [])[1];
      const url = u ? decodeURIComponent(u) : h.replace(/^\/\//, "https://");
      return { url, title: stripHtml((c.match(/>([\s\S]*?)<\/a>/) || [])[1]), text: stripHtml((c.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/) || [])[1]) };
    });
  }
  function parseBing(html) {
    return String(html).split('<li class="b_algo"').slice(1).map((c) => {
      const m = c.match(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/) || [];
      let url = (m[1] || "").replace(/&amp;/g, "&");
      const b = url.match(/[?&]u=a1([A-Za-z0-9_-]+)/);                 // Bing sometimes wraps the real address
      if (b) { try { url = atob(b[1].replace(/-/g, "+").replace(/_/g, "/")); } catch (e) {} }
      return { url, title: stripHtml(m[2]), text: stripHtml((c.match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1]) };
    });
  }
  const SKIP_HOST = /(^|\.)(youtube\.com|youtu\.be|google\.[a-z.]+|bing\.com|duckduckgo\.com|microsoft\.com)$/;
  const MUSICY = /歌手|歌曲|单曲|單曲|专辑|專輯|歌词|歌詞|音乐人|音樂人|唱作|singer|artist|album|single|song|lyrics|music|musician|band|rapper|vocal|歌い手|歌ってみた|アーティスト|가수|노래|музык|песн/i;
  async function webCheck(name) {
    const key = norm(name);
    if (key.length < 3 && !/[㐀-鿿]/.test(name)) return null;
    const q = '"' + name + '" ' + (/[㐀-鿿]/.test(name) ? "歌手 歌曲" : "singer artist music");
    const run = async (eng) => {
      const url = eng === "ddg" ? "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(q) : "https://www.bing.com/search?q=" + encodeURIComponent(q);
      const t = await request(url, "text/html", 15000);
      if (!t) return null;
      return (eng === "ddg" ? parseDDG(t) : parseBing(t));
    };
    const lists = await Promise.all([run("ddg"), run("bing")]);
    if (!lists[0] && !lists[1]) return null;                      // neither engine answered
    const seen = new Set(), hits = [];
    for (const r of [].concat(...lists.map((l) => l || []))) {
      const host = hostOf(r.url);
      if (!host || SKIP_HOST.test(host) || seen.has(host)) continue;
      const blob = norm(r.title + " " + r.text);
      if (blob.includes(key) && MUSICY.test(r.title + " " + r.text)) { seen.add(host); hits.push({ host, title: r.title.slice(0, 70), url: r.url }); }
    }
    return { found: hits.length > 0, hits: hits.slice(0, 4) };
  }
  // ---------- synthetic-voice singers (Vocaloid and friends): the voice is software, the song is written by people ----------
  // The list of voicebanks is NOT written here: it is downloaded from VocaDB (the Vocaloid / UTAU / CeVIO / Synthesizer V / VOICEROID
  // database), most popular first, and refreshed every two weeks, so new voices appear by themselves.
  const VOCAL_KEY = "izuVocalList_v1", VOCAL_AT_KEY = "izuVocalListAt_v1", VOCAL_MS = 14 * 24 * 3600 * 1000;
  const VOCAL_TYPES = ["Vocaloid", "UTAU", "CeVIO", "SynthesizerV", "Voiceroid", "VoiSona", "NEUTRINO", "OtherVoiceSynthesizer"];
  // only until the first download finishes
  const VOCAL_SEED = ["hatsune miku", "初音ミク", "初音未来", "kagamine rin", "kagamine len", "megurine luka", "gumi", "kasane teto", "luo tianyi", "洛天依", "kaito", "meiko", "ia"];
  // Software words are categories, not voices, so they stay: they also mark "vocaloid" in a title or description.
  const VOCAL_WORDS = /vocaloid|ボカロ|ボーカロイド|\butau\b|\bcevio\b|voisona|voiceroid|voicevox|synthesizer\s*v\b|synthv\b|virtual\s*singer|虚拟歌手|虛擬歌手|虚拟歌姬|虛擬歌姬|歌声合成|歌聲合成|合成音声|バーチャルシンガー/i;
  let vocalSet = new Set(VOCAL_SEED.map(norm));
  try { const v = GM_getValue(VOCAL_KEY, []); if (v.length) vocalSet = new Set(v); } catch (e) {}
  async function loadVocal(force) {
    if (!force && vocalSet.size > 100 && Date.now() - GM_getValue(VOCAL_AT_KEY, 0) < VOCAL_MS) return;
    const got = new Set();
    for (const type of VOCAL_TYPES) {                       // one type at a time: an unknown type name then fails alone, not everything
      for (let start = 0; start < 400; start += 50) {      // the 400 most followed voicebanks of each type
        const t = await request("https://vocadb.net/api/artists?artistTypes=" + type + "&sort=FollowerCount&maxResults=50&start=" + start + "&fields=AdditionalNames&lang=English", "application/json", 20000);
        let j = null; try { j = t && JSON.parse(t); } catch (e) {}
        const items = j && j.items;
        if (!items || !items.length) break;
        for (const it of items) for (const n of [it.name, ...String(it.additionalNames || "").split(/\s*,\s*/)]) {
          const k = norm(n);
          if (k && k.length >= (CJK.test(k) ? 3 : 4)) got.add(k);
        }
        if (items.length < 50) break;
        await sleep(350);
      }
    }
    if (got.size < 150) return;                             // looks incomplete: keep the old copy
    vocalSet = got;
    try { GM_setValue(VOCAL_KEY, [...got]); GM_setValue(VOCAL_AT_KEY, Date.now()); } catch (e) {}
    console.log("[IZU] voicebank list loaded:", got.size);
  }
  loadVocal().catch(() => {});
  // names: artist credit + title (text that names the singer); words: also the description (software names only)
  const vocalOf = (names, words) => {
    const hay = " " + norm(names) + " ", flat = hay.replace(/\s+/g, "");
    const ctx = VOCAL_WORDS.test(String(names) + " " + String(words || ""));
    for (const k of vocalSet) {
      const hit = CJK.test(k) ? flat.includes(k.replace(/\s+/g, "")) : hay.includes(" " + k + " ");
      if (!hit) continue;
      if (!ctx && !CJK.test(k) && !k.includes(" ") && k.length < 8) continue;   // one short word (Meiko, Kaito, Rin, Luka...) is also a real name: needs a Vocaloid-type word

      if (humanSet.has(k) && !ctx) continue;                // a real artist shares this name: needs the context word
      return k;
    }
    const w = (String(names) + " " + String(words || "")).match(VOCAL_WORDS);
    return w ? w[0].toLowerCase() : "";
  };
  const VOICE_ENGINE_AI = /synthesizer\s*v\s*ai|cevio\s*ai|synthetic\s*(?:voice|vocals)/gi;     // names of voice software, not signs of AI-made music
  // ---------- the SONG TITLE: search the web for the song itself, not just the singer ----------
  // "Artist - Song", "Artist《Song》", "Song (feat. X) [Official Video]"  ->  "Song"
  function songOf(title, artist) {
    let t = String(title || "").normalize("NFKC");
    const q = t.match(/[《「『]([^》」』]{1,60})[》」』]/);
    const plain = t.replace(/[《「『][^》」』]*[》」』]/g, " ").replace(/\s+/g, " ").trim();
    const left = plain.split(/\s+[-–—|:~]\s+/).map((x) => x.trim()).filter((x) => x && !overlap(x, artist) && !splitArtists(artist).some((a) => overlap(x, a)));
    if (q && !(left.length && /\s[-–—|:~]\s/.test(plain))) return q[1].trim();            // "Artist《Song》": the brackets hold the song
    if (q) t = plain;                                                                          // "Artist - Song「tagline」": the brackets are a tagline
    const lead = leadName(plain);
    t = t.replace(/[\(\[（【][^\)\]）】]*[\)\]）】]/g, " ").replace(/\b(?:official|lyrics?|lyric video|music video|mv|audio|hd|4k|full version|cover)\b/gi, " ").replace(/\s+/g, " ").trim();
    const parts = t.split(/\s+[-–—|:~]\s+/).map((x) => x.trim()).filter(Boolean);
    if (parts.length > 1) {
      const rest = parts.filter((p) => !overlap(p, artist) && !splitArtists(artist).some((a) => overlap(p, a)) && !(lead && overlap(p, lead) && parts.length > 1 && p === parts[0]));
      if (rest.length) return rest.join(" ").slice(0, 60);
    }
    return (parts[0] || t).slice(0, 60);
  }
  // Searches "<song>" + the artist on DuckDuckGo and Bing, twice (a neutral query and one with AI words).
  // A result only counts when it names BOTH the song and the artist, so unrelated "AI" pages are ignored.
  // AI wording only counts when it sits NEXT TO the song or artist name (within ~150 characters),
  // so site boilerplate like "try our AI DJ" or a news box about AI music is ignored.
  const COVER_HOSTS = /(^|\.)(voice-models\.com|vocalize\.fm|weights\.gg|jammable\.com|voicify\.ai|covers\.ai|musicfy\.lol|kits\.ai|controlnet\.ai|aicovergen|ai-voice|voicemod|uberduck|fakeyou|topmediai|vocalremover|voice\.ai)/i;
  const SOCIAL_HOST = /(^|\.)(tiktok\.com|instagram\.com|facebook\.com|fb\.com|x\.com|twitter\.com|reddit\.com|threads\.net|pinterest\.com|weibo\.com|douyin\.com|xiaohongshu\.com|tumblr\.com)$/i;
  const AI_PLATFORM = /(^|\.)(suno\.com|suno\.ai|udio\.com|mureka\.ai|soundraw\.io|boomy\.com|aiva\.ai|riffusion\.com|beatoven\.ai|loudly\.com|musicfy\.lol|tunee\.ai)$/;
  function aiNear(text, keys) {
    let t = String(text || "").normalize("NFKC").replace(/\s+/g, " ");
    for (const re of NOT_AI) t = t.replace(re, " ");
    const re = new RegExp(AI_STRONG.source, "gi"); let m;
    while ((m = re.exec(t))) {
      if (/^\s*(?:generators?|tools?|makers?|apps?|platforms?|dj|playlists?|recommendations?|features?)\b/i.test(t.slice(m.index + m[0].length, m.index + m[0].length + 20))) continue;   // an ad for an AI tool, not a claim about this song
      const w = norm(t.slice(Math.max(0, m.index - 100), m.index + m[0].length + 100)).replace(/\s+/g, "");
      if (keys.some((k) => k && w.includes(k))) return t.slice(Math.max(0, m.index - 40), m.index + 70).trim();
      if (m.index === re.lastIndex) re.lastIndex++;
    }
    return "";
  }
  async function songCheck(title, artist, credited) {
    const sq = (x) => norm(x).replace(/\s+/g, "");           // "糯米 Nomi" and "糯米Nomi" must match
    const song = songOf(title, artist), sk = sq(song);
    // "赵景旭（Winky诗）" is the real name plus a stage name in brackets: pages use either one, so accept any of them
    const bare = (x) => cleanArtist(x).replace(/\s*[\(（][^\)）]*[\)）]/g, "").trim();
    const inner = (x) => { const m = cleanArtist(x).match(/[\(（]([^\)）]+)[\)）]/); return m ? m[1].trim() : ""; };
    const nameList = [artist, ...(credited || [])];
    const aks = [...new Set(nameList.flatMap((x) => [bare(x), inner(x), cleanArtist(x)]).map(sq).filter((k) => k.length >= (CJK.test(k) ? 2 : 3)))];
    if (sk.length < (CJK.test(sk) ? 2 : 3) || isMix(title)) return null;
    const artistQ = bare(artist) || cleanArtist(artist);
    const cjk = CJK.test(song + artistQ);
    const base = '"' + song + '" ' + (artistQ ? '"' + artistQ + '" ' : "");
    const queries = [base + (cjk ? "歌曲 歌词" : "song"), base + (cjk ? "AI 生成 AI歌曲" : "AI generated")];
    const run = async (eng, q) => {
      const url = eng === "ddg" ? "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(q) : "https://www.bing.com/search?q=" + encodeURIComponent(q);
      const t = await request(url, "text/html", 15000);
      return t ? (eng === "ddg" ? parseDDG(t) : parseBing(t)) : null;
    };
    const lists = await Promise.all([].concat(...queries.map((q) => [run("ddg", q), run("bing", q)])));
    if (lists.every((l) => !l)) return { song, answered: false, exists: [], ai: [] };
    const seenE = new Set(), seenA = new Set(), exists = [], ai = [];
    for (const r of [].concat(...lists.map((l) => l || []))) {
      const host = hostOf(r.url);
      if (!host || SKIP_HOST.test(host)) continue;
      const text = r.title + " " + r.text, blob = sq(text);
      if (!blob.includes(sk) || (aks.length && !aks.some((k) => blob.includes(k)))) continue;     // must name the song AND the artist (any spelling)
      const w = AI_PLATFORM.test(host) ? 'song page on an AI music site (' + host + ')' : SOCIAL_HOST.test(host) ? "" : aiNear(text, [sk, ...aks]);   // TikTok/Instagram text is hashtags and chatter
      if (w) { if (!seenA.has(host)) { seenA.add(host); ai.push({ host, title: r.title.slice(0, 70), why: w, platform: AI_PLATFORM.test(host) }); } }
      else if (!seenE.has(host)) { seenE.add(host); exists.push({ host, title: r.title.slice(0, 70) }); }
    }
    return { song, answered: true, exists: exists.slice(0, 4), ai: ai.slice(0, 4) };
  }
  // ---------- 15 more places that may know the name (each answers: found / not found / no answer) ----------
  // Most only show that the name EXISTS (a catalogue, a profile, a fan page). A few give a year, which can prove a human.
  const enc = encodeURIComponent;
  const rawJson = (t) => { if (!t) return null; try { return JSON.parse(String(t).replace(/^[\w$.]*\(/, "").replace(/\);?\s*$/, "")); } catch (e) { return null; } };
  const EXTRA = [
    { id: "qq", label: "QQ Music", run: async (n, key) => {
      const j = rawJson(await request("https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&p=1&n=6&t=9&w=" + enc(n), "application/json", 12000));
      const list = j && j.data && j.data.singer && j.data.singer.list; if (!list) return null;
      const m = list.find((x) => norm(x.singerName || x.name || "") === key);
      return m ? { found: true, note: (m.songNum || 0) + " songs, " + (m.albumNum || 0) + " albums" } : { found: false };
    } },
    { id: "kugou", label: "Kugou", run: async (n, key) => {
      const j = await get("http://mobilecdn.kugou.com/api/v3/search/singer?format=json&page=1&pagesize=6&keyword=" + enc(n));
      const list = j && j.data && j.data.info; if (!list) return null;
      const m = list.find((x) => norm(x.singername || "") === key);
      return m ? { found: true, note: (m.songcount || 0) + " songs, " + (m.fanscount || 0) + " fans" } : { found: false };
    } },
    { id: "lastfm", label: "Last.fm", run: async (n, key) => {
      const t = await request("https://www.last.fm/search/artists?q=" + enc(n), "text/html", 12000); if (!t) return null;
      const re = /href="\/music\/([^"?\/]+)"/g; let m;
      while ((m = re.exec(t))) { if (norm(decodeURIComponent(m[1].replace(/\+/g, " "))) === key) return { found: true, note: "artist page" }; }
      return { found: false };
    } },
    { id: "bandcamp", label: "Bandcamp", run: async (n, key) => {
      const t = await request("https://bandcamp.com/search?item_type=b&q=" + enc(n), "text/html", 12000); if (!t) return null;
      const re = /class="heading"[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/g; let m;
      while ((m = re.exec(t))) { if (norm(stripHtml(m[1])) === key) return { found: true, note: "band page" }; }
      return { found: false };
    } },
    { id: "genius", label: "Genius", run: async (n, key) => {
      const j = await get("https://genius.com/api/search/multi?q=" + enc(n));
      const secs = j && j.response && j.response.sections; if (!secs) return null;
      for (const sec of secs) for (const h of sec.hits || []) {
        const r = h.result || {};
        if (norm(r.name || "") === key || norm((r.primary_artist && r.primary_artist.name) || "") === key) return { found: true, note: "lyrics page" + (r.title ? ": " + r.title : "") };
      }
      return { found: false };
    } },
    { id: "vocadb", label: "VocaDB", run: async (n, key) => {
      const j = await get("https://vocadb.net/api/artists?maxResults=5&lang=Default&query=" + enc(n));
      if (!j || !j.items) return null;
      const m = j.items.find((x) => norm(x.name || "") === key || (x.additionalNames && norm(x.additionalNames) === key));
      return m ? { found: true, note: (m.artistType || "artist") + (m.releaseDate ? ", debut " + yearOf(m.releaseDate) : ""), year: yearOf(m.releaseDate) } : { found: false };
    } },
    { id: "moegirl", label: "Moegirl wiki", run: async (n, key) => {
      const j = await get("https://zh.moegirl.org.cn/api.php?action=query&list=search&format=json&origin=*&srlimit=3&srsearch=" + enc(n));
      const list = j && j.query && j.query.search; if (!list) return null;
      const m = list.find((x) => norm(x.title || "") === key && MUSIC.test(toSimp(stripHtml(x.snippet || "")) + " " + (x.snippet || "")));
      return m ? { found: true, note: "wiki page" } : { found: false };
    } },
    { id: "ytch", label: "YouTube artist channel", run: async (n, key, cid) => {
      const t = await request("https://www.youtube.com/results?sp=EgIQAg%253D%253D&search_query=" + enc(n), "text/html", 15000); if (!t) return null;
      for (const seg of t.split('"channelRenderer":').slice(1, 8)) {
        const id = (seg.match(/"channelId":"([^"]+)"/) || [])[1];
        const title = (seg.match(/"title":\{"simpleText":"([^"]+)"/) || [])[1];
        if (!title || id === cid || norm(title) !== key) continue;
        const subs = (seg.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/) || [])[1] || "";
        return { found: true, note: (/OFFICIAL_ARTIST_BADGE/.test(seg.slice(0, 4000)) ? "official artist channel, " : "channel, ") + subs };
      }
      return { found: false };
    } },
    { id: "wikisearch", label: "Wikipedia text search", run: async (n, key) => {
      const langs = new Set(["en"]); for (const [re, ls] of WIKI_SCRIPTS) if (re.test(n)) ls.forEach((l) => langs.add(l));
      let answered = false, hit = "";
      await Promise.all([...langs].slice(0, 4).map(async (lang) => {
        const j = await get("https://" + lang + ".wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=3&srsearch=" + enc('"' + n + '"'));
        const list = j && j.query && j.query.search; if (!list) return; answered = true;
        for (const x of list) if (!hit && norm(stripHtml(x.snippet || "") + " " + x.title).includes(key) && MUSIC.test(stripHtml(x.snippet || ""))) hit = lang + ".wikipedia: " + x.title;
      }));
      return hit ? { found: true, note: hit } : (answered ? { found: false } : null);
    } },
    { id: "bili", label: "Bilibili", run: async (n, key) => {
      const j = await get("https://api.bilibili.com/x/web-interface/search/type?search_type=bili_user&keyword=" + enc(n));
      const list = j && j.data && j.data.result; if (!list) return null;
      const m = list.find((x) => norm(stripHtml(x.uname || "")) === key);
      return m ? { found: true, note: (m.fans || 0) + " followers" + (m.official_verify && m.official_verify.desc ? ", verified: " + m.official_verify.desc : "") } : { found: false };
    } },
    { id: "discogs", label: "Discogs", run: async (n, key) => {
      const t = await request("https://www.discogs.com/search/?type=artist&q=" + enc(n), "text/html", 15000); if (!t) return null;
      const re = /href="\/artist\/\d+-[^"]*"[^>]*>([\s\S]*?)<\/a>/g; let m;
      while ((m = re.exec(t))) { if (norm(stripHtml(m[1])) === key) return { found: true, note: "artist page" }; }
      return { found: false };
    } },
    { id: "saavn", label: "JioSaavn", run: async (n, key) => {
      const j = await get("https://www.jiosaavn.com/api.php?__call=autocomplete.get&_format=json&_marker=0&ctx=web6dot0&query=" + enc(n));
      const list = j && j.artists && j.artists.data; if (!list) return null;
      return list.some((x) => norm(x.title || "") === key) ? { found: true, note: "artist page" } : { found: false };
    } },
    { id: "lrclib", label: "LRCLIB (lyrics database)", run: async (n, key) => {
      const j = await get("https://lrclib.net/api/search?artist_name=" + enc(n));
      if (!Array.isArray(j)) return null;
      const c = j.filter((x) => norm(x.artistName || "") === key).length;
      return c ? { found: true, note: c + " synced lyric tracks" } : { found: false };
    } },
    // ---- 10 more catalogues (each fails quietly if a site changes or blocks: it then shows under "No answer") ----
    { id: "audius", label: "Audius", run: async (n, key) => {
      const j = await get("https://api.audius.co/v1/users/search?app_name=ytm_izu&query=" + enc(n));
      const list = j && j.data; if (!Array.isArray(list)) return null;
      const m = list.find((x) => norm(x.name || "") === key);
      return m ? { found: true, note: (m.follower_count || 0) + " followers, " + (m.track_count || 0) + " tracks" } : { found: false };
    } },
    { id: "mixcloud", label: "Mixcloud", run: async (n, key) => {
      const j = await get("https://api.mixcloud.com/search/?type=user&q=" + enc(n));
      const list = j && j.data; if (!Array.isArray(list)) return null;
      return list.some((x) => norm(x.name || x.username || "") === key) ? { found: true, note: "profile" } : { found: false };
    } },
    { id: "lyricsovh", label: "Lyrics.ovh", run: async (n, key) => {
      const j = await get("https://api.lyrics.ovh/suggest/" + enc(n));
      const list = j && j.data; if (!Array.isArray(list)) return null;
      const c = list.filter((x) => norm(x.artist && x.artist.name || "") === key).length;
      return c ? { found: true, note: c + " songs with lyrics" } : { found: false };
    } },
    { id: "jamendo", label: "Jamendo", run: async (n, key) => {
      const j = await get("https://api.jamendo.com/v3.0/artists/?client_id=709fa152&format=json&limit=5&name=" + enc(n));
      const list = j && j.results; if (!Array.isArray(list)) return null;
      const m = list.find((x) => norm(x.name || "") === key);
      return m ? { found: true, note: "joined " + String(m.joindate || "").slice(0, 4) } : { found: false };
    } },
    { id: "shs", label: "SecondHandSongs (covers)", run: async (n, key) => {
      const j = await get("https://api.secondhandsongs.com/search/performer?format=json&pageSize=5&commonName=" + enc(n));
      const list = j && j.resultPage; if (!Array.isArray(list)) return null;
      return list.some((x) => norm(x.commonName || "") === key) ? { found: true, note: "performer entry" } : { found: false };
    } },
    { id: "kuwo", label: "Kuwo", run: async (n, key) => {
      const t = await request("https://search.kuwo.cn/r.s?client=kt&ft=artist&rformat=json&encoding=utf8&pn=0&rn=5&all=" + enc(n), "application/json", 12000);
      let j = null; try { j = t && JSON.parse(t.replace(/'/g, '"')); } catch (e) {}
      const list = j && j.abslist; if (!Array.isArray(list)) return t ? { found: false } : null;
      const m = list.find((x) => norm(x.ARTIST || x.NAME || "") === key);
      return m ? { found: true, note: (m.SONGNUM || 0) + " songs" } : { found: false };
    } },
    { id: "melon", label: "Melon", run: async (n, key) => {
      const j = await get("https://www.melon.com/search/keyword/index.json?query=" + enc(n));
      const list = j && (j.ARTISTCONTENTS || j.artistcontents); if (!Array.isArray(list)) return j ? { found: false } : null;
      return list.some((x) => norm(x.ARTISTNAME || x.artistName || "") === key) ? { found: true, note: "artist page" } : { found: false };
    } },
    { id: "vibe", label: "Naver VIBE", run: async (n, key) => {
      const j = await get("https://apis.naver.com/vibeWeb/musicapiweb/v4/searchall?query=" + enc(n));
      const list = j && j.response && j.response.result && j.response.result.artistResult && j.response.result.artistResult.artists; if (!Array.isArray(list)) return j ? { found: false } : null;
      return list.some((x) => norm(x.artistName || x.name || "") === key) ? { found: true, note: "artist page" } : { found: false };
    } },
  ];
  async function extraCheck(name, channelId) {
    const key = norm(name);
    if (key.length < 2) return null;
    const out = await Promise.all(EXTRA.map(async (src) => {
      try {
        const r = await Promise.race([src.run(name, key, channelId), sleep(16000).then(() => null)]);
        return r ? Object.assign({ id: src.id, label: src.label }, r) : null;
      } catch (e) { return null; }
    }));
    const answered = out.filter(Boolean);
    return { asked: EXTRA.length, answered: answered.length, found: answered.filter((x) => x.found), all: out };
  }
  // pasted Suno / Udio lyrics usually carry section tags such as [Verse 1] [Chorus]
  const sunoTags = (t) => (String(t || "").match(/\[(?:verse|chorus|bridge|outro|intro|pre-?chorus|hook|drop|instrumental)[^\]\n]{0,14}\]/gi) || []).length;

  // The artist field is often just the uploader ("ORT Music"); the real artist is in the title
  // ("李安然 - 一曲相思", "李安然《一曲相思》"). Pull those names out so they get checked too.
  // collaborators: "ft. X", "feat. X", "featuring X", "w/ X", "with X", "cover by X", "x X", "× X", "vs X"
  const COLLAB = /(?:\bfeat(?:uring)?\.?|\bft\.?|\bw\/|\bwith\b|\bcover(?:ed)?\s+by|\bvs\.?|\bx\b|×|＆|&|翻唱|合唱|feat|ft)\s*[:：]?\s*@?([^\s|\-–—【\[()（《「『»][^|\-–—【\]\[()（）《》「」『』,，、]{0,38})/gi;
  function collabNames(title, skip) {
    const t = String(title || "").normalize("NFKC"), out = [];
    const skipSet = new Set((skip || []).map(norm));
    let m;
    COLLAB.lastIndex = 0;
    while ((m = COLLAB.exec(t))) {
      for (const p of splitArtists(m[1].replace(/@/g, " "))) {
        const q = p.replace(/^@/, "").trim();
        if (norm(q).length >= 2 && !skipSet.has(norm(q)) && !out.includes(q)) out.push(q);
      }
    }
    return out.slice(0, 3);
  }
  // words that are tags on a video title, not people: "(Song)", "(Official MV)", "cover", "ver."
  const GENERIC_TAG = /^(?:song|songs|music|official|video|audio|lyrics?|lyric|mv|pv|cover|covers|remix|ver|version|ost|live|instrumental|vocaloid|ft|feat|original|full|hd|4k|karaoke|english|sub|subs|eng|romaji|trailer|theme|opening|ending|single|album|track|demo|new|the|a|an|of|and|by|with|from|official video|music video|lyric video|official audio|full song|full version|short|shorts|teaser|mix|ai|vocal|vocals|歌|歌曲|原创|原創|翻唱|官方|完整版|字幕|纯音乐|純音樂|中文|日文|英文)$/i;
  function titleNames(title, skip, track) {
    const t = String(title || "").normalize("NFKC");
    const extra = collabNames(title, skip);
    if (!/\s[-–—|:~]\s|[《「『【\[(（]/.test(t)) return extra;
    const parts = t.split(/\s+[-–—|:~]\s+|\s*[《「『【\[(（]/).map((x) => cleanArtist(x.replace(/[》」』】\])）]/g, " "))).filter(Boolean);
    const skipSet = new Set(skip.map(norm));
    const out = [];
    for (const raw of parts.slice(0, 2)) {
      for (const p0 of splitArtists(raw)) {
        const p = p0.replace(/^(?:cover(?:ed)?\s+by|翻唱)\s*[:：]?\s*/i, "").replace(/^@/, "").trim();
        if (norm(p).length >= 2 && p.length <= 40 && !skipSet.has(norm(p)) && !out.includes(p) && !GENERIC_TAG.test(norm(p)) && !(track && norm(p) === norm(track))) out.push(p);   // not a tag word, not the song's own title
      }
    }
    for (const e of extra) if (!out.includes(e) && !GENERIC_TAG.test(norm(e)) && !(track && norm(e) === norm(track))) out.splice(1, 0, e);   // collaborators right after the lead name
    return out.slice(0, 5);
  }

  // ---------- verdict ----------
  // strong AI signs -> "ai" | proof for the credited artist -> "human" | proof only for a name in the title -> "named"
  // | 2+ weak AI signs -> "likely" | else "guess"
  async function aiLookup(artist, video, found) {
    const released = (found && found.year) || 0;
    const name = cleanArtist(artist);
    const searchable = norm(name).length >= 2;    // 2, so Chinese names such as 程今 are not skipped
    // "Uratanuki and Mafumafu" is two people: look up the whole credit AND each person
    // "吳子健REmi" is one stage name written as a real name + a handle: check the whole thing and each half
    const mixed = (n) => { const m = String(n).match(/^([㐀-鿿]{2,6})\s*([A-Za-z][A-Za-z0-9._]{1,19})$/) || String(n).match(/^([A-Za-z][A-Za-z0-9._]{1,19})\s*([㐀-鿿]{2,6})$/); return m ? [n, m[1], m[2]] : [n]; };
    const fold = (n) => n.replace(/Λ/g, "A").replace(/Ʌ/g, "V");     // stylised "ΛTLΛNTIX": search it as written AND as ATLANTIX
    const withSimp = (list) => list.flatMap(mixed).flatMap((n) => (toSimp(n) !== n ? [n, toSimp(n)] : [n])).flatMap((n) => (fold(n) !== n ? [n, fold(n)] : [n]));   // all spellings
    const credited = withSimp([name, ...splitArtists(artist).filter((p) => p !== name)].slice(0, 3));
    const tn = isMix(video.title) ? [] : relayInfo(artist, video.title).on ? [leadName(video.title), ...collabNames(video.title, credited)].filter((x, i, a) => x && a.indexOf(x) === i) : titleNames(video.title, credited, video.track);   // a re-upload: the first name is the singer, the rest is the song
    const names = [...credited, ...withSimp(tn)].slice(0, 8);
    const creditedSet = new Set(credited.map(norm));
    const firstHit = async (fn, ok, list) => {    // ask each name in turn; null = nobody answered
      list = list || names;
      let answered = false;
      for (let i = 0; i < list.length; i++) {
        if (i && fn.slow) await sleep(1100);      // MusicBrainz allows about one request a second
        const r = await fn(list[i]);
        if (r) { answered = true; if (ok(r)) return Object.assign({ name: list[i] }, r); }
      }
      return answered ? { none: true } : null;
    };
    const wikiFn = (n) => wikiCheck(n);
    const mbFn = (n) => mbCheck(n); mbFn.slow = true;
    const wdFn = (n) => wikidataCheck(n);
    const dzFn = (n) => deezerCheck(n);
    // on a re-upload the uploader ("Mandopop ... mix", "ORT Music") is a channel, not the singer: do not judge the singer by its Deezer page
    const upl = relayInfo(artist, video.title).on ? names.filter((x) => !creditedSet.has(norm(x))) : names;
    const han = upl.filter((x) => /[㐀-鿿]/.test(x));
    const [wp, ch, wk, mb, wd, ap, dz, ne, bk, sg] = await Promise.all([
      video.id ? watchCheck(video.id) : null,
      video.channelId ? channelCheck(video.channelId) : null,
      searchable ? firstHit(wikiFn, (r) => r.found) : null,
      searchable ? firstHit(mbFn, (r) => r.since) : null,
      searchable ? firstHit(wdFn, (r) => r.found) : null,
      searchable ? appleArtist(upl, found, artist + " " + video.title) : null,
      searchable ? firstHit(dzFn, (r) => r.hit && r.albums >= 25 && r.fans < 1000, upl) : null,
      searchable && han.length ? firstHit((n) => neteaseCheck(n), (r) => r.found, han) : null,
      searchable && han.length ? firstHit((n) => baikeCheck(n), (r) => r.found, han) : null,
      songCheck(video.title, artist, credited).catch(() => null),
    ]);
    // AI pages about a song are often about AI COVERS of a real song (voice-model sites, "AI voice" remakes). That says nothing about the
    // original recording, so: such sites never count, and nothing counts at all when this recording is from before AI music (2023).
    if (sg && sg.ai.length) {
      const isCover = (x) => COVER_HOSTS.test(x.host) || /\b(?:voice\s*models?|ai\s*cover|ai\s*voice|rvc|so-?vits|covers?\b)/i.test(x.title + " " + x.why);
      const oldSong = (released && released < HUMAN_BEFORE) || (video.uploaded && video.uploaded < HUMAN_BEFORE);
      const cov = sg.ai.filter((x) => oldSong || isCover(x));
      if (cov.length) { sg.ignored = (oldSong ? "this recording is from before AI music, so " : "") + "AI wording only on " + cov.map((x) => x.host).slice(0, 3).join(", ") + (oldSong ? "" : " (AI covers / voice models of the song)") + ": not counted"; sg.ai = sg.ai.filter((x) => !cov.includes(x)); }
    }
    if (!wp && !ch && !wk && !mb && !wd && !ap && !dz && !ne && !bk && !sg && !video.text) return null;
    const uploaded = video.uploaded || (wp && wp.uploaded) || 0;
    const oldUpload = uploaded && uploaded < HUMAN_BEFORE;
    let vocal = vocalOf([artist, video.title, names.join(' ')].join(' '), video.text);
    // a human cover ("歌ってみた" = "I tried singing it", utaite) of a Vocaloid song: the singer is a person, even if the original used Miku. Only an artist credit that IS a synthetic voice stays tagged.
    if (vocal && /歌ってみた|唄ってみた|うたってみた|歌わせていただ|歌ってみました|utattemita|\butaite\b|翻唱|covered?\s+by|cover\s+by|\bcover\b/i.test(String(video.title || "") + " " + String(video.text || "").slice(0, 600)) && !vocalOf(artist, "")) vocal = "";
    const vidHit = aiWording(vocal ? String(video.text || '').replace(VOICE_ENGINE_AI, ' ') : video.text);
    const tags = sunoTags(video.text);

    const evidence = [];
    if (wp && wp.hit) evidence.push("YouTube's \"How this was made\" disclosure");
    if (!oldUpload) {                              // text hints are ignored for old uploads
      if (vidHit) evidence.push('video details: "' + vidHit + '"');
      if (ch && ch.hit) evidence.push('channel description: "' + ch.hit + '"');
    }
    if (sg && (sg.ai.length >= 2 || sg.ai.some((x) => x.platform))) evidence.push('web pages about the song "' + sg.song + '" say AI: ' + sg.ai.slice(0, 3).map((x) => x.host + ' ("' + x.why.slice(0, 50) + '")').join("; "));
    const human = [], named = [], proven = [];
    let solid = false;                             // proof about the credited artist itself (safe to remember)
    const proof = (r, text) => {
      if (creditedSet.has(norm(r.name))) { human.push(text); solid = true; } else { named.push(text); proven.push(r.name); }
    };
    if (oldUpload) human.push("uploaded in " + uploaded);
    if (released && released < HUMAN_BEFORE) human.push("released in " + released);
    if (ap && ap.first && ap.first < HUMAN_BEFORE) proof(ap, "Apple Music: " + ap.name + " first released in " + ap.first);
    if (mb && mb.since) proof(mb, "MusicBrainz has " + mb.name + (mb.kind === "Person" ? " (born " : mb.kind === "Group" ? " (formed " : " (listed from ") + mb.since + ")");
    if (wk && wk.found) proof(wk, wk.lang + ".wikipedia has a musician article on " + wk.name);
    if (ne && ne.found && ne.first < HUMAN_BEFORE) proof(ne, "NetEase Music: " + ne.name + " first released in " + ne.first);
    if (bk && bk.found) proof(bk, "Baidu Baike has a musician entry on " + bk.name);
    const hl = humanHit(names);
    if (hl) proof(hl, "Verified-human list: " + hl.name);
    if (wd && wd.found) proof(wd, "Wikidata: " + wd.name + " is \"" + wd.desc + "\"");

    const weak = [];                               // not proof alone: two of them make it "likely AI"
    if (ap && ap.recent >= 30) weak.push("Apple Music: " + ap.recent + " new songs in the last 12 months (not counting versions or instrumentals)");
    if (ne && ne.found && ne.recent >= 30) weak.push("NetEase Music: " + ne.recent + " new albums in the last 12 months (not counting versions)");
    if (dz && dz.albums) weak.push("Deezer: " + dz.name + " has " + dz.albums + " albums but only " + dz.fans + " fans");
    if (dz && dz.albums >= 100 && dz.fans < 2000) weak.push("100+ albums is far more than a real artist usually puts out in a few years");
    if (sg && sg.ai.length === 1 && !sg.ai[0].platform) weak.push('a web page about the song "' + sg.song + '" mentions AI: ' + sg.ai[0].host + ' ("' + sg.ai[0].why.slice(0, 50) + '")');
    if (tags >= 3 && uploaded >= 2023) weak.push("description has Suno-style lyric tags like [Verse]/[Chorus]");

    let verdict = evidence.length ? "ai" : human.length ? "human" : named.length ? "named" : weak.length >= 2 ? "likely" : "guess";
    const newAct = ap && ap.name && ap.first >= HUMAN_BEFORE ? { name: ap.name, first: ap.first, recent: ap.recent, on: "Apple Music" }
      : ne && ne.found && ne.first >= HUMAN_BEFORE ? { name: ne.name, first: ne.first, recent: ne.recent, on: "NetEase Music" } : null;

    // EVERY source is asked for every song, whether or not an earlier one already found something
    const agg = new Map();                          // extra source id -> { label, status: found | none | noanswer, note }
    for (const src of EXTRA) agg.set(src.id, { label: src.label, status: "noanswer", note: "" });
    const webHits = []; let webSeen = false, yrProof = null;
    if (searchable && !isMix(video.title)) {
      for (const nm of upl.slice(0, 3)) {
        const [w, ex] = await Promise.all([webCheck(nm), extraCheck(nm, video.channelId)]);
        if (w) { webSeen = true; for (const h of w.hits) if (!webHits.some((x) => x.host === h.host)) webHits.push({ host: h.host, title: h.title }); }
        for (const r of (ex && ex.all) || []) {
          if (!r) continue;
          const a = agg.get(r.id);
          if (r.found) {
            if (a.status !== "found") { a.status = "found"; a.note = r.note + (upl.length > 1 ? " [" + nm + "]" : ""); }
            if (r.year && r.year < HUMAN_BEFORE && !yrProof) yrProof = { nm, label: r.label, year: r.year };
          } else if (a.status === "noanswer") a.status = "none";
        }
        await sleep(500);
      }
      if (yrProof) {
        proof({ name: yrProof.nm }, yrProof.label + ": " + yrProof.nm + " dates from " + yrProof.year);
        verdict = evidence.length ? "ai" : human.length ? "human" : named.length ? "named" : weak.length >= 2 ? "likely" : "guess";
      }
    }
    // ---- release-flood check: several catalogues that independently show a huge back catalogue ----
    // A real artist's name can match a Wikipedia/Baike page by accident (羊羊 is just "sheep"), but 200 albums and 700 songs on
    // two different services with almost no fans is what mass-uploaded music looks like.
    const flood = [];
    if (dz && dz.albums >= 100 && dz.fans < 2000) flood.push("Deezer: " + dz.albums + " albums, " + dz.fans + " fans");
    const qqN = (agg.get("qq").note || "").match(/(\d+) songs, (\d+) albums/);
    if (agg.get("qq").status === "found" && qqN && +qqN[2] >= 100) { flood.push("QQ Music: " + qqN[1] + " songs, " + qqN[2] + " albums"); weak.push("QQ Music: " + qqN[1] + " songs and " + qqN[2] + " albums (a huge catalogue)"); }
    const kgN = (agg.get("kugou").note || "").match(/(\d+) songs, (\d+) fans/);
    if (agg.get("kugou").status === "found" && kgN && +kgN[1] >= 500 && +kgN[2] < 2000) { flood.push("Kugou: " + kgN[1] + " songs, " + kgN[2] + " fans"); weak.push("Kugou: " + kgN[1] + " songs but only " + kgN[2] + " fans"); }
    if (ne && ne.found && ne.total >= 100) { flood.push("NetEase: " + ne.total + " albums"); weak.push("NetEase Music: " + ne.total + " albums"); }
    // proof that cannot be a name mix-up: this very recording is from before AI music, or MusicBrainz has a dated entry
    // an enormous catalogue (1000+ songs / 300+ albums on one service) is not cleared by one pre-AI-era recording: only a dated MusicBrainz entry clears it
    const hugeFlood = (qqN && (+qqN[1] >= 1000 || +qqN[2] >= 300)) || (dz && dz.albums >= 300 && dz.fans < 2000) || (kgN && +kgN[1] >= 1000 && +kgN[2] < 2000) || (ne && ne.found && ne.total >= 300);
    const strongHuman = !!((mb && mb.since) || (!(hugeFlood && flood.length >= 2) && (oldUpload || (released && released < HUMAN_BEFORE))));
    if (flood.length >= 2 && !strongHuman && verdict !== "ai") {
      named.push(...human.splice(0)); solid = false;                    // name-only proofs no longer count as proof about THIS artist
      verdict = weak.length >= 2 ? "likely" : named.length ? "named" : "guess";
    }
    // ---- scene presence: places run by people, where mass-uploaded AI music rarely turns up ----
    // (Discogs and Genius pages, Bandcamp, Last.fm, small-artist sites). Spotify/Apple do not count: anyone can upload there.
    const COMM = ["discogs", "genius", "bandcamp", "lastfm", "mixcloud", "audius", "shs", "jamendo"];
    const community = COMM.filter((id) => agg.get(id) && agg.get(id).status === "found").length
      + (sg && sg.exists.some((x) => /bandcamp\.com|genius\.com|discogs\.com/.test(x.host)) ? 1 : 0);
    // A new artist (2023 or later) cannot be proven by history, but being present in 4+ human-run places with no AI sign at all is real evidence.
    const commNames = COMM.filter((id) => agg.get(id) && agg.get(id).status === "found").map((id) => agg.get(id).label);
    if (community >= 4 && flood.length < 2 && !weak.length && !human.length && verdict !== "ai" && verdict !== "likely") {
      human.push("Present in " + community + " human-run places with no AI sign: " + (commNames.concat(sg ? sg.exists.map((x) => x.host).filter((h) => /bandcamp|genius|discogs/.test(h)) : [])).slice(0, 5).join(", "));
      verdict = "human"; solid = false;                                    // not remembered as "confirmed": a young artist can still change
    }
    const extraFound = [...agg.values()].filter((a) => a.status === "found");
    const hits = [...webHits, ...extraFound.map((a) => ({ host: a.label, title: a.note }))];
    const web = hits.length ? { name: upl[0], hits: hits.slice(0, 12), total: hits.length } : null;
    const webAnswered = webSeen, extraAsked = EXTRA.length, extraAnswered = [...agg.values()].filter((a) => a.status !== "noanswer").length;

    // the report: one line per source, found or not
    const L = (st, label, note) => ({ st, label, note });
    const lh = listHit(artist, video.channelId);
    const rep = [
      L(wp ? (wp.hit ? "found" : "none") : "na", "YouTube AI disclosure", wp ? (wp.hit ? "AI disclosure" : "none") : "no answer"),
      L(video.text ? (vidHit ? "found" : "none") : "na", "Video details (AI wording)", video.text ? (vidHit ? "AI wording" : "none") : "unavailable"),
      L(ch ? (ch.hit ? "found" : "none") : "na", "Channel description (AI wording)", ch ? (ch.hit ? "AI wording" : "none") : "no answer"),
      L(lh ? "found" : "none", "Community AI-channel list", lh ? "listed, score " + lh.score + (lh.disc ? ", channel says AI" : "") : "not listed"),
      L(hl ? "found" : (humanSet.size ? "none" : "na"), "Verified-human list", hl ? hl.name : (humanSet.size ? "not on the list (" + humanSet.size + " names)" : "list not loaded yet")),
      L(wp ? (wp.oac ? "found" : "none") : "na", "YouTube artist badge", wp ? (wp.oac ? "music-note badge on the channel" : "no badge") : "no answer"),
      L(wk ? (wk.found ? "found" : "none") : "na", "Wikipedia (all languages)", wk ? (wk.found ? wk.lang + ": " + wk.name : "no article") : "no answer"),
      L(wd ? (wd.found ? "found" : "none") : "na", "Wikidata", wd ? (wd.found ? wd.name : "nothing") : "no answer"),
      L(mb ? (mb.since ? "found" : "none") : "na", "MusicBrainz", mb ? (mb.since ? "entry from " + mb.since + (mb.kind === "Person" ? " (birth year)" : "") : "nothing before " + HUMAN_BEFORE) : "no answer"),
      L(ap ? "found" : "none", "Apple Music", ap ? (ap.name || "?") + " first " + ap.first + ", " + ap.recent + " new songs in 12 months (" + ap.recentAll + " with versions)" : "not found"),
      L(han.length ? (ne && ne.found ? "found" : ne ? "none" : "na") : "na", "NetEase Music", han.length ? (ne && ne.found ? ne.name + " first " + ne.first + ", " + ne.total + " albums" : ne ? "nothing" : "no answer") : "not used (not a Chinese name)"),
      L(han.length ? (bk && bk.found ? "found" : bk ? "none" : "na") : "na", "Baidu Baike", han.length ? (bk && bk.found ? "musician entry on " + bk.name : bk ? "nothing" : "no answer") : "not used (not a Chinese name)"),
      L(dz ? (dz.albums ? "found" : "none") : "na", "Deezer", dz ? (dz.albums ? dz.name + ": " + dz.albums + " albums, " + dz.fans + " fans" : "nothing unusual") : "no answer"),
      L(sg ? (sg.answered ? (sg.ai.length || sg.exists.length ? "found" : "none") : "na") : "na", "Song title web search", sg ? (sg.answered ? (sg.ai.length ? "AI wording on " + sg.ai.map((x) => x.host).join(", ") : sg.exists.length ? "no AI wording; song found on " + sg.exists.map((x) => x.host).slice(0, 3).join(", ") : "no AI wording, no page about the song") : "no answer") : "not searched"),
      L(webSeen ? (webHits.length ? "found" : "none") : "na", "Web search (DuckDuckGo + Bing)", webSeen ? (webHits.length ? webHits.length + " page(s): " + webHits.slice(0, 3).map((h) => h.host).join(", ") : "no page about the name") : "no answer"),
      ...(sg && sg.ignored ? [L("none", "AI pages about the song", sg.ignored)] : []),
      ...[...agg.values()].map((a) => L(a.status, a.label, a.status === "found" ? a.note : a.status === "none" ? "nothing" : "no answer")),
    ];
    const reupOn = relayInfo(artist, video.title).on;
    const nameLine = reupOn ? "Uploader (re-upload channel, not the artist): " + credited.join(", ") + "  ·  Original artist (from the title): " + names.slice(credited.length).join(", ") : "Channel / credit (can't be faked): " + credited.join(", ") + (names.length > credited.length ? "  ·  From the title (anyone can type these): " + names.slice(credited.length).join(", ") : "");
    let info = nameLine + (sg ? "\nSong searched: " + sg.song : "") + "\n✓ found something · ✗ looked, nothing · – no answer or not used\n" + rep.map((r) => (r.st === "found" ? "✓ " : r.st === "none" ? "✗ " : "– ") + r.label + (r.note ? ": " + r.note : "")).join("\n");
    console.log("[IZU] AI check ->", info);
    const traced = !!(wk && wd);                   // Wikipedia and Wikidata both answered, and neither knows the artist
    return { verdict, evidence, human, named, proven, weak, info, solid, newAct, traced, web, webAnswered, extraAsked, extraAnswered, report: rep, pages: webHits.slice(0, 12), names: names.slice(0, 8), nameLine, reup: reupOn, fame: [wk && wk.found, wd && wd.found, mb && mb.since, bk && bk.found].filter(Boolean).length + (mb && mb.kind === "Person" && mb.since ? 1 : 0), foundN: rep.filter((r) => r.st === "found").length, song: sg ? sg.song : "", songHits: sg ? sg.exists.length : 0, community, flood: flood.length, strongHuman, vocal, first: (ap && ap.first) || 0, songYear: released || uploaded || 0, oac: !!(wp && wp.oac), partial: !(sg && sg.answered) || !webSeen || !wp };
  }

  // ---------- publish the year ----------
  let lastKey = "";
  function publish(key, res) {
    document.documentElement.setAttribute(ATTR, JSON.stringify({ key, year: res ? res.year : 0, src: res ? res.src : "" }));
  }
  const nowKey = () => {
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    return md && md.title ? (() => { const ar = String(md.artist || "").replace(/\s*[\u00b7\u2022]\s*IZU:OAS.*$/, ""); return { key: md.title + "|" + ar, title: md.title, artist: ar }; })() : null;   // the phone script may add "· IZU:OAS 62" to the artist for the lock screen: not part of the name
  };
  async function tick() {
    const n = nowKey();
    if (!n || n.key === lastKey) return;
    lastKey = n.key;
    if (n.key in cache) { publish(n.key, cache[n.key]); return; }
    publish(n.key, null);
    const res = await lookup(n.title, cleanArtist(n.artist));
    cache[n.key] = res || 0; store(CACHE_KEY, cache);
    if (lastKey === n.key) publish(n.key, res);
  }
  setInterval(() => { tick().catch(() => {}); }, 1200);

  // ---------- AI check driver ----------
  let aiState = { key: "", status: "pending" };
  let curRelay = null, panelMore = false;
  let busy = false, since = 0, retryAt = 0;
  const thinTries = {};
  let thinAt = 0;
  // What the shared sheet knows about the song that is playing (the sheet script publishes it): the average score and how many checks made it.
  // the note of the other script (a label in the song's own data, or what the screen says): shown with the score, never mixed into it
  const flagOf = (n) => { try { const x = JSON.parse(document.documentElement.getAttribute("data-izu-flag") || "null"); const tk = (k) => String(k).split("|")[0].toLowerCase().replace(/[\s\u3000]+/g, ""); return x && n && tk(x.key) === tk(n.key) ? x : null; } catch (e) { return null; } };
  const sheetOf = (n) => { try { const x = JSON.parse(document.documentElement.getAttribute("data-izu-sheet") || "null"); return x && n && x.key === n.key && x.n >= 1 ? x : null; } catch (e) { return null; } };
  const sheetAgrees = (n, v) => { const x = sheetOf(n); return !!x && x.n >= 2 && typeof v === "number" && Math.abs(x.v - v) <= 15; };   // two or more earlier checks that land close to ours: a second opinion
  const isThin = (r) => !!r && (r.partial || (r.report || []).filter((x) => x.st === "na").length >= 3);
  // throw away the remembered result of the playing song and run the whole check again
  function recheck() {
    const n = nowKey(); if (!n) return;
    const v = videoNow(); delete aiCache[v.id || n.key]; delete aiCache["k:" + n.key]; delete aiCache[n.key]; store(AI_CACHE_KEY, aiCache);
    delete thinTries[n.key]; aiState = { key: "", status: "pending" }; retryAt = 0; panelSig = ""; if (lastJudge) updateBadge();
  }
  async function aiTick() {
    const n = nowKey();
    if (!n || busy) return;
    if (aiState.key !== n.key) { aiState = { key: n.key, status: "pending" }; since = Date.now(); retryAt = 0; }
    let redo = false;
    if (aiState.status === "done") {          // many sources did not answer (network hiccup / rate limit): ask again later, quietly, up to 3 times
      if (!(thinAt && Date.now() >= thinAt && (thinTries[n.key] || 0) < 3 && !busy)) return;
      thinTries[n.key] = (thinTries[n.key] || 0) + 1; thinAt = 0; redo = true;
      { const tk = Object.keys(thinTries); if (tk.length > 60) delete thinTries[tk[0]]; }
    } else if (Date.now() < retryAt) return;
    const video = videoNow();
    const waited = Date.now() - since;
    // wait for the player to switch to this song, and for the year lookup
    if (waited < 6000 && (!video.id || !overlap(video.title, n.title))) return;
    if (waited < 20000 && !(n.key in cache)) return;
    const ck = video.id || n.key;
    const old = aiCache[ck] || aiCache["k:" + n.key];
    if (!redo && old && Date.now() - old.at < AI_CACHE_MS) { aiState = Object.assign({ key: n.key, status: "done" }, old.res, { memAt: old.at }); if (isThin(old.res)) thinAt = Date.now() + 5000; return; }
    busy = true;
    try {
      const res = await Promise.race([aiLookup(n.artist, Object.assign({}, video, { track: n.title }), cache[n.key] || null), new Promise((r) => setTimeout(() => { console.log("[IZU] check took too long, giving up on:", n.key); r(null); }, 100000))]);
      if (res) { aiCache[ck] = { at: isThin(res) ? Date.now() - AI_CACHE_MS + 60 * 1000 : Date.now(), res }; store(AI_CACHE_KEY, aiCache); }   // a check with missing answers is redone after 30 min, not a week
      if (res && res.verdict === "named" && !res.evidence.length) {
        const R = relayInfo(n.artist, n.title, video.channelId);
        const hit = R.on && R.all.find((w) => (res.proven || []).some((x) => norm(x) === norm(w)));
        if (hit) learnHuman(hit, "", res.named[0]);
      }
      if (res && res.verdict === "human" && res.solid && !res.evidence.length) {
        learnHuman(n.artist, video.channelId, res.human.filter((x) => !/^(uploaded|released)/.test(x))[0]);
      }
      if (aiState.key === n.key) {
        if (res) { aiState = Object.assign({ key: n.key, status: "done" }, res); if (isThin(res) && (thinTries[n.key] || 0) < 3) thinAt = Date.now() + 25000; try { autoSkipTick(); } catch (e) {} }
        else if (!redo) { aiState = { key: n.key, status: "failed" }; retryAt = Date.now() + 60000; }
      }
    } finally { busy = false; }
  }
  setInterval(() => { aiTick().catch((e) => console.log("[IZU]", e)); }, 1500);

  // ---------- check the NEXT song ahead of time ----------
  // As soon as the current song is being checked (or after 8 s), the next song in "Up next" is looked up too,
  // so its badge is ready the moment it starts. Results go in the same cache the live check reads.
  const grabObj = (html, key) => {                         // the {...} after "key": (brace-matched, strings respected)
    const i = html.indexOf('"' + key + '":{');
    if (i < 0) return null;
    let d = 0, str = false, esc = false;
    for (let j = html.indexOf("{", i); j < html.length; j++) {
      const c = html[j];
      if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
      if (c === '"') str = true; else if (c === "{") d++; else if (c === "}" && --d === 0) { try { return JSON.parse(html.slice(html.indexOf("{", i), j + 1)); } catch (e) { return null; } }
    }
    return null;
  };
  async function videoFromWatch(id, title) {
    const html = await request("https://www.youtube.com/watch?hl=en&v=" + id, "text/html");
    const vd = (html && grabObj(html, "videoDetails")) || {};
    const d = html && html.match(/"(?:uploadDate|publishDate)":"(\d{4})/);
    return { id, title: vd.title || title, channelId: vd.channelId || "", text: [vd.title || title, vd.shortDescription, (vd.keywords || []).join(" ")].filter(Boolean).join("\n"), uploaded: d ? +d[1] : 0 };
  }
  const AHEAD = 3;                                   // how many upcoming songs are checked in advance
  function nextInQueue(k) {
    k = k === undefined ? 1 : k;
    const items = [...document.querySelectorAll("ytmusic-player-queue-item")];
    if (items.length < 2) return null;
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    let i = items.findIndex((el) => el.hasAttribute("selected") || el.selected === true || /^(playing|paused|loading)$/.test(el.getAttribute("play-button-state") || ""));
    if (i < 0 && md) i = items.findIndex((el) => { const t = el.querySelector(".song-title"); return t && overlap(t.textContent, md.title); });
    const el = items[i + k];
    if (i < 0 || !el) return null;
    const text = (sel) => { const e = el.querySelector(sel); return e ? e.textContent.replace(/\s+/g, " ").trim() : ""; };
    const title = text(".song-title"), artist = text(".byline").split(/\s*[•·]\s*/)[0];
    if (!title) return null;
    let id = "";
    try { const raw = el.wrappedJSObject || el; const dd = raw.data || (raw.__data && raw.__data.data); id = (dd && (dd.videoId || (dd.navigationEndpoint && dd.navigationEndpoint.watchEndpoint && dd.navigationEndpoint.watchEndpoint.videoId))) || ""; } catch (e) {}
    if (!id) { const a = el.querySelector("a[href*='v=']"); const m = a && (a.getAttribute("href") || "").match(/[?&]v=([\w-]{11})/); id = m ? m[1] : ""; }
    return { id, title, artist, key: title + "|" + artist };
  }
  // scores of songs in the queue (checked ahead of time or playing), handed to the all-in-one script through an <html> attribute,
  // which draws the "skipped" / score marks on the Up-next covers
  const nk = (k) => String(k).toLowerCase().replace(/[\s\u3000]+/g, "");
  const qScores = {};
  function publishQ() { try { const m = {}; for (const k in qScores) m[k] = [qScores[k].v, qScores[k].sure ? 1 : 0, qScores[k].prov ? 1 : 0]; document.documentElement.setAttribute("data-izu-q", JSON.stringify({ s: skipAt, m })); } catch (e) {} }
  // prov = an estimate from the check made ahead of time; the real score replaces it once the song plays (it can see more: YouTube's own AI label, the channel badge)
  function setQ(key, v, sure, prov) {
    const k = nk(key), o = qScores[k];
    if (o && !o.prov && prov) return;                       // a real score is never replaced by an estimate
    if (o && o.v === v && o.sure === !!sure && !!o.prov === !!prov) return;
    qScores[k] = { v, sure: !!sure, prov: !!prov, at: Date.now() };
    const ks = Object.keys(qScores); if (ks.length > 150) delete qScores[ks.sort((a, b) => qScores[a].at - qScores[b].at)[0]];
    publishQ();
  }
  // the score a queued song gets from a finished check (same rules as the badge)
  function scoreQueued(nx, res) {
    const saved = aiState, savedRelay = curRelay;
    try { aiState = Object.assign({ key: nx.key, status: "done" }, res); const j = judge(nx); if (typeof j.oas === "number") setQ(nx.key, j.oas, j.oasFixed !== undefined || !isThin(res), true); }
    catch (e) { console.log("[IZU] could not score queued song:", e); }
    finally { aiState = saved; curRelay = savedRelay; }
  }
  function trackCurrent() {
    const n = nowKey(); if (!n) return;
    const done = aiState && aiState.key === n.key && aiState.status === "done";
    const j = judge(n);
    if (typeof j.oas !== "number" || !(done || j.oasFixed !== undefined)) return;
    const sure = j.oasFixed !== undefined || !isThin(aiState) || sheetAgrees(n, j.oas);
    setQ(n.key, j.oas, sure);
    shareTick(n, j, sure);
    const cq = nextInQueue(0); if (cq) setQ(cq.key, j.oas, sure);
  }
  const prefetched = new Set();
  let pbusy = false;
  async function prefetchTick() {
    if (pbusy || busy) return;
    const n = nowKey();
    if (!n) return;
    if (!(aiState.key === n.key && (aiState.status === "done" || Date.now() - since > 8000))) return;   // current song first
    // look ahead until 3 songs that will really be played are checked: songs that will be skipped do not count, so the window moves past them
    let nx = null, good = 0;
    for (let k = 1; k <= 12 && good < AHEAD; k++) {
      const c = nextInQueue(k); if (!c) break;
      if (c.key === n.key) continue;
      const sc = qScores[nk(c.key)];
      if (sc) { if (skipAt && sc.sure && sc.v >= skipAt) continue; good++; continue; }
      if (!prefetched.has(c.key)) { nx = c; break; }
      good++;
    }
    if (!nx) return;
    prefetched.add(nx.key);
    if (prefetched.size > 50) prefetched.delete(prefetched.values().next().value);
    if (!nx.id) { console.log("[IZU] next song (no video id found, skipped):", nx.key); return; }
    pbusy = true;
    try {
      const have = aiCache[nx.id];
      if (have && Date.now() - have.at < AI_CACHE_MS) { scoreQueued(nx, have.res); return; }
      console.log("[IZU] checking the next song ahead of time:", nx.key);
      if (!(nx.key in cache)) { const y = await lookup(nx.title, cleanArtist(nx.artist)); cache[nx.key] = y || 0; store(CACHE_KEY, cache); }
      const video = await videoFromWatch(nx.id, nx.title);
      const res = await aiLookup(nx.artist, Object.assign(video, { track: nx.title }), cache[nx.key] || null);
      if (res) {
        const entry = { at: isThin(res) ? Date.now() - AI_CACHE_MS + 60 * 1000 : Date.now(), res };
        aiCache[nx.id] = entry; aiCache["k:" + nx.key] = entry; store(AI_CACHE_KEY, aiCache);
        scoreQueued(nx, res);
      }
    } catch (e) { console.log("[IZU] prefetch failed:", e); }
    finally { pbusy = false; }
  }
  setInterval(() => { prefetchTick().catch(() => {}); }, 3000);

  // ---------- badge ----------
  const BASE = "flex:none;display:none;font-size:10px;font-weight:700;letter-spacing:.5px;padding:1px 7px;border-radius:9px;cursor:pointer;pointer-events:auto;";
  const LOOK = {
    ai: ["✦ AI", "color:#fff;border:1px solid transparent;background:linear-gradient(90deg,rgba(168,85,247,.75),rgba(56,189,248,.75));"],
    likely: ["✦ AI?", "color:#fff;border:1px dashed rgba(168,85,247,.9);background:rgba(168,85,247,.28);"],
    human: ["♥ human", "color:#fff;border:1px solid rgba(120,220,170,.65);background:rgba(60,170,120,.25);"],
    mix: ["♫ mix", "color:rgba(255,255,255,.85);border:1px dashed rgba(120,170,255,.7);"],
    cover: ["♪ cover?", "color:rgba(255,255,255,.85);border:1px dashed rgba(250,190,80,.8);"],
    reup: ["♥ human · reup", "color:#fff;border:1px dashed rgba(120,220,170,.8);background:rgba(60,170,120,.18);"],
    named: ["♡ human?", "color:rgba(255,255,255,.85);border:1px dashed rgba(120,220,170,.6);"],
    newact: ["◐ new artist", "color:rgba(255,255,255,.8);border:1px dashed rgba(250,204,21,.6);"],
    web: ["◐ found online", "color:rgba(255,255,255,.85);border:1px dashed rgba(120,220,170,.55);"],
    notrace: ["✦ AI? · no trace", "color:rgba(255,255,255,.85);border:1px dashed rgba(168,85,247,.55);"],
    guess: ["? unsure", "color:rgba(255,255,255,.6);border:1px dashed rgba(255,255,255,.3);"],
    pending: ["Checking…", "color:rgba(255,255,255,.5);border:1px solid rgba(255,255,255,.18);"],
    failed: ["AI check: failed", "color:rgba(255,255,255,.5);border:1px solid rgba(255,255,255,.18);"],
  };
  const HINT = "\n\nClick the badge for details. Shift+click to set the tag yourself: human > AI > automatic.";

  // decide what to show for the song that is playing
  // ---------- IZU:OAS (Original AI Scale): 0 = surely human, 100 = surely AI ----------
  // Starts at 50 and moves with what was found. Several places agreeing move it a lot; one weak sign moves it a little.
  const OAS_BANDS = [[20, "human", "♥ Human"], [40, "likely human", "♡ Human?"], [60, "unclear", "◐ Unclear"], [80, "likely AI", "✦ AI?"], [101, "AI", "✦ AI"]];
  const oasWord = (v) => OAS_BANDS.find((b) => v < b[0])[1];
  const oasLabel = (v) => OAS_BANDS.find((b) => v < b[0])[2];
  // The score, 0 (human) to 100 (AI). Two tiers, so the numbers mean the same thing every time:
  //   TIER 1  the credited artist is PROVEN human (history before 2023, a dated MusicBrainz entry...): 3 to ~25
  //   TIER 2  nothing is proven: starts at 50 ("unclear") and moves with the evidence:
  //           present in human-run places / named proofs -> down to ~30;  nothing found anywhere -> up to ~75
  //   Weak AI signs add 12 each (max 36); a release flood or community-list score caps at 72; hard AI evidence is 90+ (set elsewhere).
  // oasOf(j, n, T): T (optional array) collects the steps as [change, reason] so the panel can show exactly how the number was reached.
  function oasOf(j, n, T) {
    if (typeof j.oas === "number") return j.oas;
    if (j.kind === "mix" || j.kind === "pending" || j.kind === "failed") return null;
    const S = aiState && aiState.key === n.key && aiState.status === "done" ? aiState : null;
    if (!S) {
      let d = j.known ? 10 : 50; if (T) T.push([null, d + ": start (no full check has finished for this song yet)"]);
      const F0 = flagOf(n);                                                    // the song's own data can speak even before the check is done
      if (F0 && !F0.maybe) { const add = /^Marked as AI/i.test(F0.t) ? Math.max(40, 90 - d) : 30; d = Math.min(100, d + add); if (T) T.push([add, "the song's own data say it is AI-made (" + F0.t.slice(0, 80) + ")"]); }
      return d;
    }
    const hn = (S.human || []).length, weak = (S.weak || []).length, flood = S.flood >= 2 && !S.strongHuman;
    let v = 0;
    const note = (d, why) => { if (T) T.push([d, why]); };
    const step = (d, why) => { if (!d) return; v += d; note(d, why); };
    if (hn) {
      v = 20; note(null, "20: start. The credited artist is PROVEN human by " + hn + " independent check" + (hn > 1 ? "s" : "") + " (" + S.human.slice(0, 4).join("; ") + ")");
      step(-Math.min(14, 4 * (hn - 1)), "more than one independent proof agrees (" + hn + " proofs)");
      if (S.first && S.first < 2016) step(-4, "first release in " + S.first + ": a long career is hard to fake");
      else if (S.first && S.first >= 2021) step(3, "first release in " + S.first + ": a young catalogue has less history to lean on");
      const fame = S.fame || 0;
      step(-Math.min(12, 6 * fame), fame + " encyclopedia entr" + (fame === 1 ? "y" : "ies") + " about this exact artist (Wikipedia / Wikidata / MusicBrainz / Baike). A name in a video title can be typed by anyone, a channel/credit entry like this cannot");
      step(-Math.min(8, Math.max(0, (S.foundN || 0) - 6)), "found on " + (S.foundN || 0) + " different services: well known");
      if (S.songYear >= HUMAN_BEFORE && fame < 2) step(6, "this recording is from " + S.songYear + " (the AI era) and the artist has no encyclopedia trail to lean on");
      step(-Math.min(4, 2 * (S.songHits || 0)), "this song is listed on " + (S.songHits || 0) + " music page" + (S.songHits === 1 ? "" : "s"));
    } else {
      v = 50; note(null, "50: start. Nothing is proven either way (" + (flood ? "the name matches real people, but a release flood makes those matches untrustworthy" : "no proof the credited artist is a person") + ")");
      if (!flood) {
        const nn = (S.named || []).length;
        step(-(S.reup ? Math.min(36, 12 * nn) : Math.min(12, 6 * nn)), nn + " real artist name" + (nn === 1 ? "" : "s") + " found for the title" + (S.reup ? " (this is a re-upload: that IS the singer, only the recording is unverified)" : " (anyone can type a name in a title, so this counts little)"));
      }
      if (S.reup && !flood) {
        step(-Math.min(12, 6 * (S.fame || 0)), "encyclopedia entries about the original singer");
        step(-Math.min(8, Math.max(0, (S.foundN || 0) - 6)), "the original singer is found on many services");
      }
      if (!flood && !weak && S.verdict !== "ai") step(-Math.min(14, 4 * Math.max(0, (S.community || 0) - 1)), "the name has a presence on " + (S.community || 0) + " human-run places (Discogs, Genius, Bandcamp, Last.fm...)");
      step(-Math.min(6, 2 * (S.songHits || 0)), "the song itself is listed on " + (S.songHits || 0) + " page(s)");
      if (S.web) step(-Math.min(3, S.web.total || 1), "the name exists on the web outside YouTube");
      else if (S.verdict === "guess" && S.traced && !S.newAct) step(20, "nothing about this name was found ANYWHERE, which is typical for AI uploads");
      if (S.songYear >= HUMAN_BEFORE) step(3, "this recording is from " + S.songYear + " (the AI era)");
    }
    const weakAdd = hn ? Math.min(18, weak * 6) : Math.min(36, weak * 12);
    const wTxt = (hn ? "weak sign" : "weak AI sign") + (weak === 1 ? "" : "s") + ": " + (S.weak || []).slice(0, 3).join(" | ") + (hn ? " (counted at half weight: a proven person can still release a lot)" : "");
    if (j.kind === "likely" && !hn) { const w = Math.max(weakAdd, 18); step(w, weak ? wTxt : "the community AI-channel list scored this channel (not proof by itself)"); }
    else step(weakAdd, wTxt);
    if (S.oac) step(-6, "YouTube shows its official artist badge on the channel (small effect: auto-made Topic channels have it too)");
    if (j.kind === "cover") step(10, "it is a cover, and AI voice covers are common");
    const FL = flagOf(n);                                                        // the other script saw a note about AI in the song's own data (a label, or a mention on the screen)
    if (FL && !FL.maybe) {
      if (/^Marked as AI/i.test(FL.t)) step(Math.max(40, 90 - v), "YouTube itself marks this video as AI / synthetic content: " + FL.t.replace(/^Marked as AI \/ synthetic content by /i, "").slice(0, 60));
      else step(30, "the song's own details say it is AI-made (" + FL.t.replace(/^Looks AI-made: /, "").slice(0, 80) + "). A person wrote that, but it is not proof either way, so it counts as a sign, not a verdict");
    }
    if (S.verdict === "likely" && v > 72) { note(72 - v, "capped at 72: weak signs alone never make a flat \"AI\""); v = 72; }
    if (j.known && v > 25) { note(25 - v, "capped at 25: this artist was rated human by an earlier automatic check of another song, which the script remembers (this is NOT something you marked)"); v = 25; }
    const out = Math.max(0, Math.min(100, Math.round(v)));
    if (T && out !== Math.round(v)) note(out - Math.round(v), out === 0 ? "the scale stops at 0: the evidence was stronger than the scale needs (undeniably human)" : "the scale stops at 100");
    return out;
  }
  // plain-language conclusion for the panel
  function conclusion(j, S, v) {
    if (typeof v !== "number") return "";
    if (j.manual) return "You set this tag yourself, so no calculation was used.";
    const w = oasWord(v);
    if (typeof j.oasFixed === "string") return "Concluded: " + w + ". " + j.oasFixed;
    if (!S) return "Concluded: " + w + ". The check is not finished yet, so this is only a default.";
    const hn = (S.human || []).length, weak = (S.weak || []).length;
    let t = "Concluded: " + w + " (" + v + "/100). ";
    if (hn && !(S.flood >= 2 && !S.strongHuman)) {
      t += "The credited artist is proven to be a real person by " + hn + " independent check" + (hn > 1 ? "s" : "") + (S.fame ? ", including " + S.fame + " encyclopedia entr" + (S.fame === 1 ? "y" : "ies") : "") + ". ";
      t += weak ? "There " + (weak === 1 ? "is 1 mixed sign" : "are " + weak + " mixed signs") + ", which raised the number a little but cannot outweigh proven history. " : "Nothing points toward AI. ";
      if (S.songYear >= HUMAN_BEFORE) t += "Only this one recording is from the AI era, and that alone is not evidence.";
    } else if (S.flood >= 2 && !S.strongHuman) {
      t += "Several services show a huge catalogue with almost no fans, which is what mass-uploaded (often AI) music looks like. Wikipedia / Baike matches on the name may be a different person, so they were NOT counted as proof.";
    } else if (S.reup) {
      t += "This is a re-upload: the original singer is real, but the uploading channel is not the artist, so it is not verified that this exact recording is theirs.";
    } else if (S.web || (S.named || []).length || S.community) {
      t += "The name exists, but nothing proves a person made THIS song. It stays in the middle until something decisive (history from before 2023, a dated MusicBrainz entry) shows up.";
    } else if ((S.report || []).filter((x) => x.st === "na").length >= 3 || S.partial) {
      t += "Several sources did not answer (" + (S.report || []).filter((x) => x.st === "na").length + "), so this is an incomplete check, not a finding. It asks again by itself; until then 50 means \"don't know\".";
    } else {
      t += "No trace of this name was found anywhere. That is common for AI uploads, but also for brand-new human artists, so it leans AI without proving it.";
    }
    return t;
  }
  function judge(n) {
    let j = judgeCore(n);
    {   // no finished check for THIS song yet: say so, don't show a made-up number (a "confirmed human earlier" memory is not a result for this song)
      const done = aiState && aiState.key === n.key && aiState.status === "done";
      if (!done && Date.now() - since < 45000 && typeof j.oas !== "number" && !j.manual && j.kind !== "mix" && j.kind !== "failed" && j.kind !== "pending") j = { kind: "pending", cid: j.cid, tip: "Checking…" + (j.known ? "\n\n(Earlier result: " + String(j.tip || "").replace(/^Rated human by an earlier automatic check \(remembered\): /, "rated human, ") + ")" : "") };
    }
    const fixed = typeof j.oas === "number";
    j.steps = []; j.oas = oasOf(j, n, j.steps);
    if (fixed) { j.oasFixed = String(j.tip || "").split("\n\n")[0].replace(/\n/g, " "); j.steps = [[null, j.oas + ": set directly, not calculated. " + j.oasFixed]]; }
    const S = aiState && aiState.key === n.key && aiState.status === "done" ? aiState : null;
    if (S && S.vocal && !j.manual && j.kind !== "ai" && j.kind !== "pending" && j.kind !== "failed") {
      j.voc = S.vocal;
      j.tip = "Synthetic voice (" + S.vocal + "): the singing is software, but songs like this are written and produced by people. This is NOT AI-generated music. " + (j.tip || "");
    }
    return j;
  }
  function judgeCore(n) {
    let video = videoNow();
    if (!(video.id && overlap(video.title, n.title))) video = { channelId: "" };   // player has not switched yet
    const cid = video.channelId;
    const mine = aiState.key === n.key;
    const R = relayInfo(n.artist, n.title, cid);
    curRelay = R;
    const mark = R.on && R.who ? marks[nameKey(R.who)] || "" : markOf(n.artist, cid);
    if (mark) return { kind: mark === "ai" ? "ai" : "human", oas: mark === "ai" ? 100 : 0, manual: true, tip: "You marked this artist as " + (mark === "ai" ? "AI" : "human") + ".", cid };
    if (officialLabelNow()) return { kind: "ai", oas: 99, tip: "YouTube Music labels this song as AI.", cid };
    const CM = commHit([n.artist].concat(R.on ? R.all : []), cid);      // the shared IZU community list (entries need evidence)
    if (CM) return { kind: CM.type === "ai" ? "ai" : "human", oas: CM.type === "ai" ? 92 : 8, cid, tip: "On the shared IZU community list as " + (CM.type === "ai" ? "AI" : "human") + ": " + CM.evidence + (CM.reports ? " (" + CM.reports + " reports)" : "") };
    const L0 = listHit(n.artist, cid);
    const L = R.on && L0 && !L0.strong ? null : L0;          // weak list guesses about the channel do not apply to a re-upload
    const Rk = REMEMBER && R.on ? R.all.map((w) => known[nameKey(w)]).find(Boolean) : null;
    const K = Rk || knownHuman(n.artist, cid);
    const Sf = aiState.key === n.key && aiState.status === "done" ? aiState : null;
    const floodWins = Sf && Sf.flood >= 2 && !Sf.strongHuman && Sf.verdict !== "human";
    if (K && !floodWins && !(L && L.strong && L.via === "channel")) return { kind: "human", known: true, cid, tip: "Rated human by an earlier automatic check (remembered): " + K.why + "." };
    if (L && L.strong) {
      return { kind: "ai", oas: 95, cid, tip: "On the community AI-channel list" + (L.disc ? " (the channel says its music is AI)" : " (score " + L.score + ")") + (L.via === "name" ? ", matched by artist name" : "") + "." };
    }
    const S = mine && aiState.status === "done" ? aiState : null;
    if (S && S.verdict === "ai") return { kind: "ai", oas: 98, tip: "Marked as AI by: " + S.evidence.join(" | "), cid };
    if (S && S.verdict === "human") {
      return { kind: "human", cid, warn: S.weak.length >= 2, tip: (S.weak.length >= 2 ? "⚠ Mixed signs: " + S.weak.join(" | ") + "\n\n" : "") + "Probably human: " + S.human.join(", ") + "." +
        (L ? "\n(The community AI list has a weak entry for this name, but these signs outweigh it.)" : "") + "\n\n" + S.info };
    }
    if (isMix(n.title) && !(S && S.verdict === "ai")) {
      return { kind: "mix", cid, tip: "A mix / medley upload: it plays many songs by other artists, so there is no single singer to check, and the uploader (" + n.artist + ") is not the one who made them. Each song in it could be human or AI; this badge cannot tell." + (S ? "\n\n" + S.info : "") };
    }
    if (S && S.verdict === "named" && isCover(n.title)) {
      return { kind: "cover", cid, tip: "This is a cover. The original song's artist is real (" + S.named.join("; ") + "), but that says nothing about who sings THIS version (" + n.artist + "), and nothing proves that singer is human. AI voice covers are common.\n\n" + S.info };
    }
    if (S && S.verdict === "named" && R.on && (S.proven || []).length) {   // proof is only ever about a name from the title here, e.g. 只野 楓 = Kaede Tadano
      return { kind: "reup", cid, warn: S.weak.length >= 2, tip: (S.weak.length >= 2 ? "⚠ Mixed signs: " + S.weak.join(" | ") + "\n\n" : "") + "Real song by a human: " + S.named.join("; ") + ".\nThis upload is from a channel that is not the artist's own, so it is unverified that this exact recording is theirs (AI covers also use real names).\n\n" + S.info };
    }
    if (L) return { kind: "likely", cid, tip: "On the community AI-channel list (score " + L.score + "), but the channel does not say its music is AI. That score comes from release speed, few fans and an empty description, which also fit real artists who release a lot (the list's own README says so). So this is only likely, not proof." };
    if (S && S.verdict === "likely") return { kind: "likely", cid, tip: (S.flood >= 2 ? "Release flood: " + S.weak.slice(0, 3).join(" | ") + ". Several services show a huge catalogue with almost no fans, which is what mass-uploaded (often AI) music looks like. Wikipedia/Baike matches on this name may be a different person. NOT proof: real indie artists who release every song again as an instrumental / backing-track / acoustic version also show hundreds of releases." : "Likely AI, from weak signs only: " + S.weak.join(" | ") + ".") + "\n\n" + S.info };
    if (S && S.verdict === "named") return { kind: "named", cid, tip: "A real artist is named in the title (" + S.named.join("; ") + "), but nothing proves THIS recording is theirs. AI covers also use real names.\n\n" + S.info };
    if (S && S.verdict === "guess" && S.newAct && (!R.on || R.all.some((w) => norm(w) === norm(S.newAct.name)))) {
      return { kind: "newact", cid, tip: "A real, released artist: " + S.newAct.name + " is on " + (S.newAct.on || "Apple Music") + " (first release " + S.newAct.first + ", " + S.newAct.recent + " new songs in the last 12 months). No AI sign was found.\nBut artists that started in 2023 or later can't be proven human or AI by history alone: AI music started then too." +
        (S.web ? "\n\nAlso found online (" + S.web.total + "):\n" + S.web.hits.map((h) => "• " + h.host + ": " + h.title).join("\n") : "") + "\n\n" + S.info };
    }
    if (S && S.verdict === "guess" && S.web) {
      return { kind: "web", cid, tip: "Found pages about \"" + S.web.name + "\" online (outside YouTube):\n" + S.web.hits.map((h) => "• " + h.host + ": " + h.title).join("\n") + "\n\nSo this name exists beyond this upload (" + S.web.total + " place" + (S.web.total > 1 ? "s" : "") + "). That is NOT proof a human made this song (AI artists have profiles too) and no database knew them.\n\n" + S.info };
    }
    if (!mine) return { kind: "pending", tip: "Checking…", cid };
    if (aiState.status === "done") {
      return aiState.verdict === "human"
        ? { kind: "human", cid, tip: "Probably human: " + aiState.human.join(", ") + ".\n\n" + aiState.info }
        : aiState.traced
          ? { kind: "notrace", cid, tip: "No trace: no AI sign was found, but this artist is not on Wikipedia, Wikidata, MusicBrainz, Apple Music, NetEase or Baike either" + (aiState.webAnswered ? ", and web search plus " + aiState.extraAnswered + " more sources answered with nothing" : "") + ". That is common for AI uploads, and also for tiny new real artists. This is a lean, not proof.\n\nIf you know the artist, Shift+click the badge to mark it.\n\n" + aiState.info }
          : { kind: "guess", cid, tip: "Unsure: some sources did not answer, and no AI sign was found, but nothing proves a human made it.\n\n" + aiState.info };
    }
    return { kind: aiState.status, cid, tip: aiState.status === "failed" ? "Nothing answered. Retries in a minute." : "Checking…" };
  }

  let badge = null, lastJudge = null, curDetail = "", panel = null;
  // The panel is laid out to fit without scrolling: a scale bar, a short summary, then the sources as small chips.
  const FX_GROUPS = [
    ["Layout", [["square", "Square layout", "Thumbnails and Up Next as squares (off = YouTube's own layout)"], ["bars", "Adaptive screen", "Cuts away the black bars around videos (off = the video as it is)"]]],
    ["Effects", [["bar", "Galaxy bar", "The glass bar beside the cover"], ["particles", "Particles", "Lights drifting over the page"], ["shapes", "Floating shapes", "Crystals you can drag and break"], ["tracks", "Light tracks", "Streaks flying out from behind the cover"], ["stars", "Twinkling stars", "Stars and the occasional constellation"]]],
    ["Colour", [["adapt", "Song colours", "The whole theme follows each cover (off = a calm fixed violet)"]]],
  ];
  const fxGet = () => { try { return JSON.parse(localStorage.getItem("izuFx") || "{}") || {}; } catch (e) { return {}; } };
  const FX_KEYS = FX_GROUPS.reduce((a, g) => a.concat(g[1].map((r) => r[0])), []);
  const fxSetAll = (on) => { const o = {}; for (const k of FX_KEYS) o[k] = !!on; try { localStorage.setItem("izuFx", JSON.stringify(o)); } catch (e) {} };
  const fxSet = (k, on) => { const o = fxGet(); o[k] = !!on; try { localStorage.setItem("izuFx", JSON.stringify(o)); } catch (e) {} };
  let panelTab = "score", panelTech = false;
  function renderPanel() {
    const v = lastJudge && lastJudge.oas, n = nowKey();
    const S = n && aiState && aiState.key === n.key && aiState.status === "done" ? aiState : null;
    const mk = (tag, css, txt, title) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; if (title) e.title = title; return e; };
    panel.textContent = "";
    // Same language as the all-in-one theme: faceted glass (the triangle lattice of the galaxy bar), thin crystal outlines,
    // star-gem glyphs, the song's own colour. No filled pills, no emoji ticks.
    let hue = 250;
    try { const M = (typeof unsafeWindow !== "undefined" ? unsafeWindow : window).__izuMain; if (M && isFinite(M.h)) hue = Math.round(M.h); } catch (e) {}
    let kk = 0.5; try { const M2 = (typeof unsafeWindow !== "undefined" ? unsafeWindow : window).__izuMain; if (M2 && M2.amt != null) kk = Math.max(0, Math.min(1, M2.amt)); } catch (e) {}
    const HS = (sat, l, a) => "hsla(" + hue + "," + Math.round(sat * kk) + "%," + l + "%," + (a == null ? 1 : a) + ")";
    const hue2 = (x) => Math.round(140 + (x / 100) * 135);
    panel.style.backgroundImage = "repeating-linear-gradient(60deg,rgba(255,255,255,.022) 0 1px,transparent 1px 30px),repeating-linear-gradient(120deg,rgba(255,255,255,.02) 0 1px,transparent 1px 30px),linear-gradient(160deg," + HS(40, 16, .88) + "," + HS(36, 8, .94) + ")";
    panel.style.backgroundColor = "transparent";
    panel.style.border = "1px solid " + HS(50, 80, .2);
    // top bar: the two pages (Score, Settings) and the close button. It stays in view while the page scrolls.
    let techBox = null, techTt = null;
    const setPg = mk("div", "display:none;");
    const hdr = mk("div", "position:sticky;top:-20px;z-index:3;display:flex;align-items:center;gap:8px;margin:-20px -24px 12px;padding:12px 14px 10px 24px;border-radius:14px 14px 0 0;background:" + HS(40, 14, .96) + ";backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 1px 0 rgba(255,255,255,.06);");
    const seg = mk("div", "display:inline-flex;padding:3px;border-radius:999px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06);");
    const tabEls = {};
    for (const [k, label] of [["score", "Score"], ["set", "Settings"]]) {
      const t = mk("div", "padding:5px 15px;border-radius:999px;font-size:12px;font-weight:600;letter-spacing:.7px;cursor:pointer;user-select:none;-webkit-user-select:none;transition:background .25s ease,color .25s ease;", label);
      t.addEventListener("click", (ev) => { ev.stopPropagation(); panelTab = k; paintTabs(); reposition(); });
      tabEls[k] = t; seg.appendChild(t);
    }
    const paintTabs = () => {
      for (const k in tabEls) { const on = panelTab === k; tabEls[k].style.background = on ? HS(55, 42, .85) : "transparent"; tabEls[k].style.color = on ? "#fff" : "rgba(255,255,255,.62)"; tabEls[k].style.boxShadow = on ? "inset 0 0 0 1px " + HS(70, 78, .35) : "none"; }
      if (panel.__scorePg) { panel.__scorePg.style.display = panelTab === "score" ? "" : "none"; setPg.style.display = panelTab === "set" ? "" : "none"; }
    };
    hdr.appendChild(seg);
    const xb = mk("div", "margin-left:auto;flex:none;width:30px;height:30px;line-height:30px;border-radius:50%;text-align:center;font-size:15px;cursor:pointer;user-select:none;-webkit-user-select:none;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);", "\u2715", "Close");
    xb.addEventListener("click", (ev) => { ev.stopPropagation(); hidePanel(); });
    hdr.appendChild(xb); panel.appendChild(hdr);
    panel.style.borderRadius = "14px";
    panel.style.backdropFilter = panel.style.webkitBackdropFilter = "blur(20px) saturate(1.3)";
    panel.style.boxShadow = "0 16px 46px rgba(0,0,0,.55), 0 0 0 1px rgba(0,0,0,.35), 0 0 34px " + HS(65, 55, .18) + ", inset 0 1px 0 rgba(255,255,255,.1)";
    const sec = (text) => {
      const r = mk("div", "display:flex;align-items:center;gap:12px;margin:20px 0 8px;");
      r.appendChild(mk("span", "font-size:10.5px;font-weight:600;letter-spacing:2.4px;text-transform:uppercase;color:" + HS(60, 86, .92) + ";", text));
      r.appendChild(mk("span", "flex:1;height:1px;background:linear-gradient(90deg," + HS(60, 78, .28) + ",transparent 85%);"));
      return r;
    };
    if (lastJudge && lastJudge.manual) panel.appendChild(mk("div", "font-weight:600;font-size:13px;letter-spacing:.3px;", "◆ SS: self set (you marked this " + (v >= 50 ? "AI" : "human") + ")"));
    else if (typeof v === "number") {
      const head = mk("div", "display:flex;align-items:flex-end;gap:10px;");
      const left = mk("div", "display:flex;align-items:baseline;gap:6px;");
      left.appendChild(mk("span", "font-size:10.5px;font-weight:600;letter-spacing:2.4px;opacity:.7;align-self:center;margin-right:4px;", "IZU:OAS"));
      left.appendChild(mk("span", "font-size:48px;font-weight:300;letter-spacing:-2px;line-height:1;text-shadow:0 0 22px " + HS(75, 65, .5) + ";", String(v)));
      left.appendChild(mk("span", "font-size:13px;opacity:.6;letter-spacing:.5px;", "/ 100"));
      head.appendChild(left);
      const right = mk("div", "margin-left:auto;text-align:right;line-height:1.25;");
      right.appendChild(mk("div", "font-size:12px;font-weight:600;letter-spacing:2.4px;text-transform:uppercase;color:hsl(" + hue2(v) + ",75%,76%);", "✦ " + oasWord(v)));
      right.appendChild(mk("div", "font-size:10.5px;letter-spacing:.6px;opacity:.6;margin-top:3px;", "0 human · 100 AI"));
      head.appendChild(right);
      panel.appendChild(head);
      // the scale is a strip of crystal facets, like the galaxy bar: lit up to the score
      const N = 36, strip = mk("div", "position:relative;display:flex;height:12px;margin:20px 0 16px;"); strip.setAttribute("data-izu", "strip");
      for (let i = 0; i < N; i++) {
        const lit = ((i + 0.5) / N) * 100 <= v;
        const f = mk("div", "flex:1;margin-left:" + (i ? "-2px" : "0") + ";clip-path:polygon(" + (i % 2 ? "0 0,100% 0,50% 100%" : "0 100%,50% 0,100% 100%") + ");background:hsl(" + hue2((i / (N - 1)) * 100) + ",62%,56%);opacity:" + (lit ? ".9" : ".12") + ";");
        strip.appendChild(f);
      }
      strip.appendChild(mk("div", "position:absolute;top:-13px;left:calc(" + v + "% - 5px);width:10px;text-align:center;font-size:10px;line-height:1;color:#fff;text-shadow:0 0 8px #fff,0 0 3px " + HS(80, 60) + ";", "◆"));
      panel.appendChild(strip);
    }
    const sum = ((lastJudge && lastJudge.tip) || "").split("\n\n")[0].replace(/\n/g, " ");
    if (sum) panel.appendChild(mk("div", "opacity:.95;font-size:13.5px;line-height:1.55;", sum));
    if (lastJudge && lastJudge.steps && lastJudge.steps.length && typeof v === "number" && !lastJudge.manual) {
      panel.appendChild(sec("How the score was reached"));
      const box = mk("div", "display:flex;flex-direction:column;");
      const rowLine = (numTxt, numCss, txt, txtCss) => {
        const line = mk("div", "display:flex;gap:16px;align-items:baseline;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08);line-height:1.5;font-size:13.5px;");
        line.appendChild(mk("span", "flex:none;width:36px;text-align:right;font-variant-numeric:tabular-nums;font-weight:600;" + numCss, numTxt));
        line.appendChild(mk("span", txtCss || "opacity:.94;", txt));
        box.appendChild(line);
      };
      for (const [d, why] of lastJudge.steps) {
        if (d == null) { const m = String(why).match(/^(\d+): (.*)$/); rowLine(m ? m[1] : "", "color:#fff;font-size:16px;font-weight:500;", m ? m[2] : why, "opacity:1;font-weight:500;"); }
        else rowLine((d > 0 ? "+" : "−") + Math.abs(d), "color:" + (d < 0 ? "#7be0a8" : "#c9a2ff") + ";", why);
      }
      const tot = mk("div", "display:flex;gap:16px;align-items:baseline;padding:12px 0 2px;");
      tot.appendChild(mk("span", "flex:none;width:36px;text-align:right;font-size:18px;font-weight:600;color:hsl(" + hue2(v) + ",75%,76%);", "= " + v));
      tot.appendChild(mk("span", "opacity:.65;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;", "out of 100"));
      box.appendChild(tot);
      panel.appendChild(box);
      const cc = conclusion(lastJudge, S, v);
      if (cc) {
        const c = mk("div", "display:flex;gap:14px;margin:18px 0 2px;padding:12px 2px;border-top:1px solid " + HS(55, 78, .22) + ";border-bottom:1px solid " + HS(55, 78, .22) + ";");
        c.appendChild(mk("span", "flex:none;color:hsl(" + hue2(v) + ",70%,74%);font-size:14px;line-height:1.5;", "✦"));
        c.appendChild(mk("span", "font-weight:500;font-size:13.5px;line-height:1.55;opacity:1;", cc));
        panel.appendChild(c);
      }
    }
    {   // ---- the Settings page: look and features, skipping, community ----
      const inpCss = "width:44px;padding:1px 2px;border:0;border-bottom:1px solid " + HS(60, 78, .6) + ";border-radius:0;background:transparent;color:#fff;font:700 14px 'YouTube Sans',Roboto,sans-serif;text-align:center;outline:none;-moz-appearance:textfield;";
      const num = (val, lo, hi, onch) => { const i = document.createElement("input"); i.type = "number"; i.min = String(lo); i.max = String(hi); i.value = val; i.style.cssText = inpCss; for (const ev of ["keydown", "keyup", "keypress"]) i.addEventListener(ev, (e) => e.stopPropagation()); i.addEventListener("change", () => { const x = Math.max(lo, Math.min(hi, Math.round(+i.value) || lo)); i.value = x; onch(x); }); return i; };
      const sw = (on, fn) => {
        const t = mk("div", "flex:none;position:relative;width:42px;height:25px;border-radius:13px;cursor:pointer;transition:background .25s ease,box-shadow .25s ease;-webkit-tap-highlight-color:transparent;");
        const k = mk("div", "position:absolute;top:2px;left:2px;width:21px;height:21px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.45);transition:transform .25s cubic-bezier(.4,0,.2,1);");
        t.appendChild(k); let st = !!on;
        const paint = () => { t.style.background = st ? HS(60, 50, .95) : "rgba(255,255,255,.16)"; t.style.boxShadow = "inset 0 0 0 1px " + (st ? HS(70, 76, .5) : "rgba(255,255,255,.14)"); k.style.transform = st ? "translateX(17px)" : "none"; };
        paint(); t.addEventListener("click", (ev) => { ev.stopPropagation(); st = !st; paint(); fn(st); }); return t;
      };
      const row = (title, sub, on, fn, extra, last) => {
        const r = mk("div", "display:flex;align-items:center;gap:12px;padding:11px 2px;" + (last ? "" : "border-bottom:1px solid rgba(255,255,255,.07);"));
        const tx = mk("div", "flex:1;min-width:0;"); tx.appendChild(mk("div", "font-size:13.5px;font-weight:500;", title));
        if (sub) tx.appendChild(mk("div", "font-size:11.5px;opacity:.6;line-height:1.4;margin-top:1px;", sub));
        r.appendChild(tx); if (extra) r.appendChild(extra); r.appendChild(sw(on, fn)); return r;
      };
      const secS = (t) => { const e = sec(t); e.style.margin = "16px 0 2px"; return e; };
      const fx = fxGet();
      {   // presets: one tap for "YouTube Music as it was, plus the score diamond", one tap for everything
        const cur = fxGet(), allOff = FX_KEYS.every((k) => cur[k] === false), allOn = FX_KEYS.every((k) => cur[k] !== false);
        const pre = mk("div", "display:flex;gap:8px;margin:14px 0 2px;");
        const chip = (label, active, fn) => { const b = mk("div", "flex:1;text-align:center;padding:10px 6px;border-radius:12px;cursor:pointer;font-size:12.5px;font-weight:600;letter-spacing:.3px;user-select:none;-webkit-user-select:none;transition:background .25s ease;background:" + HS(55, active ? 40 : 24, active ? .7 : .35) + ";box-shadow:inset 0 0 0 1px " + HS(65, 78, active ? .5 : .22) + ";", label); b.addEventListener("click", (ev) => { ev.stopPropagation(); fn(); renderPanel(); }); pre.appendChild(b); };
        chip("Original look", allOff, () => fxSetAll(false)); chip("Full IZU look", allOn, () => fxSetAll(true));
        setPg.appendChild(pre);
        setPg.appendChild(mk("div", "opacity:.55;font-size:11.5px;line-height:1.45;margin-top:6px;", "Original look: YouTube Music as YouTube made it, plus the score diamond. Going into it, or back out, reloads the page once."));
      }
      for (const [gname, items] of FX_GROUPS) {
        setPg.appendChild(secS(gname));
        items.forEach(([key, title, sub], i) => setPg.appendChild(row(title, sub, fx[key] !== false, (on) => fxSet(key, on), null, i === items.length - 1)));
      }
      try { const vs = JSON.parse(document.documentElement.getAttribute("data-izu-ver") || "{}"); if (!vs.all && !vs.phone) setPg.appendChild(mk("div", "opacity:.55;font-size:11.5px;line-height:1.45;margin-top:6px;", "These switches control the all-in-one (computer) or phone script. Neither seems to be installed here.")); } catch (e) {}
      setPg.appendChild(secS("Skipping"));
      const aInp = num(skipAt || 70, 1, 100, (x) => { if (skipAt) setSkipAt(x); });
      const aEx = mk("span", "display:inline-flex;align-items:baseline;gap:3px;opacity:.95;"); aEx.appendChild(mk("span", "opacity:.6;font-size:12px;", "from")); aEx.appendChild(aInp);
      setPg.appendChild(row("Auto-skip likely-AI songs", "Skips songs scoring at or above this number. Only when the check is complete and trustworthy, never because sources failed.", !!skipAt, (on) => { if (on) { const x = Math.max(1, Math.min(100, Math.round(+aInp.value) || 70)); aInp.value = x; setSkipAt(x); } else setSkipAt(0); }, aEx, true));
      setPg.appendChild(secS("Community"));
      if (!INBOX_URL) setPg.appendChild(mk("div", "opacity:.62;font-size:11.5px;line-height:1.45;margin-top:6px;", "Not set up yet."));
      else {
        const c = shareCfg();
        setPg.appendChild(row("Share strong results", "Sends finished, trustworthy checks of the real channel to the public community list, with the evidence and a random device code. Never re-uploads or songs you marked yourself.", !!c.on, (on) => { const k = shareCfg(); k.on = on; shareSave(k); }, null, false));
        const lim = mk("div", "display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;padding:10px 2px 2px;font-size:13px;");
        lim.appendChild(mk("span", "opacity:.85;", "Human at or below")); lim.appendChild(num(Math.min(60, c.h), 0, 60, (x) => { const k = shareCfg(); k.h = x; shareSave(k); }));
        lim.appendChild(mk("span", "opacity:.85;", "AI at or above")); lim.appendChild(num(Math.max(70, c.a), 70, 100, (x) => { const k = shareCfg(); k.a = x; shareSave(k); }));
        setPg.appendChild(lim);
        setPg.appendChild(mk("div", "opacity:.55;font-size:11.5px;line-height:1.45;margin-top:4px;", "Human at most 60, AI at least 70. The Report button on the Score page works without this."));
      }
    }
    {   // brand line
      let ver = ""; try { ver = GM_info.script.version; } catch (e) {}
      const br = mk("div", "display:flex;align-items:center;justify-content:center;gap:10px;margin:22px 0 2px;padding-top:14px;border-top:1px solid rgba(255,255,255,.07);font-size:11px;letter-spacing:2.6px;text-transform:uppercase;opacity:.6;cursor:pointer;", "");
      br.appendChild(mk("span", "color:" + HS(70, 78, 1) + ";letter-spacing:0;", "\u2726"));
      br.appendChild(mk("span", "font-weight:700;letter-spacing:4px;", "IZU"));
      br.appendChild(mk("span", "letter-spacing:1.4px;opacity:.7;", "YTM" + (ver ? " \u00b7 " + ver : "")));
      br.title = "Open the IZU project page on GitHub"; br.addEventListener("click", (ev) => { ev.stopPropagation(); window.open("https://github.com/IZU2IZu/ytm-izu", "_blank"); });
      setPg.appendChild(br);
    }
    if (S && Array.isArray(S.report) && S.report.length && typeof S.report[0] === "object") {
      const chip = (st, text, title) => mk("span", "display:inline-block;padding:2px 10px;border-radius:4px;font-size:12.5px;max-width:100%;" + (st === "found" ? "white-space:normal;overflow-wrap:anywhere;" : "white-space:nowrap;") +
        (st === "found" ? "background:" + HS(45, 40, .16) + ";border:1px solid " + HS(60, 72, .35) + ";" : st === "none" ? "border:1px solid rgba(255,255,255,.1);opacity:.75;" : "border:1px dashed rgba(255,255,255,.3);opacity:.65;"), (st === "found" ? "◆ " : st === "none" ? "◇ " : "· ") + text, title);
      const more = mk("div", "display:" + (panelMore ? "block" : "none") + ";");
      const row = (name, list, st) => {
        if (!list.length) return;
        more.appendChild(sec(name + " · " + list.length));
        const box = mk("div", "display:flex;flex-wrap:wrap;gap:7px;");
        list.forEach((r) => box.appendChild(chip(st, r.text, r.title)));
        more.appendChild(box);
      };
      const found = S.report.filter((r) => r.st === "found").map((r) => ({ text: r.label + (r.note ? ": " + r.note : ""), title: r.label + (r.note ? ": " + r.note : "") }));
      const nNone = S.report.filter((r) => r.st === "none").length, nNa = S.report.filter((r) => r.st === "na").length;
      const sumRow = mk("div", "display:flex;align-items:baseline;gap:20px;margin:18px 0 2px;flex-wrap:wrap;font-size:13px;");
      const cnt = (num, label, glyph, col) => { const e = mk("span", "opacity:.9;"); e.appendChild(mk("span", "color:" + col + ";margin-right:5px;", glyph)); e.appendChild(mk("b", "font-weight:500;", String(num))); e.appendChild(mk("span", "opacity:.75;", " " + label)); return e; };
      sumRow.appendChild(cnt(found.length, "found", "◆", "hsl(150,65%,68%)"));
      sumRow.appendChild(cnt(nNone, "not found", "◇", "rgba(255,255,255,.6)"));
      if (nNa) sumRow.appendChild(cnt(nNa, "no answer", "·", "rgba(255,255,255,.6)"));
      const tgl = mk("span", "margin-left:auto;cursor:pointer;font-size:12.5px;font-weight:600;letter-spacing:.4px;border-bottom:1px dotted " + HS(60, 78, .7) + ";color:" + HS(80, 84) + ";user-select:none;", panelMore ? "read less ▴" : "read more ▾");
      tgl.addEventListener("click", (ev) => { ev.stopPropagation(); panelMore = !panelMore; more.style.display = panelMore ? "block" : "none"; tgl.textContent = panelMore ? "read less ▴" : "read more ▾"; reposition(); });
      sumRow.appendChild(tgl);
      (techBox || panel).appendChild(sumRow);
      (techBox || panel).appendChild(more);
      row("Found", found, "found");
      if (S.pages && S.pages.length) row("Pages found online", S.pages.map((h) => ({ text: h.host.replace(/^www\./, ""), title: h.title })), "found");
      row("Looked, nothing", S.report.filter((r) => r.st === "none").map((r) => ({ text: r.label, title: r.note || "" })), "none");
      row("No answer", S.report.filter((r) => r.st === "na").map((r) => ({ text: r.label, title: r.note || "" })), "na");
      const fl = Object.keys(fails).filter((h) => Date.now() - fails[h].at < 10 * 60 * 1000);
      if (nNa && fl.length) { more.appendChild(sec("Why requests failed · last 10 min")); fl.slice(0, 12).forEach((h) => more.appendChild(mk("div", "font-size:12px;opacity:.8;margin:1px 0;", h + ": " + fails[h].why))); }
      if (S.names && S.names.length) panel.appendChild(mk("div", "margin-top:14px;opacity:.65;font-size:11.5px;line-height:1.5;", (S.nameLine || "Names checked: " + S.names.join(", ")) + (S.song ? "  ·  Song searched: " + S.song : "")));
    }
    { const nk0 = nowKey(), St = nk0 && aiState && aiState.key === nk0.key && aiState.status === "done" ? aiState : null, flx = flagOf(nk0);
      const age = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; };
      const info = mk("div", "font-size:11.5px;line-height:1.5;opacity:.75;", (St ? (St.memAt ? "Check: remembered from " + age(St.memAt) + " (the web search is not repeated for a week)" : "Check: done in this session") + ", " + (St.report || []).filter((x) => x && x.st === "found").length + " of " + (St.report || []).length + " sources found something" : "Check: not finished") + ". Note from the other script: " + (flx ? "yes" : (() => { try { const raw = document.documentElement.getAttribute("data-izu-flag"); if (!raw) return "nothing published at all (either the all-in-one is an old version, or it sees no AI hint for this song)"; const o = JSON.parse(raw); return "published for \u201c" + o.key + "\u201d, which does not match \u201c" + (nk0 ? nk0.key : "?") + "\u201d"; } catch (e) { return "unreadable"; } })()) + ".");
      // ---- the action bar: everything you can DO, right under the score (no scrolling, no hunting) ----
      const note = mk("div", "min-height:16px;margin-top:8px;font-size:11.5px;line-height:1.4;opacity:.85;", "");
      const bar = mk("div", "display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:2px 0 0;");
      const btn = (glyph, label, tip, fn, hot) => {
        const b = mk("div", "min-width:0;box-sizing:border-box;padding:8px 6px 7px;border-radius:12px;text-align:center;cursor:pointer;user-select:none;-webkit-user-select:none;transition:background .2s ease,transform .12s ease;background:" + HS(55, hot ? 40 : 26, hot ? .55 : .32) + ";box-shadow:inset 0 0 0 1px " + HS(60, 78, hot ? .55 : .22) + ";", null, tip);
        b.appendChild(mk("div", "font-size:17px;line-height:1.1;", glyph)); b.appendChild(mk("div", "font-size:11px;font-weight:600;letter-spacing:.3px;margin-top:3px;white-space:nowrap;", label));
        b.addEventListener("pointerdown", () => { b.style.transform = "scale(.95)"; }); b.addEventListener("pointerup", () => { b.style.transform = ""; }); b.addEventListener("pointerleave", () => { b.style.transform = ""; });
        b.addEventListener("click", (ev) => { ev.stopPropagation(); const t = fn(b); if (typeof t === "string") note.textContent = t; });
        bar.appendChild(b); return b;
      };
      const markWord = lastJudge && lastJudge.manual ? (v >= 50 ? "AI" : "Human") : "Auto";
      btn("\u25c7", "Mark: " + markWord, "Set it yourself: automatic, then human, then AI (SS)", () => { const cur = nowKey(); if (!cur || !lastJudge) return; if (curRelay && curRelay.on && curRelay.who) cycleMarkKey(nameKey(curRelay.who)); else cycleMark(cur.artist, lastJudge.cid); updateBadge(); renderPanel(); });
      btn("\u21bb", "Re-check", "Throw away the remembered result and run the whole check again", () => { recheck(); return "Checking again from scratch\u2026"; });
      btn("\u2606", "Save cover", "Add this song's cover to your art pool", () => artSave());
      btn("\u25a3", artMap()[artKey()] ? "Original" : "My art", artMap()[artKey()] ? "Show this song's own cover again" : "Show a picture from your art pool instead of this song's cover", () => { const t = artMap()[artKey()] ? artUse(false) : artUse(true); renderPanel(); return t; });
      btn("\u2691", "Report", "Tell us if this artist is AI or human: one tap, we add the details", () => {
        note.textContent = ""; note.appendChild(mk("div", "margin-bottom:6px;", "Is this artist AI or human?"));
        const row = mk("div", "display:flex;gap:8px;");
        const ch = (label, type, flex) => { const b = mk("div", "flex:" + flex + ";text-align:center;padding:10px 4px;border-radius:10px;cursor:pointer;font-weight:600;user-select:none;-webkit-user-select:none;background:" + HS(55, type ? 32 : 18, .5) + ";box-shadow:inset 0 0 0 1px " + HS(60, 75, .3) + ";", label);
          b.addEventListener("click", (ev) => { ev.stopPropagation(); if (!type) { note.textContent = ""; return; } note.textContent = "Sending\u2026"; sendReport(type, (m) => { note.textContent = m; }); }); row.appendChild(b); };
        ch("AI", "ai", 1); ch("Human", "human", 1); ch("Cancel", "", .6); note.appendChild(row);
      });
      const ub = btn("\u21e1", "Updates", "Check whether a newer version is on GitHub", () => { if (upd.list.length) { for (const u of upd.list) window.open(UPD_BASE + UPD_FILES[u.k], "_blank"); return; } checkUpdates(true); return "Checking for updates\u2026"; });
      const paintU = () => { const lab = ub.children[1]; lab.textContent = upd.list.length ? "Update!" : "Updates"; ub.style.boxShadow = "inset 0 0 0 1px " + (upd.list.length ? "#ffd479" : HS(60, 78, .22)); if (!upd.busy && upd.at && note.textContent.indexOf("Checking for updates") === 0) note.textContent = updText(); };
      upd.subs = upd.subs.slice(-2); upd.subs.push(paintU); paintU(); if (!upd.at && !upd.busy) checkUpdates(false);
      const strip0 = panel.querySelector("[data-izu=strip]"), anchor = strip0 || panel.firstChild;
      const wrap = mk("div", "margin:4px 0 6px;"); wrap.appendChild(bar); wrap.appendChild(note);
      panel.insertBefore(wrap, anchor ? anchor.nextSibling : null);
      // ---- technical details, folded away ----
      const tech = mk("div", "display:" + (panelTech ? "block" : "none") + ";margin-top:6px;"); tech.appendChild(info); tech.appendChild(mk("div", "margin-top:6px;font-size:11.5px;line-height:1.5;opacity:.75;", updText()));
      const tt = mk("div", "margin-top:16px;font-size:11px;font-weight:600;letter-spacing:1.6px;text-transform:uppercase;cursor:pointer;opacity:.7;", "Technical details " + (panelTech ? "\u25be" : "\u25b8"));
      tt.addEventListener("click", (ev) => { ev.stopPropagation(); const open = tech.style.display === "none"; panelTech = open; tech.style.display = open ? "block" : "none"; tt.textContent = "Technical details " + (open ? "\u25be" : "\u25b8"); reposition(); });
      techBox = tech; techTt = tt; }
    { const fl = flagOf(nowKey()); if (fl) panel.appendChild(mk("div", "margin-top:10px;font-size:12px;line-height:1.45;", "⚑ " + fl.t)); }
    { const sx = sheetOf(nowKey());
      if (sx && typeof v === "number") {
        const d = Math.round(sx.v) - v, ok = Math.abs(d) <= 15;
        panel.appendChild(mk("div", "margin-top:10px;font-size:12px;line-height:1.45;", (ok ? "✓ " : "⚠ ") + "Shared sheet: average " + Math.round(sx.v) + " from " + sx.n + " earlier check" + (sx.n === 1 ? "" : "s") + (ok ? ", it agrees with this score" : ", it differs by " + Math.abs(d) + (d > 0 ? " (the sheet says more AI)" : " (the sheet says more human)")) + (ok && sx.n >= 2 && lastJudge && !lastJudge.manual && lastJudge.oasFixed === undefined && isThin(aiState) ? ". That settles an incomplete check." : "")));
      } }
    panel.appendChild(mk("div", "margin-top:6px;opacity:.55;font-size:11.5px;", ((t) => matchMedia("(pointer:coarse)").matches ? t.replace("Shift+click", "Double-tap") : t)(curRelay && curRelay.on && curRelay.who ? "Shift+click the badge: mark the singer (" + curRelay.who + ") human > AI > automatic." : "Shift+click the badge to mark it yourself (SS): human > AI > automatic.")));
    if (techTt) { panel.appendChild(techTt); panel.appendChild(techBox); }
    // everything except the top bar and the Settings page forms the Score page; the tabs show one of the two
    const scorePg = mk("div", ""); for (const ch of [...panel.childNodes]) if (ch !== hdr && ch !== setPg) scorePg.appendChild(ch);
    panel.appendChild(scorePg); panel.appendChild(setPg); panel.__scorePg = scorePg; paintTabs();
  }
  function reposition() {
    if (!panel) return;
    const H = window.innerHeight, W = window.innerWidth;
    panel.style.maxHeight = Math.max(120, H - 16) + "px";
    panel.style.left = Math.max(8, Math.round((W - panel.offsetWidth) / 2)) + "px";
    panel.style.top = Math.min(Math.max(8, Math.round((H - panel.offsetHeight) / 2)), Math.max(8, H - panel.offsetHeight - 8)) + "px";
  }
  addEventListener("resize", () => { if (panel && panel.style.display !== "none") reposition(); });
  function showPanel() {
    if (!panel || !panel.isConnected) {
      panel = document.createElement("div"); panel.id = "izu-oas-panel";
      panel.style.cssText = "position:fixed;z-index:2147483647;width:min(540px,calc(100vw - 24px));max-height:calc(100vh - 16px);overflow:auto;font:13.5px/1.5 'YouTube Sans',Roboto,system-ui,sans-serif;color:#fff;border-radius:18px;padding:20px 24px 18px;box-sizing:border-box;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;";
      document.body.appendChild(panel);
    }
    renderPanel();
    panel.style.display = "block";
    reposition();                                                  // centred, never taller than the window (scrolls inside)
    panelSig = sigOf(nowKey(), lastJudge);
    badge.removeAttribute("title");                                // the small hover box would overlap the panel
  }
  let panelSig = "";
  const sigOf = (n, j) => { const SH = sheetOf(n); const Sx = n && aiState && aiState.key === n.key ? aiState : {}; return [n && n.key, j && j.oas, j && j.kind, j && (j.steps || []).length, Sx.status, (Sx.report || []).length, Object.keys(fails).length, skipAt, SH ? Math.round(SH.v) + "/" + SH.n : "", (flagOf(n) || {}).t || ""].join("|"); };
  function hidePanel() { panelSig = ""; if (panel) panel.style.display = "none"; if (lastJudge) updateBadge(); }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hidePanel(); });
  // The other script ("all in one") draws its own "✦ AI" badge and our badge hides behind it. Clicking that badge opens our panel too.
  const otherAi = (t) => { for (let e = t; e && e.id !== "ytm-np"; e = e.parentElement) if (e !== badge && e.parentElement && e.parentElement.parentElement && e.parentElement.parentElement.id === "ytm-np" && e.textContent.trim() === "✦ AI") return e; return null; };
  document.addEventListener("click", (e) => {
    if (otherAi(e.target) && lastJudge) { if (panel && panel.style.display !== "none") hidePanel(); else showPanel(); return; }
    if (panel && panel.style.display !== "none" && e.target !== badge && !panel.contains(e.target)) hidePanel();
  }, true);
  // The indicator: a square with a diamond inside. The 4 corner triangles light up with the score (all four = human, two = 50, none = AI);
  // the small square in the middle shows the number in the liquid colour. A little tag at the corner is used by the shared-sheet script ("x3").
  // ===== The indicator: eight triangles of the galaxy bar's lattice that re-arrange themselves with the score =====
  // core (grey/yellow) = the number; corners = lit while the song looks human; teal = the controls (click it); orange = the shared-sheet numbers.
  // Only OPACITY is animated by script (that runs on the graphics card); the re-arranging is a smooth clip-path move of each triangle.
  const GB = 27, GK = GB / 16, GH = GB * 0.866, GBW = 3 * GB, GBH = 2 * GH;
  const CORNERS = ["kTL", "kTR", "kBR", "kBL"];                        // lit order: top-left first, then clockwise
  const PNAMES = ["kTL", "kTR", "kBR", "kBL", "gU", "gD", "T", "O"];  // gU = the core (the number), gD stays hidden, T = gear, O = sheet number
  const APPLE = "cubic-bezier(.4,0,.2,1)";
  // every layout is cut from one lattice of equilateral triangles: x in "sides", y in "rows"; up(cx,row) / dn(cx,row) = a triangle centred at cx
  const up = (cx, r) => [cx, r, cx + .5, r + 1, cx - .5, r + 1], dn = (cx, r) => [cx - .5, r, cx + .5, r, cx, r + 1];
  const shr = (P, k) => { const n = P.length / 2; let cx = 0, cy = 0; for (let i = 0; i < n; i++) { cx += P[i * 2]; cy += P[i * 2 + 1]; } cx /= n; cy /= n; return P.map((v, i) => i % 2 ? cy + (v - cy) * k : cx + (v - cx) * k); };   // every piece is drawn a little smaller than its cell: a thin gap, like in the art
  const GAP = .9;
  const LAYOUTS = (() => {
    // 0 .. 9: four lit corners = two diamonds; the strip (gear, number, sheet) lies on top, a heart sits in the notch below the number
    const n4 = { kTL: up(1, 0), kTR: up(2, 0), kBR: dn(2, 1), kBL: dn(1, 1), gU: dn(1.5, 0), gD: null, T: dn(.5, 0), O: dn(2.5, 0), num: [1.5, .36], ic: [1.5, 1.64, .52, "heart"] };
    // 3 lit: the two corners beside the number and one below it
    const n3 = { kTL: dn(1, 0), kTR: dn(2, 0), kBR: dn(1.5, 1), kBL: null, gU: up(1.5, 0), gD: null, T: up(.5, 0), O: up(2.5, 0), num: [1.5, .7] };
    // 2 lit: just the strip: gear, corner, number, corner, sheet
    const n2 = { kTL: dn(1, .5), kTR: dn(2, .5), kBR: null, kBL: null, gU: up(1.5, .5), gD: null, T: up(.5, .5), O: up(2.5, .5), num: [1.5, 1.2] };
    // 1 lit: one big triangle: the number on top, gear / corner / sheet underneath
    const n1 = { kTL: dn(1.5, 1), kTR: null, kBR: null, kBL: null, gU: up(1.5, 0), gD: null, T: up(1, 1), O: up(2, 1), num: [1.5, .7] };
    // no lit corner: gear, number, sheet in one row; the AI chip above the number
    const n0 = { kTL: null, kTR: null, kBR: null, kBL: null, gU: dn(1.5, 1), gD: null, T: up(1, 1), O: up(2, 1), num: [1.5, 1.36], ic: [1.5, .5, .8, "chip"] };
    // a tag: two lit diamonds, the icon in the valley between them, the text in the number triangle
    const K = { kTL: up(1, 0), kTR: up(2, 0), kBR: dn(2, 1), kBL: dn(1, 1), gU: up(1.5, 1), gD: null, T: up(.5, 1), O: up(2.5, 1), num: [1.5, 1.7], ic: [1.5, .37, .56, "?"] };
    // vocaloid: the text needs room, so the number triangle widens into a trapezoid and the two lower corners step aside
    const Kv = Object.assign({}, K, { kBR: null, kBL: null, gU: [.5, 1, 2.5, 1, 2, 2, 1, 2] });
    return { n4, n3, n2, n1, n0, K, Kv };
  })();
  const layoutOf = (v) => v < 10 ? "n4" : v < 35 ? "n3" : v < 60 ? "n2" : v < 95 ? "n1" : "n0";
  const litOf = (key) => key === "n4" ? 4 : key === "n3" ? 3 : key === "n2" ? 2 : key === "n1" ? 1 : 0;
  const tagKey = (spec) => spec.bot === "vocaloid" ? "Kv" : "K";
  const keyOf = (spec) => spec.mode === "tag" ? tagKey(spec) : spec.mode === "num" ? layoutOf(spec.v) : "n4";
  const ICONS = {                                                       // little pictures (24 x 24), drawn with the colour of the song
    heart: [["path", { d: "M12 21s-7.6-4.7-9.7-9.3C.8 8.1 3 4.4 6.6 4.4c2.1 0 3.9 1.2 5.4 3 1.5-1.8 3.3-3 5.4-3 3.6 0 5.8 3.7 4.3 7.3C19.6 16.3 12 21 12 21z", fill: "currentColor" }]],
    head: [["circle", { cx: 12, cy: 8, r: 4.4, fill: "currentColor" }], ["path", { d: "M3.5 21c0-4.7 3.9-7.3 8.5-7.3s8.5 2.6 8.5 7.3z", fill: "currentColor" }]],
    chip: [["rect", { x: 5, y: 5, width: 14, height: 14, rx: 2.6, fill: "none", stroke: "currentColor", "stroke-width": 1.8 }],
      ["path", { d: "M9 2v3M12 2v3M15 2v3M9 19v3M12 19v3M15 19v3M2 9h3M2 12h3M2 15h3M19 9h3M19 12h3M19 15h3", stroke: "currentColor", "stroke-width": 1.6, "stroke-linecap": "round", fill: "none" }],
      ["text", { x: 12, y: 15.3, "text-anchor": "middle", "font-size": 8.6, "font-weight": 800, fill: "currentColor", "font-family": "Roboto,Arial,sans-serif", t: "AI" }]],
    notes: [["path", { d: "M9 17.5V5.5l10-2v12", stroke: "currentColor", "stroke-width": 1.9, fill: "none", "stroke-linejoin": "round" }], ["circle", { cx: 6.4, cy: 17.6, r: 2.9, fill: "currentColor" }], ["circle", { cx: 16.4, cy: 15.6, r: 2.9, fill: "currentColor" }]],
    disc: [["circle", { cx: 12, cy: 12, r: 10.5, fill: "currentColor" }], ["path", { d: "M10.2 16.6V8.6l5.6-1.4v7.4", stroke: "var(--izu-ib,#222)", "stroke-width": 1.7, fill: "none", "stroke-linejoin": "round" }], ["circle", { cx: 8.4, cy: 16.6, r: 2, fill: "var(--izu-ib,#222)" }], ["circle", { cx: 14, cy: 14.6, r: 2, fill: "var(--izu-ib,#222)" }]],
  };
  function gemIcon(b, kind) {
    if (b._ick === kind) return; b._ick = kind;
    const NS = "http://www.w3.org/2000/svg"; b._ic.textContent = "";
    if (!ICONS[kind]) return;
    const sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.style.cssText = "width:100%;height:100%;display:block;overflow:visible;";
    for (const [tg, at] of ICONS[kind]) { const e = document.createElementNS(NS, tg); for (const k in at) { if (k === "t") e.textContent = at[k]; else e.setAttribute(k, at[k]); } sv.appendChild(e); }
    b._ic.appendChild(sv);
  }
  function buildGem(b) {
    const mk = (css, par) => { const e = document.createElement("span"); e.style.cssText = css; par.appendChild(e); return e; };
    b.style.cssText = "flex:none;display:none;position:relative;width:" + GBW.toFixed(1) + "px;height:" + GBH.toFixed(1) + "px;margin:0 8px;cursor:pointer;pointer-events:auto;vertical-align:middle;";
    const TR = "clip-path .8s " + APPLE + ",opacity .55s " + APPLE + ",background-color .6s ease,background .6s ease";
    b._p = {};
    for (const nm of PNAMES) {
      const el = mk("position:absolute;inset:0;transition:" + TR + ";will-change:opacity;", b);
      const isK = nm[0] === "k", p = { el, dim: isK ? mk("position:absolute;inset:0;", el) : null, br: mk("position:absolute;inset:0;" + (isK ? "opacity:0;" : ""), el) };
      p.br.style.transition = "background-color .6s ease,background .6s ease"; if (p.dim) p.dim.style.transition = "background-color .6s ease";
      b._p[nm] = p; p.poly = (pts0) => { const pts = shr(pts0, GAP), q = pts.length < 8 ? pts.concat([pts[4], pts[5]]) : pts; el.style.clipPath = "polygon(" + [0, 2, 4, 6].map((k) => (q[k] * GB).toFixed(2) + "px " + (q[k + 1] * GH).toFixed(2) + "px").join(",") + ")"; };   // every piece has 4 corners so the shapes can morph into each other (a triangle repeats its last corner)
      p.poly(LAYOUTS.n4[nm] || LAYOUTS.n4.gU);
    }
    b._p.T.el.classList.add("izu-teal"); b._p.T.el.style.pointerEvents = "auto"; b._p.T.el.style.cursor = "pointer";
    b._gear = mk("position:absolute;left:0;top:0;transform:translate(-50%,-50%);pointer-events:none;display:flex;transition:left .8s " + APPLE + ",top .8s " + APPLE + ";", b);
    { const NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "-8 -8 16 16"); sv.style.cssText = "width:100%;height:100%;display:block;overflow:visible;";
      const c1 = document.createElementNS(NS, "circle"); c1.setAttribute("r", "5.6"); c1.setAttribute("fill", "none"); c1.setAttribute("stroke", "currentColor"); c1.setAttribute("stroke-width", "2.6"); c1.setAttribute("stroke-dasharray", "2.2 2.2");
      const c2 = document.createElementNS(NS, "circle"); c2.setAttribute("r", "4.2"); c2.setAttribute("fill", "currentColor");
      const c3 = document.createElementNS(NS, "circle"); c3.setAttribute("r", "1.8"); c3.setAttribute("fill", "var(--izu-gh,#2a8)"); b._gh = c3;
      sv.appendChild(c1); sv.appendChild(c2); sv.appendChild(c3); b._gear.appendChild(sv); }
    b._ic = mk("position:absolute;left:0;top:0;transform:translate(-50%,-50%);pointer-events:none;display:flex;opacity:0;transition:left .8s " + APPLE + ",top .8s " + APPLE + ",width .8s " + APPLE + ",height .8s " + APPLE + ",opacity .5s ease,color .6s ease;", b);
    b._lab = mk("position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;", b);   // hidden text: other scripts read the badge text (for example the "SS" mark)
    const tx = "position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;white-space:nowrap;font-family:'YouTube Sans',Roboto,sans-serif;font-weight:700;letter-spacing:.03em;line-height:1;pointer-events:none;transition:left .8s " + APPLE + ",top .8s " + APPLE + ",font-size .6s " + APPLE + ",opacity .5s ease,color .6s ease;";
    b._c = mk(tx + "color:#111;", b); b._c.className = "izu-ctr";
    b._c2 = mk(tx + "color:#2a0a1c;opacity:0;", b);
    b._tag = mk("position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;pointer-events:none;white-space:nowrap;font-family:'YouTube Sans',Roboto,sans-serif;font-weight:700;line-height:1;transition:left .8s " + APPLE + ",top .8s " + APPLE + ";", b); b._tag.className = "izu-tagslot";
  }
  // One colour for everything: the song's main colour (the same one the liquid uses). The pieces differ only in how light or deep that colour is.
  const gemCol = () => {
    let H = 45, A = 0.5;   // A: how colourful the cover is (grey cover = grey gem, like the liquid and the progress bar)
    try { const M = (typeof unsafeWindow !== "undefined" ? unsafeWindow : window).__izuMain; if (M && isFinite(M.h)) { H = Math.round(M.h); if (M.amt != null) A = Math.max(0, Math.min(1, M.amt)); } } catch (e) {}
    return [H, Math.round(92 * A), H, H, H, H];
  };
  function gemStop(b) { (b._anims || []).forEach((an) => { try { an.onfinish = null; an.cancel(); } catch (e) {} }); b._anims = []; }
  function gemColours(b, H, sat, Hc, tag) {                              // set the colours only when something really changed
    const sig = [H, sat].join("|"); if (b._csig === sig) return; b._csig = sig;
    const k = Math.min(1, sat / 92), sa = Math.round(Math.min(76, sat)), cs = Math.round(Math.min(88, sat + 12 * k)), K = (x) => Math.round(x * k);
    for (const nm of CORNERS) { b._p[nm].br.style.background = "hsl(" + H + "," + sa + "%,40%)"; b._p[nm].dim.style.background = "hsla(" + H + ","+K(35)+"%,20%,.6)"; }   // the lit corners: the deep shade of the song
    b._p.gU.br.style.background = "hsl(" + H + "," + cs + "%,78%)";                                    // the number: the lightest shade
    b._p.T.br.style.background = b._p.O.br.style.background = "hsl(" + H + "," + Math.max(0, cs - 6) + "%,68%)";  // gear and sheet number: a light shade, a touch deeper than the number
    b._c.style.color = "hsl(" + H + ","+K(80)+"%,10%)"; b._tag.style.color = "hsl(" + H + ","+K(80)+"%,10%)"; b._gear.style.color = "hsl(" + H + ","+K(55)+"%,14%)"; b._gear.style.setProperty("--izu-gh", "hsl(" + H + "," + Math.max(0, cs - 6) + "%,68%)");
    b._ic.style.color = "hsl(" + H + ","+K(85)+"%,82%)"; b._ic.style.setProperty("--izu-ib", "hsl(" + H + ","+K(45)+"%,16%)");
  }
  const gemNum = (b, el, txt, at, fs, col) => { if (el.textContent !== txt) el.textContent = txt; el.style.left = (at[0] * GB).toFixed(1) + "px"; el.style.top = (at[1] * GH).toFixed(1) + "px"; el.style.fontSize = fs + "px"; if (col) el.style.color = col; };
  const STEP = 340, FLASH = 1000;
  const kf = (arr, offs, ease) => arr.map((o, n) => ({ opacity: o, offset: offs[n], easing: ease || APPLE }));
  function gemAnim(b, el, arr, offs, dur, delay) { let an = null; try { an = el.animate(kf(arr, offs), { duration: dur, delay, fill: "both" }); } catch (e) {} if (an) b._anims.push(an); return an; }
  // width of a polygon (in sides) along the horizontal line y (in rows), and the middle / width / height of a piece
  const chordAt = (P, y) => { const n = P.length / 2; let lo = 1e9, hi = -1e9; for (let k = 0; k < n; k++) { const x1 = P[k * 2], y1 = P[k * 2 + 1], x2 = P[((k + 1) % n) * 2], y2 = P[((k + 1) % n) * 2 + 1]; if (y1 !== y2 && (y1 - y) * (y2 - y) <= 0) { const x = x1 + (y - y1) / (y2 - y1) * (x2 - x1); lo = Math.min(lo, x); hi = Math.max(hi, x); } } return hi > lo ? hi - lo : 0; };
  const pinfo = (P) => {
    const n = P.length / 2; let cx = 0, cy = 0, y0 = 1e9, y1 = -1e9; for (let k = 0; k < n; k++) { cx += P[k * 2]; cy += P[k * 2 + 1]; y0 = Math.min(y0, P[k * 2 + 1]); y1 = Math.max(y1, P[k * 2 + 1]); } cx /= n; cy /= n;
    return { cx, cy, chord: Math.max(0.1, chordAt(P, cy)) * GB, hgt: (y1 - y0) * GH };
  };
  // put every piece where it belongs for a spec; corners: lit ones bright, hidden ones gone. skipCorners: a corner animation is running, leave the corners alone
  function gemLay(b, spec, skipCorners) {
    const [H, sat, Hc, Hl, Hr, Hp] = gemCol(), tag = spec.mode === "tag", key = keyOf(spec), L = LAYOUTS[key], lit = spec.mode === "num" ? litOf(key) : tag ? 4 : 0;
    gemColours(b, H, sat, Hc, tag);
    for (const nm of PNAMES) {
      const p = b._p[nm], pts = L[nm], on = !!pts;
      if (pts) p.poly(pts);
      p.el.style.opacity = on ? (spec.mode === "fail" && nm[0] === "g" ? ".6" : "1") : "0";
      if (nm[0] === "k" && !skipCorners) {
        const isLit = tag ? on : on && CORNERS.indexOf(nm) < lit;
        p.br.style.opacity = isLit ? "1" : "0"; p.dim.style.opacity = isLit || !on ? "0" : "1";
      }
    }
    // the text in the number triangle is made as big as still fits (measured with the real font)
    // the text goes where the triangle is widest for it: try the big sizes first and slide the line up or down inside the shape until it fits
    const fit = (txt, maxFs, P, ty0) => {
      const cx = fit.cx || (fit.cx = document.createElement("canvas").getContext("2d")); let ys = [1e9, -1e9]; for (let k = 1; k < P.length; k += 2) { ys[0] = Math.min(ys[0], P[k]); ys[1] = Math.max(ys[1], P[k]); }
      for (let fs = maxFs; fs >= 4; fs -= 0.25) {
        cx.font = "700 " + fs + "px 'YouTube Sans',Roboto,sans-serif"; const tw = cx.measureText(txt).width, e = 0.56 * fs / GH; let best = null;
        for (let d = 0; d <= 0.08; d += 0.02) for (const sg of [1, -1]) { const ty = ty0 + sg * d; if (ty - e < ys[0] || ty + e > ys[1]) continue; const w = Math.min(chordAt(P, ty - e), chordAt(P, ty + e)) * GB - 2 * GK; if (tw <= w) { best = ty; break; } }
        if (best !== null) return [fs, best];
      }
      return [4, ty0];
    };
    const txt = tag ? spec.bot || "" : spec.mode === "num" ? String(spec.v) : spec.glyph || "";
    const ft = fit(txt, (tag ? 9 : 12) * GK, shr(L.gU, GAP), L.num[1]);
    gemNum(b, b._c, txt, [L.num[0], ft[1]], ft[0], null); b._c2.style.opacity = "0";
    b._c.style.opacity = spec.mode === "num" || tag || spec.mode === "fail" ? "1" : ".7";
    // the little picture: a heart for a human song, a chip for a sure AI, the tag's own symbol
    let kind = "";
    if (tag) kind = spec.top === "HC" ? "head" : spec.top === "AI" ? "chip" : spec.top === "𝄞" ? "notes" : "disc";
    else if (spec.mode === "num") kind = L.ic ? L.ic[3] : "";
    const ic = L.ic;
    if (kind && ic) { gemIcon(b, kind); const s = ic[2] * GB; b._ic.style.left = (ic[0] * GB).toFixed(1) + "px"; b._ic.style.top = (ic[1] * GH).toFixed(1) + "px"; b._ic.style.width = b._ic.style.height = s.toFixed(1) + "px"; b._ic.style.opacity = "1"; }
    else b._ic.style.opacity = "0";
    { const T = L.T;
      if (T) {
        const I = pinfo(shr(T, GAP)), sz = Math.max(6, Math.min(13 * GK, I.chord * 0.62));
        b._gear.style.left = (I.cx * GB).toFixed(1) + "px"; b._gear.style.top = (I.cy * GH).toFixed(1) + "px"; b._gear.style.width = sz.toFixed(1) + "px"; b._gear.style.height = sz.toFixed(1) + "px"; b._gear.style.opacity = "1";
      } else b._gear.style.opacity = "0";
    }
    // the shared-sheet number lives inside the sheet piece: put its slot at the middle of that piece and size the text to the piece
    const O = L.O;
    if (O) {
      const I = pinfo(shr(O, GAP));
      b._tag.style.left = (I.cx * GB).toFixed(1) + "px"; b._tag.style.top = (I.cy * GH).toFixed(1) + "px";
      b._tag.style.fontSize = Math.max(6, Math.min(11 * GK, I.hgt * 0.5, I.chord * 0.62)).toFixed(1) + "px";
    }
    if (b._lab.textContent !== " " + spec.label) b._lab.textContent = " " + spec.label;
  }
  // Waiting: the corners glow one after the other, lap after lap. When the answer is there at the start of the next lap, no extra lap is played:
  // the triangles re-arrange and the corners that belong to the score fade in with a soft double breath.
  function gemLap(b) {
    b._mode = "wait"; b._anims = []; let done = 0;
    CW.forEach((ci, k) => {
      const e = b._p[CORNERS[ci]], a1 = gemAnim(b, e.br, [0, 1, 0], [0, 0.38, 1], FLASH, k * STEP);
      const fin = () => { if (++done === 4) { if (b._tgt) gemSettle(b); else { gemStop(b); gemLap(b); } } };
      if (a1) a1.onfinish = fin; else setTimeout(fin, k * STEP + FLASH);
    });
  }
  const CW = [0, 1, 2, 3];                                         // clockwise from the top-left (the order in CORNERS)
  function gemSettle(b) {
    const spec = b._tgt; b._mode = "settle"; gemStop(b);
    gemLay(b, spec, true);                                           // everything slides into its new place; the number moves with it
    const key = keyOf(spec), lit = spec.mode === "tag" ? 4 : spec.mode === "num" ? litOf(key) : 0;
    let done = 0, total = 0;
    CORNERS.forEach((nm, ci) => {
      const e = b._p[nm], on = !!LAYOUTS[key][nm], isLit = on && (spec.mode === "tag" || ci < lit), d = ci * 140;
      if (isLit) { total++; const an = gemAnim(b, e.br, [0, 1, 0.6, 0.95, 1], [0, 0.28, 0.5, 0.72, 1], 2000, d); if (an) an.onfinish = () => { if (++done === total) gemEnd(b); }; else setTimeout(() => { if (++done === total) gemEnd(b); }, d + 2000); }
      else { e.dim.style.opacity = "0"; e.br.style.opacity = "0"; }
    });
    if (!total) setTimeout(() => { if (b._mode === "settle") gemEnd(b); }, 900);
  }
  function gemEnd(b) { gemStop(b); b._mode = "idle"; const a = b._tgt; b._tgt = null; if (a) paintGem(b, a); }
  function paintGem(b, spec) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { gemStop(b); b._mode = "idle"; b._tgt = null; gemLay(b, spec, false); return; }   // no motion wanted
    if (spec.mode === "pend") {
      b._tgt = null;
      if (b._mode === "settle") { gemStop(b); b._mode = "idle"; }
      gemLay(b, spec, b._mode === "wait");
      if (b._mode !== "wait") { gemStop(b); gemLap(b); }
      return;
    }
    if (b._mode === "wait" || b._mode === "settle") { b._tgt = spec; if (b._mode === "settle") gemLay(b, spec, true); return; }
    gemLay(b, spec, false);
  }
  // click the teal triangle: it unfolds into a strip of triangles with the controls (auto-skip on/off, the limit, details)
  function toggleStrip(b) {
    if (b._strip && b._strip.isConnected) { closeStrip(b); return; }
    const r = b.getBoundingClientRect(), [H, sat] = gemCol(), Hl = H, sa = Math.round(Math.min(76, sat)), tc = "hsl(" + Hl + "," + sa + "%,40%)";
    const st = document.createElement("div"); b._strip = st;
    st.style.cssText = "position:fixed;z-index:2147483000;left:" + Math.round(r.left) + "px;top:" + Math.round(r.bottom + 8) + "px;height:30px;display:flex;pointer-events:auto;transform-origin:0 50%;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45));";
    const SL = 9, CWd = 58, cells = [
      () => skipAt > 0 ? "AUTO ◆" : "AUTO ◇", () => "−", () => skipAt > 0 ? String(skipAt) : "off", () => "+", () => "Details"];
    const act = [() => { if (skipAt > 0) { try { GM_setValue("izuSkipLast", skipAt); } catch (e) {} setSkipAt(0); } else setSkipAt(+GM_getValue("izuSkipLast", 70) || 70); }, () => setSkipAt(Math.max(1, (skipAt || 71) - 5)), null, () => setSkipAt(Math.min(100, (skipAt || 65) + 5)), () => { closeStrip(b); showPanel(); }];
    const els = cells.map((f, i) => {
      const c = document.createElement("div"), up = i % 2 === 0;
      const w = CWd + (i === 4 ? 14 : 0);
      c.style.cssText = "position:relative;width:" + w + "px;height:30px;margin-left:" + (i ? -SL + 1 : 0) + "px;display:flex;align-items:center;justify-content:center;color:#fff;font:600 11px/1 'YouTube Sans',Roboto,sans-serif;letter-spacing:.02em;cursor:" + (act[i] ? "pointer" : "default") + ";user-select:none;" +
        "clip-path:polygon(" + (up ? SL + "px 0,100% 0," + (w - SL) + "px 100%,0 100%" : "0 0," + (w - SL) + "px 0,100% 100%," + SL + "px 100%") + ");background:" + tc + ";opacity:0;transition:background .25s ease,opacity .35s ease;";
      c.style.background = "linear-gradient(180deg,hsl(" + Hl + "," + sa + "%," + (i % 2 ? 38 : 46) + "%),hsl(" + Hl + "," + sa + "%," + (i % 2 ? 30 : 38) + "%))";
      const lab = document.createElement("span"); lab.textContent = f(); lab.style.cssText = "pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.4);"; c.appendChild(lab);
      if (act[i]) { c.addEventListener("click", (ev) => { ev.stopPropagation(); act[i](); els.forEach((x, k) => { x.firstChild.textContent = cells[k](); }); resetIdle(); }); c.addEventListener("mouseenter", () => { c.style.filter = "brightness(1.18)"; }); c.addEventListener("mouseleave", () => { c.style.filter = ""; }); }
      st.appendChild(c); return c;
    });
    document.body.appendChild(st);
    try { st.animate([{ transform: "scaleX(.1)", opacity: 0 }, { transform: "scaleX(1)", opacity: 1 }], { duration: 520, easing: APPLE }); } catch (e) {}
    els.forEach((c, i) => setTimeout(() => { c.style.opacity = "1"; }, 60 + i * 70));
    let idle = null; const resetIdle = () => { clearTimeout(idle); idle = setTimeout(() => closeStrip(b), 9000); }; resetIdle();
    const away = (ev) => { if (!st.contains(ev.target) && !b.contains(ev.target)) closeStrip(b); }, key = (ev) => { if (ev.key === "Escape") closeStrip(b); };
    document.addEventListener("mousedown", away, true); document.addEventListener("keydown", key, true);
    b._stripOff = () => { clearTimeout(idle); document.removeEventListener("mousedown", away, true); document.removeEventListener("keydown", key, true); };
  }
  function closeStrip(b) { const st = b._strip; if (!st) return; b._strip = null; if (b._stripOff) b._stripOff(); try { const an = st.animate([{ opacity: 1, transform: "scaleX(1)" }, { opacity: 0, transform: "scaleX(.1)" }], { duration: 260, easing: APPLE, fill: "forwards" }); an.onfinish = () => st.remove(); } catch (e) { st.remove(); } }
  // Without the all-in-one / phone script ("Original look") the diamond floats next to the song name in YouTube Music's own player bar.
  function stockHost() {
    const bar = document.querySelector("ytmusic-player-bar"); if (!document.body) return null;
    let h = document.getElementById("izu-stock-host");
    if (!h) { h = document.createElement("div"); h.id = "izu-stock-host"; h.style.cssText = "position:fixed;z-index:2147483000;display:flex;align-items:center;pointer-events:none;"; document.body.appendChild(h); }
    if (!bar) { h.style.left = "12px"; h.style.top = (innerHeight - 150) + "px"; h.style.height = "60px"; return h; }   // no player bar found: float bottom left
    const br = bar.getBoundingClientRect();
    let right = 0; const info = bar.querySelector(".content-info-wrapper") || bar.querySelector(".middle-controls");
    for (const el of bar.querySelectorAll(".content-info-wrapper .title, .content-info-wrapper .byline, .content-info-wrapper yt-formatted-string")) {
      try { const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect(); if (r.width > 0 && r.right > right) right = r.right; } catch (e) {}
    }
    if (!right && info) { const r = info.getBoundingClientRect(); right = r.left + Math.min(r.width, 160); }
    h.style.left = Math.round(Math.min(Math.max(right + 6, 8), innerWidth - 80)) + "px"; h.style.top = Math.round(br.top) + "px"; h.style.height = Math.round(br.height) + "px";
    return h;
  }
  function updateBadge() {
    const np = document.getElementById("ytm-np");
    // with the all-in-one / phone script the diamond sits in their song block; without them (the "Original look") it sits in YouTube Music's own player bar, after the artist line
    const row = np ? np.children[1] : stockHost();
    const n = nowKey();
    if (!row || !n) return;
    if (!badge || !badge.isConnected) {
      badge = document.createElement("span"); badge.id = "izu-verdict";
      buildGem(badge);
      badge.addEventListener("click", (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        if (ev.target && ev.target.closest && ev.target.closest(".izu-teal")) { const hd = document.documentElement; if (hd.hasAttribute("data-izu-ctl")) hd.removeAttribute("data-izu-ctl"); else hd.setAttribute("data-izu-ctl", "1"); return; }   // the gear (teal triangle): show / hide the controls bar of the galaxy script
        const touch = ev.pointerType === "touch" || (matchMedia && matchMedia("(pointer:coarse)").matches);
        const doMark = () => {
          const cur = nowKey();                                          // Shift+click (phone: double tap) = change the tag (SS, self set)
          if (!cur || !lastJudge) return;
          if (curRelay && curRelay.on && curRelay.who) cycleMarkKey(nameKey(curRelay.who));   // re-uploader: mark the singer
          else cycleMark(cur.artist, lastJudge.cid);
          updateBadge();
        };
        const toggle = () => { if (panel && panel.style.display !== "none") hidePanel(); else showPanel(); };
        if (ev.shiftKey) { doMark(); return; }
        if (!touch) { toggle(); return; }                                // plain click = details
        if (badge._tapT) { clearTimeout(badge._tapT); badge._tapT = 0; doMark(); return; }   // phone: second tap within .3 s = change the tag
        badge._tapT = setTimeout(() => { badge._tapT = 0; toggle(); }, 300);                  // phone: one tap = details
      }, true);
      badge.addEventListener("contextmenu", (ev) => { if (ev.target && ev.target.closest && ev.target.closest(".izu-teal")) { ev.preventDefault(); toggleStrip(badge); } }, true);   // right-click on the gear: auto-skip strip (AUTO, limit, Details)
      row.appendChild(badge);
    }
    if (badge.parentNode !== row) row.appendChild(badge);
    badge.style.zoom = np ? "" : ".62"; badge.style.margin = np ? "0 8px" : "0 4px";
    document.documentElement.setAttribute("data-izu-gem", "1");                 // the indicator is here: the other script hides its little "AI" pill
    const j = judge(n);
    lastJudge = j;
    try { const R = aiState && aiState.key === n.key && aiState.status === "done" ? aiState : null; if (R) document.documentElement.setAttribute("data-izu-found", n.key + "\t" + (R.report || []).filter((x) => x && x.st === "found").length); } catch (e) {}   // for the shared-sheet script: how many sources found something for this song
    const v = j.oas;
    try { const de = document.documentElement; if (typeof v === "number") de.setAttribute("data-izu-score", JSON.stringify({ t: n.title, v: Math.round(v), m: !!j.manual })); else de.removeAttribute("data-izu-score"); } catch (e) {}   // the phone script puts it on the lock screen
    const lbl = (j.voc ? "♪ Vocaloid" : typeof v === "number" ? oasLabel(v) : LOOK[j.kind][0]) + (j.manual ? " SS" : typeof v === "number" ? " IZU:OAS " + v : "") + (j.kind === "cover" ? " ♪" : "") + (j.warn ? " ⚠" : "");
    let spec;
    if (j.manual) spec = { mode: "tag", top: v >= 50 ? "AI" : "HC", bot: "ss", label: lbl };                 // you set it yourself: HC (human crafted) or AI, with "ss" under it
    else if (j.kind === "mix") spec = { mode: "tag", top: "𝄞", bot: "Mix", label: lbl };
    else if (j.voc) spec = { mode: "tag", top: "🎙", bot: "vocaloid", label: lbl };
    else if (typeof v === "number") spec = { mode: "num", v, label: lbl };
    else if (j.kind === "pending") spec = { mode: "pend", label: lbl };
    else spec = { mode: "fail", glyph: j.kind === "failed" ? "!" : j.kind === "cover" ? "♪" : "?", label: lbl };
    paintGem(badge, spec);
    badge.style.display = "inline-block";
    const fl = flagOf(n);
    curDetail = (fl ? "⚑ " + fl.t + "\n\n" : "") + (j.manual ? "SS (self set)\n\n" : typeof v === "number" ? "IZU:OAS " + v + " out of 100: " + oasWord(v) + "\n0 = human, 100 = AI\n\n" : "") + j.tip +
      (curRelay && curRelay.on && curRelay.who ? "\n\nRe-upload. Shift+click the badge: mark the singer (" + curRelay.who + ") human > AI > automatic." : HINT);
    badge.title = j.manual ? "SS = self set: you marked this as " + (v >= 50 ? "AI" : "human") + "\nClick for details. Shift+click to change it" : typeof v === "number" ? "IZU:OAS " + v + " out of 100\n0 = human, 100 = AI\nClick: details · Shift+click: set the tag (SS)" : j.tip.split("\n")[0];
    if (panel && panel.style.display !== "none") {        // redraw only when something really changed (a redraw every 0.7 s made lines flicker and wiped the number box while typing)
      if (sigOf(n, j) !== panelSig) showPanel();
    }
  }
  // ---------- AUTO-SKIP: songs scoring at or above your number are skipped ----------
  const SKIP_KEY = "izuSkipAt_v1";
  let skipAt = 0;                                            // 0 = off
  try { skipAt = Math.max(0, Math.min(100, Math.round(+GM_getValue(SKIP_KEY, 0)) || 0)); } catch (e) {}
  const setSkipAt = (v) => { skipAt = Math.max(0, Math.min(100, Math.round(+v) || 0)); skipChain = 0; try { GM_setValue(SKIP_KEY, skipAt); } catch (e) {} publishQ(); };
  let skipChain = 0, skipOkSince = 0, skipOkKey = "";
  function skipToast(msg) {
    let t = document.getElementById("izu-skip-toast");
    if (!t) { t = document.createElement("div"); t.id = "izu-skip-toast"; t.style.cssText = "position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:2147483647;padding:8px 16px;border-radius:999px;font:600 12px/1.3 'YouTube Sans',Roboto,sans-serif;color:#fff;background:rgba(30,20,40,.88);border:1px solid rgba(190,150,255,.5);box-shadow:0 6px 24px rgba(0,0,0,.45);backdrop-filter:blur(10px);pointer-events:none;transition:opacity .4s;max-width:80vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"; document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = "1";
    clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = "0"; }, 3500);
  }
  // Ways to go to the next song, tried in turn until the song really changes: the Next button, YouTube's own player command, the keyboard shortcut.
  const visible = (e) => { try { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled && e.getAttribute("aria-disabled") !== "true"; } catch (er) { return false; } };
  const NEXT_SELS = ["ytmusic-player-bar .next-button", "ytmusic-miniplayer .next-button", ".next-button", "tp-yt-paper-icon-button.next-button", "[aria-label='Next']", "[aria-label='Next song']", "[title='Next']", "[title='Next song']"];
  const skipWays = [
    () => { for (const sel of NEXT_SELS) for (const b of document.querySelectorAll(sel)) if (visible(b)) { b.click(); return "next button (" + sel + ")"; } return ""; },
    () => { try { const mp = document.getElementById("movie_player"); const raw = (mp && mp.wrappedJSObject) || mp; if (raw && typeof raw.nextVideo === "function") { raw.nextVideo(); return "player command"; } } catch (e) {} return ""; },
    () => { try { for (const t of ["keydown", "keyup"]) (document.activeElement && document.activeElement !== document.body && document.activeElement.nodeType === 1 ? document.body : document.body).dispatchEvent(new KeyboardEvent(t, { key: "N", code: "KeyN", keyCode: 78, which: 78, shiftKey: true, bubbles: true, cancelable: true })); return "keyboard shortcut"; } catch (e) {} return ""; },
  ];
  let skipTryKey = "", skipTries = 0, skipLast = 0;
  function autoSkipTick() {
    if (!skipAt) return;
    if (Date.now() - markStamp < 7000) return;          // you are still choosing a tag (human > AI > automatic): do not skip yet
    const n = nowKey(); if (!n) return;
    const done = aiState && aiState.key === n.key && aiState.status === "done";
    if (n.key !== skipTryKey) { skipTryKey = n.key; skipTries = 0; skipLast = 0; skipOkKey = n.key; skipOkSince = Date.now(); }
    if (!skipTries && skipChain && Date.now() - skipOkSince > 8000) skipChain = 0;     // a song that stayed on: the streak of skips is over
    if (skipTries >= 5 || Date.now() - skipLast < 2500) return;                         // retry every 2.5 s if the song did not change
    const j = judge(n), v = j.oas;
    if (typeof v !== "number" || v < skipAt) return;
    const sure = j.oasFixed !== undefined || (done && (!isThin(aiState) || sheetAgrees(n, v)));      // a check where many sources did not answer never skips a song
    if (!sure) return;
    if (!skipTries) {
      if (skipChain >= 8) { skipToast("Auto-skip paused: 8 songs in a row were at or above " + skipAt + ". Change the number in the IZU:OAS panel."); setSkipAt(0); return; }
      skipChain++;
      skipToast("Skipped “" + String(n.title).slice(0, 40) + "” (IZU:OAS " + v + " ≥ " + skipAt + ")");
    }
    skipLast = Date.now();
    let how = "";
    for (let k = 0; k < skipWays.length && !how; k++) how = skipWays[(skipTries + k) % skipWays.length]();
    skipTries++;
    console.log("[IZU] auto-skip attempt " + skipTries + ": " + (how || "no way to press Next found"));
  }
  setInterval(() => { try { trackCurrent(); autoSkipTick(); } catch (e) {} }, 500);
  publishQ();
  try { GM_registerMenuCommand("IZU: auto-skip number (0 = off)", () => { const r = prompt("Skip every song with IZU:OAS at or above this number (1-100). 0 = off.", String(skipAt)); if (r !== null) setSkipAt(r); }); } catch (e) {}


  // ---------- updates: the versions on GitHub against the ones installed on this device (all scripts that are installed here) ----------
  const UPD_BASE = "https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/";
  const UPD_FILES = { lookup: "ytm-izu-lookup.user.js", all: "ytm-izu-all-in-one.user.js", sheet: "ytm-izu-shared-sheet.user.js", phone: "ytm-izu-phone.user.js" };
  const UPD_NAMES = { lookup: "helper", all: "all-in-one", sheet: "shared sheet", phone: "phone script" };
  const upd = { at: 0, list: [], err: "", busy: false, note: "", subs: [] };
  const verNum = (v) => (String(v).match(/\d+(?:\.\d+)*/) || ["0"])[0].split(".").map(Number);
  const isNewer = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
  function myVersions() {
    const o = {}; try { o.lookup = GM_info.script.version; } catch (e) {}
    try { Object.assign(o, JSON.parse(document.documentElement.getAttribute("data-izu-ver") || "{}")); } catch (e) {}
    return o;
  }
  function updText() {
    if (upd.busy) return "Checking for updates...";
    if (upd.err) return "Update check failed (" + upd.err + ").";
    if (!upd.at) return "Updates: not checked yet.";
    const m = Math.round((Date.now() - upd.at) / 60000), when = m < 1 ? "just now" : m < 60 ? m + " min ago" : Math.round(m / 60) + " h ago";
    return upd.list.length ? "Update available: " + upd.list.map((u) => UPD_NAMES[u.k] + " " + u.from + " \u2192 " + u.to).join(", ") + (upd.note ? " (" + upd.note + ")" : "") : "Everything is up to date (checked " + when + ").";
  }
  const updTell = () => { for (const f of upd.subs.slice()) { try { f(); } catch (e) {} } };
  function checkUpdates(force) {
    if (upd.busy) return; upd.busy = true; upd.err = ""; updTell();
    try {
      GM_xmlhttpRequest({ method: "GET", url: UPD_BASE + "versions.json?t=" + Date.now(), timeout: 15000, headers: { "Cache-Control": "no-cache" },
        onload: (r) => {
          upd.busy = false;
          try {
            if (r.status !== 200) throw new Error("HTTP " + r.status);
            const rem = JSON.parse(r.responseText), mine = myVersions(); upd.list = []; upd.note = String(rem.note || "");
            for (const k of Object.keys(UPD_FILES)) if (mine[k] && rem[k] && isNewer(rem[k], mine[k])) upd.list.push({ k, from: String(mine[k]), to: String(rem[k]) });
            upd.at = Date.now();
            const sig = upd.list.map((u) => u.k + u.to).join(",");
            if (upd.list.length && (force || sig !== (load("izuUpdSeen").v || ""))) updToast(sig);
          } catch (e) { upd.err = String(e.message || e).slice(0, 60); }
          updTell();
        },
        onerror: () => { upd.busy = false; upd.err = "no connection"; updTell(); }, ontimeout: () => { upd.busy = false; upd.err = "timeout"; updTell(); } });
    } catch (e) { upd.busy = false; upd.err = "not allowed"; updTell(); }
  }
  function updToast(sig) {
    const old = document.getElementById("izu-upd-toast"); if (old) old.remove();
    const M = ytWin.__izuMain || {}, h = Math.round(M.h == null ? 250 : M.h), sa = Math.round(10 + 50 * (M.amt == null ? .5 : M.amt));
    const el = document.createElement("div"); el.id = "izu-upd-toast";
    el.style.cssText = "position:fixed;top:14px;right:14px;z-index:2147483600;max-width:min(360px,calc(100vw - 28px));padding:14px 16px;border-radius:18px;color:#fff;font:500 13px/1.45 system-ui,sans-serif;" +
      "background:linear-gradient(160deg,hsla(" + h + "," + sa + "%,20%,.88),hsla(" + h + "," + sa + "%,9%,.9));-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);" +
      "box-shadow:inset 0 0 0 1px hsla(" + h + "," + sa + "%,75%,.35),0 12px 36px rgba(0,0,0,.5);opacity:0;transform:translateY(-8px);transition:opacity .35s ease,transform .35s ease";
    const t = document.createElement("div"); t.style.cssText = "font-weight:700;font-size:14px;margin-bottom:4px"; t.textContent = "Update available"; el.appendChild(t);
    const b = document.createElement("div"); b.style.cssText = "opacity:.85;margin-bottom:10px"; b.textContent = upd.list.map((u) => UPD_NAMES[u.k] + " " + u.from + " \u2192 " + u.to).join("\n") + (upd.note ? "\n" + upd.note : ""); b.style.whiteSpace = "pre-line"; el.appendChild(b);
    const row = document.createElement("div"); row.style.cssText = "display:flex;gap:8px"; el.appendChild(row);
    const btn = (txt, strong, fn) => { const x = document.createElement("div"); x.textContent = txt; x.style.cssText = "padding:7px 14px;border-radius:12px;cursor:pointer;font-weight:600;background:" + (strong ? "hsla(" + h + "," + sa + "%,72%,.95);color:#111" : "rgba(255,255,255,.12)"); x.addEventListener("click", (ev) => { ev.stopPropagation(); fn(); }); row.appendChild(x); };
    const close = () => { el.style.opacity = "0"; el.style.transform = "translateY(-8px)"; setTimeout(() => el.remove(), 400); };
    btn("Update", true, () => { for (const u of upd.list) window.open(UPD_BASE + UPD_FILES[u.k], "_blank"); save("izuUpdSeen", { v: sig }); close(); });
    btn("Later", false, () => { save("izuUpdSeen", { v: sig }); close(); });
    (document.body || document.documentElement).appendChild(el); requestAnimationFrame(() => { el.style.opacity = "1"; el.style.transform = "none"; });
  }
  setTimeout(() => checkUpdates(false), 25000);
  setInterval(() => { if (Date.now() - upd.at > 6 * 3600 * 1000) checkUpdates(false); }, 10 * 60 * 1000);

  setInterval(() => { try { updateBadge(); } catch (e) {} }, 700);
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", __izuStart); else __izuStart();