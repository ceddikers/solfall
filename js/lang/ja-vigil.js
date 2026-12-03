// Solfall - Japanese (v3.3d): Oren, his ending, the corrupted skins, the Wardrobe and the signs on the road.
// See js/i18n.js and js/lang/glossary.md.
'use strict';
G.i18n.add({
  // ---------------------------------------------------------------- Oren (vigil.js, vigil-end.js)
  'OREN, THE LAST VIGIL': '最後の不寝番 オーレン',
  'Oren': 'オーレン',
  'GIVEN IN': '堕落',
  'He kept the dark in': '闇を内に封じし者',
  'five candles, still lit': '五本の蝋燭、いまだ消えず',
  'A knight holding himself shut': '己を押さえ込む騎士',
  'FELLED': '倒れた',
  'FALTERED': 'よろめいた',
  'Watch the hand on his wound. If it slips, the wound strikes after his blow. His helm tips up for high, down for low.': '傷口を押さえる手に注目。手が滑ると、攻撃の後に傷口からも攻撃が来る。兜が上を向けば上段、下を向けば下段。',
  'On all fours, his sword-leg says what is coming: planted, a lunge; lifted, a swing; scraping, a charge.': '四つん這いでは、脚代わりの剣が次の攻撃を示す。突き立てれば飛びかかり、持ち上げれば薙ぎ払い、引きずれば突進。',
  'His headlong run does not stop for the pillars. Let him hit one.': '猛進は柱の前でも止まらない。柱にぶつけてやろう。',
  'Oren kept his watch to the end.': 'オーレンは最後まで番を務めた。',
  'You carry his last flame.': 'その最後の灯を、あなたが運ぶ。',
  'The road is lit again.': '道に再び灯がともる。',
  // ---------------------------------------------------------------- the road and the last portal (finals.js, rest.js)
  '“Did you light those?”': '「あれを灯したのは、あんたか？」',
  '“Someone was here before you.”': '「あんたより先に、誰か来ていたよ」',
  'Open. It is dark inside. Someone is waiting.': '開いている。中は暗い。誰かが待っている。',
  // ---------------------------------------------------------------- what a win gives (ui.js, hub.js, feats.js)
  'He pounces a fourth time in Rampage.': '「暴走」で4回目の飛びかかりが加わる。',
  'Five candles over {0} in the Hall of Echoes.': '残響の回廊の{0}の上に、五本の蝋燭。',
  'The {0} skin for {1}.': '{1}のスキン「{0}」。',
  'Wear it': '身につける',
  'Win a run with {0} to unlock a second weapon': '{0}でランを制覇すると第二の武器が解放される',
  'Win a run with {0} to unlock': '{0}でランを制覇すると解放',
  'Win a run with {0} on Standard or Merciless to unlock a second weapon': '{0}で「ふつう」か「無慈悲」のランを制覇すると第二の武器が解放される',
  'Win a run with {0} on Standard or Merciless to unlock': '{0}で「ふつう」か「無慈悲」のランを制覇すると解放',
  'Five for five': '五つの灯',
  'Turn all five flames gold without being hit': '攻撃を受けずに五つの炎をすべて金色に変える',
  'Win in under 5:00': '5:00以内に勝つ',
  // ---------------------------------------------------------------- the Wardrobe (closet.js, costumes.js, hub.js, index.html)
  'Their own colours': '本来の色',
  'Worn': '着用中',
  'Wear': '着る',
  'Try an attack': '攻撃を試す',
  'The Wardrobe': '衣装棚',
  'Wardrobe': '衣装棚',
  'Reach {0} mastery with {1} ({2} so far)': '{1}の熟練度を{0}にする（現在{2}）',
  'Beat Oren with {0}': '{0}でオーレンを倒す',
  'Not yet met': 'まだ出会っていない',
  'Beat Ascension +1 with {0}': '{0}でアセンション+1を制覇する',
  'open': '開く',
});

(function () {
  // the Journal (js/journal-data.js), by id
  const JA = {
    cuts: ['不寝番の三連', '上から斬り下ろし、その勢いで斬り上げ、最後に胸の高さへ深く突く。'],
    vow: ['墜ちる誓い', '跳び上がり、剣から降ってくる。着地点から棘が一列に走る。合図：しゃがむときに手が滑ると、棘の列が壁から折り返し、最初の列の隙間に生える。'],
    spill: ['溢れ出す闇', '内なる闇を抑えきれず、左右の床から棘が突き出す。合図：兜が下を向けばすぐ近くに生え、アリーナの端が安全。上を向けば遠くに生え、すぐ隣が安全。'],
    breath: ['止めた息', '剣を掲げて息を止め、蝋燭の炎が低く縮む。体力を2奪う一撃。合図：どれだけ長く縮んでいても、炎が再び立ち上がった直後に振り下ろす。'],
    waxfall: ['蝋の雨', '頭を垂れると蝋燭が燃え上がり、燃える蝋が左右へ弧を描いて飛び散る。落ちた場所はしばらく燃える。空中の蝋を斬れば火だまりはできない。消えた蝋燭が多いほど隙間が広がる。'],
    backlash: ['背の棘', '背後に居続ける相手への反撃。振り向かずに蝋燭が揺れ、その間から背中の棘が突き出す。'],
    flame: ['借りた灯', '蝋燭の炎を手に取って放り投げる。落ちた場所に燃える蝋だまりが残る。合図：続けて二つ取れば二つ投げる。二つ目は、そのとき相手がいる場所へ飛ぶ。'],
    weeping: ['黒い涙', '距離を取り続ける相手への反撃。傷口から黒い涙が湧き、宙に浮かんでから追ってくる。斬れば消せる。'],
    upwell: ['湧き上がる闇', '頭上に居続ける相手への反撃。真下の床に闇が集まって追いかけ、止まると塔のように噴き上がる。2回続く。'],
    reach: ['伸びる腕', '傷口から黒い腕が伸びてつかみ、引き寄せる。引き込まれると体力を1失う。合図は兜。上を向けばジャンプの高さに来るので、立っていれば頭上を通り過ぎる。下を向けば床に沿って来る。'],
    dark: ['追う闇', '闇の一部が離れ、床を這って追ってくる。止まると、そこから棘が突き出す。3回続く。'],
    procession: ['葬列', '落ち着いた足取りで2、3歩進み、一歩ごとに胸の高さへ突く。合図：手が滑っていると、最後の突きで腕が伸び、はるか遠くまで届く。'],
    rampage: ['暴走', '3回続けて飛びかかる。毎回、跳んだ瞬間に相手がいた場所を狙う。最後は高く跳び、床を砕く。'],
    thrash: ['大暴れ', '5回激しく剣を振り、そのたびに体が引きずられる。最後は足をすくわれて倒れ込む。'],
    headlong: ['猛進', '床を引っかき、前も見ずにアリーナの端まで走る。立っている柱にぶつかると柱を倒して気絶し、瓦礫が足場として残る。柱がなければ向きを変えて駆け戻る。'],
    howl: ['咆哮', 'かつてのように二本足で立ち上がり、叫ぶ。棘が何列も突き出すが、列の間には立てる隙間がある。合図は触手。後ろに流れていればオーレンから外へ、大きく広がっていれば壁から内へ進む。'],
    stilts: ['竹馬歩き', '脚代わりの剣で4回続けて突き、前進する。毎回、相手が立つ場所を狙う。合図：最後の突きの前に身震いすると、深く刺しすぎて抜けなくなる。'],
    overhang: ['頭上の影', '跳び上がって姿を消し、頭上を這い回る。真下に落ちる黒い滴で居場所がわかる。合図は滴。止まるとすぐ、最後の滴が落ちた場所へ降ってくる。'],
    plough: ['地を裂く剣', '剣を前に出し、アリーナの端まで身を投げ出す。合図は脚代わりの剣。床を引きずっていれば床沿いに来るので、跳び越えるかダッシュですり抜ける。持ち上がっていれば宙を飛び、床にいれば頭上を通り過ぎる。'],
    blackflames: ['黒い炎', '五つの黒い炎が蝋燭を離れて頭上に並び、一つずつ飛び込んでくる。合図：次に来る炎は先に膨らむ。向かってくる炎を斬れば消える。'],
    pivot: ['剣の軸', '前方に剣を突き立て、それを軸に体ごと飛び越えて反対側に着地する。弧の頂点の真下は安全。合図：身をかがめる間、剣は刺さったまま。剣を放さずにもう一度かがめば、また戻ってくる。'],
    crown: ['触手の冠', '頭上に居続ける相手への反撃。背中が逆立ち、触手が扇状に真上へ突き出す。'],
    retch: ['黒い嘔吐', '距離を取り続ける相手への反撃。えずいて黒い塊を吐き、一列に次々と落とす。空中で斬れば消せる。合図は頭。低ければ近くから外へ、高ければ遠くから内へ順に落ちる。'],
    slump: ['偽りの崩れ', '倒されたように崩れ落ち、動かなくなる。近づけば噛みつき、離れていれば飛びかかる。合図は目。本当に倒れたときは、兜の奥に金色の光が戻って揺れる。暗いままなら待ち伏せしている。'],
  };
  G.i18n.patch(() => {
    const J = (G.JOURNAL || {}).vigil || {};
    for (const a in JA) if (J[a]) { J[a].name = JA[a][0]; J[a].text = JA[a][1]; }
    for (const h in G.VIGIL_COSTUME) Object.assign(G.VIGIL_COSTUME[h], { name: '堕落', note: 'ひび割れた黒い鎧。黒く燃える一本の蝋燭と、金色の片目。' });
    const r = G.relicDef('candle');
    if (r) Object.assign(r, { name: '最後の蝋燭', desc: '五つの灯がともり、一つにつき与ダメージ+5%。攻撃を受けると一つ消え、ジャスト回避で一つともる。' });
    G.relics.AWAKE.candle = ['灯一つにつき+7%になる。', '回復すると灯が二つともる。', '灯一つにつき+9%になる。戦闘で最初に攻撃を受けても灯は消えない。'];
  });
})();
