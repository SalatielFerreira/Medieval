'use strict';
// Amantes: casado (ou namorando), o herói pode ter casos às escondidas com outras pessoas solteiras.
//  · na conversa com alguém de amizade e romance 50+: "💋 Propor um caso" (no lugar de "Pedir em namoro");
//  · com quem já é amante: "🌙 Encontro às escondidas" (um por dia: romance e amizade sobem) e "💔 Terminar o caso";
//  · cada encontro tem chance de ser descoberto (maior com mais amantes), e todo mês um boato pode chegar ao cônjuge;
//    descoberto, o cônjuge perde romance e amizade; se o casamento esfriar demais, ele pede o divórcio sozinho;
//  · com o cônjuge que sabe: "🙏 Prometer largar os casos" (termina todos e recupera um pouco do romance);
//  · amante esquecido (sem encontro há um mês) esfria e pode terminar; sem cônjuge nem namoro, o amante pode virar
//    namoro normal ("Pedir em namoro").
//  · gente casada também: com quem é casado com outra pessoa o romance vira "encanto" (sobe com paquera, elogio e
//    presente) e o caso sai com amizade 50+ e encanto 70+ (não precisa você ter alguém). O caso não acaba porque a
//    pessoa é casada, e pode dar filho. Raramente o cônjuge dela(e) descobre (2% por encontro, 1% por mês, 15% num
//    bebê): a casa do cônjuge traído declara guerra à sua família — menos o seu amante, que nunca ataca você;
//    com amizade 90+ e encanto 100 dá para "💍 Convencer a largar o marido/a esposa": ela(e) se separa e fica com você
//    (namoro, se você não tiver ninguém; senão continua amante) — e a casa do cônjuge abandonado vai à guerra.
// Estado: p.lover (true), p.loverDay (desde quando), p.meetDay (último encontro); no cônjuge, p.knowsLover (id);
// no cônjuge traído de um amante casado, p.cuckold (true: já sabe).
const Lovers = {
  RISK_MEET: 0.1,     // chance de ser visto em cada encontro (+5% por amante a mais)
  RISK_MONTH: 0.08,   // chance por amante de o boato chegar ao cônjuge no mês
  WED_MEET: 0.02, WED_MONTH: 0.01, WED_BABY: 0.15, // o cônjuge do amante casado descobrir (raro)
  WED_ROM: 70,        // encanto para propor um caso a quem é casado
  list() { return G.people.filter(p => p.alive && p.lover); },
  partner() { return Society.partner(); },
  isLover(p) { return !!(p && p.alive && p.lover); },
  // casado(a) com outra pessoa (viva)?
  wed(p) { const s = p && typeof p.spouse === 'number' ? G.people[p.spouse] : null; return s && s.alive ? s : null; },
  // quem pode virar amante: adulto do outro sexo, sem ser da família; solteiro só se o herói tem alguém
  canAsk(p) {
    if (!p || !p.alive || p.lover || p.kin || p.capanga || p.dating || p.engaged || p.rank === 'child' || !People.isAdult(p) || P.age < 16 || p.sex === P.sex) return false;
    if (this.wed(p)) return true;
    const pt = this.partner();
    return !!pt && pt !== p && p.spouse === null;
  },
  ask(p) {
    if (!this.canAsk(p)) return { text: 'Isso não é apropriado!', note: '' };
    const sp = this.wed(p), need = sp ? this.WED_ROM : 50;
    if (p.aff < 50 || p.rom < need) return { text: sp ? `Eu sou ${p.sex === 'f' ? 'casada' : 'casado'}... o que você está pensando?` : 'Você já tem alguém... e nem nos conhecemos tão bem assim.', note: `Precisa de amizade 50+ e ${sp ? `encanto ${need}+` : 'romance 50+'}.` };
    const t = p.trait, chance = 0.5 + (p.rom - need) / 100 + (t === 'romantico' ? 0.2 : 0) - (t === 'leal' ? 0.35 : 0) - (t === 'desconfiado' ? 0.15 : 0) - (sp ? 0.1 : 0);
    if (Math.random() > chance) {
      People.addAff(p, -10); p.rom = Math.max(0, p.rom - 10);
      const caught = !sp && Math.random() < 0.25 && this.caught(p, 'proposta');
      return { text: sp ? U.pick(['Não! Eu tenho um lar.', 'Isso só traria desgraça para nós dois.', 'Se alguém souber disso...']) : U.pick(['Você é comprometido! Não vou ser a outra pessoa.', 'Não... isso só traria problemas.', 'Volte para casa, é lá o seu lugar.']), note: `Recusou o caso: amizade −10, ${sp ? 'encanto' : 'romance'} −10.${caught ? ' E a história chegou aos ouvidos de quem não devia.' : ''}` };
    }
    p.lover = true; p.loverDay = G.day; p.meetDay = G.day;
    Progress.diary(`💋 Começou um caso com ${People.full(p)}.`);
    UI.banner(`💋 ${p.name} é ${p.sex === 'f' ? 'sua amante' : 'seu amante'}`);
    return { text: U.pick(['Ninguém pode saber... mas sim.', 'Vai ser o nosso segredo.', 'Eu também não paro de pensar em você.']), note: `💋 Agora ${People.full(p)} é ${p.sex === 'f' ? 'sua amante' : 'seu amante'}. Cuidado: quanto mais encontros e amantes, maior a chance de alguém descobrir.` };
  },
  meet(p) {
    if (!this.isLover(p)) return null;
    if (p.meetDay === G.day && p.loverDay !== G.day) return { text: 'Hoje não... já nos arriscamos demais.', note: 'Um encontro por dia.' };
    p.meetDay = G.day;
    const r = U.rint(6, 10); p.rom = Math.min(100, p.rom + r); People.addAff(p, 4);
    if (typeof Mind !== 'undefined' && Mind.feel) Mind.feel(p, 'joy', 40);
    const risk = this.RISK_MEET + Math.max(0, this.list().length - 1) * 0.05;
    const caught = Math.random() < risk && this.caught(p, 'encontro');
    const cuck = this.wed(p) && Math.random() < this.WED_MEET && this.cuckold(p, 'encontro');
    return { text: U.pick(['Achei que você não vinha...', 'Aqui ninguém nos vê.', 'Fica mais um pouco.']), note: `🌙 Encontro às escondidas: ${this.wed(p) ? 'encanto' : 'romance'} +${r}, amizade +4.${caught ? ' 👀 Mas alguém viu vocês dois juntos!' : ''}${cuck ? ` ⚔️ E ${cuck.name} pegou vocês dois!` : ''}` };
  },
  end(p, quiet) {
    if (!p || !p.lover) return null;
    p.lover = false; p.rom = Math.max(0, p.rom - 30);
    if (!quiet) People.addAff(p, -20);
    Progress.diary(`💔 Terminou o caso com ${People.full(p)}.`);
    return { text: U.pick(['Eu sabia que um dia ia acabar...', 'Então volte para quem você escolheu.', 'Foi bom enquanto durou.']), note: '💔 O caso terminou: amizade −20, romance −30.' };
  },
  // o cônjuge (ou quem namora você) descobre
  caught(p, how) {
    const pt = this.partner(); if (!pt || !pt.alive || pt === p) return false;
    pt.knowsLover = p.id; pt.rom = Math.max(0, pt.rom - 30); People.addAff(pt, -25);
    if (typeof Mind !== 'undefined' && Mind.feel) Mind.feel(pt, 'sad', 80);
    Society.rep('clero', -4, 'adultério');
    const vi = p.home && p.home.type === 'village' ? p.home.idx : -1;
    if (vi >= 0) Rumors.atV(vi, `Dizem que ${G.name} anda se encontrando com ${p.name} às escondidas...`);
    const wed = pt.spouse === 'player';
    UI.msg(`💔 ${pt.name} descobriu o seu caso com ${p.name}${how === 'boato' ? ' por um boato' : ''}: romance −30, amizade −25.`, 'bad', true);
    if (pt.rom <= 10) {
      if (wed) { Society.divorce(pt); UI.msg(`💔 ${pt.name} não aguentou e pediu o divórcio.`, 'bad', true); }
      else { People.breakUp(pt); UI.msg(`💔 ${pt.name} terminou o namoro com você.`, 'bad', true); }
      pt.knowsLover = undefined;
    }
    return true;
  },
  // o cônjuge do amante casado descobre a traição: a casa dele(a) declara guerra à sua família (o amante não)
  cuckold(p, how) {
    const sp = this.wed(p); if (!sp || sp.cuckold) return null;
    sp.cuckold = true;
    if (typeof Mind !== 'undefined' && Mind.feel) Mind.feel(sp, 'anger', 90);
    const keep = p.aff, f = Families.of(sp);
    sp.aff = Math.min(sp.aff, -45); People.addAff(sp, -10); // chega a −50: a casa declara guerra (Court.npcWar)
    if (sp.aff > -50) Court.npcWar(sp);
    p.aff = keep; p.hostile = false;
    const vi = p.home && p.home.type === 'village' ? p.home.idx : -1;
    if (vi >= 0) Rumors.atV(vi, `${sp.name} descobriu que ${sp.sex === 'm' ? 'a mulher' : 'o marido'} anda com ${G.name}... vai correr sangue.`);
    Society.rep('clero', -3, 'adultério');
    UI.msg(`⚔️ ${People.full(sp)} descobriu o caso ${how === 'bastardo' ? '(o bebê não se parece nada com ele)' : how === 'boato' ? 'por um boato' : 'com os próprios olhos'}: ${f && !f.player ? `a ${Families.name(f)} está em guerra com você` : 'jurou vingança'} — menos ${p.name}, que continua do seu lado.`, 'bad', true);
    Progress.diary(`⚔️ ${People.full(sp)} descobriu o caso com ${People.full(p)}.`);
    return sp;
  },
  // com tudo no máximo: o amante casado larga o cônjuge e fica com você
  canLeave(p) { return this.isLover(p) && !!this.wed(p); },
  leave(p) {
    const sp = this.wed(p); if (!this.isLover(p) || !sp) return null;
    const who = sp.sex === 'm' ? 'o meu marido' : 'a minha esposa';
    if (p.aff < 90 || p.rom < 100) return { text: `Largar ${who}? Você ainda não me deu motivos para tanto...`, note: 'Precisa de amizade 90+ e encanto 100 (no máximo).' };
    if (p.leaveDay === G.day) return { text: 'Me dê tempo para pensar...', note: 'Uma conversa dessas por mês.' };
    p.leaveDay = G.day;
    const chance = 0.65 + (p.trait === 'romantico' ? 0.2 : 0) - (p.trait === 'leal' ? 0.3 : 0);
    if (Math.random() > chance) { p.rom = Math.max(0, p.rom - 10); return { text: U.pick(['Eu não consigo... ainda não.', 'E as crianças? O que vão dizer de mim?']), note: 'Ainda não quis se separar: encanto −10. Tente de novo no mês que vem.' }; }
    this.cuckold(p, 'fuga');
    p.spouse = null; if (sp.spouse === p.id) sp.spouse = null;
    if (p.maidenFam !== undefined && Families.get(p.maidenFam)) { p.fam = p.maidenFam; p.maidenFam = undefined; if (p.maiden) { p.surname = p.maiden; p.maiden = undefined; } }
    Society.rep('clero', -5, 'separação');
    const free = !this.partner();
    if (free) { p.lover = false; p.dating = true; }
    Progress.diary(`💍 ${People.full(p)} largou ${People.full(sp)} para ficar com você.`);
    UI.banner(`💍 ${p.name} largou ${sp.sex === 'm' ? 'o marido' : 'a esposa'} por você`);
    return { text: `Está feito. Deixei ${who}. Agora sou só ${P.sex === 'f' ? 'sua' : 'seu'}... e que venham as consequências.`, note: `💍 ${p.name} se separou de ${sp.name}${free ? ' e agora namora você' : ' e continua sendo seu caso (agora livre)'}. A casa de ${sp.name} não perdoa: guerra contra a sua família. −5 com o clero.` };
  },
  // com o cônjuge que sabe: terminar todos os casos
  forgive(sp) {
    const ls = this.list(); ls.forEach(q => this.end(q));
    sp.knowsLover = undefined; sp.rom = Math.min(100, sp.rom + 15); People.addAff(sp, 10); Society.attention(sp);
    return { text: 'Vou acreditar em você... mais uma vez.', note: `🙏 Você terminou ${ls.length === 1 ? 'o caso' : `os ${ls.length} casos`}: ${sp.name} recupera romance +15 e amizade +10.` };
  },
  monthTick() {
    for (const p of this.list()) {
      // casou com você: o caso acaba (casado com outra pessoa, continua às escondidas)
      if (p.spouse === 'player' || p.dating || p.engaged) { p.lover = false; continue; }
      if ((p.meetDay || 0) < G.day - 30) {
        p.rom = Math.max(0, p.rom - 8);
        if (p.rom < 30) { this.end(p, true); UI.msg(`💔 ${p.name} cansou de esperar e terminou o caso.`, 'bad', true); continue; }
      }
      if (Math.random() < this.RISK_MONTH) this.caught(p, 'boato');
      if (this.wed(p) && Math.random() < this.WED_MONTH) this.cuckold(p, 'boato');
    }
    // sem ninguém: o cônjuge que sabia esquece
    const pt = this.partner(); if (pt && pt.knowsLover !== undefined && !this.list().length && Math.random() < 0.3) pt.knowsLover = undefined;
  },
};

{
  // conversa: as ações
  const ac0 = Lifesim.acts.bind(Lifesim);
  Lifesim.acts = function (p, acts) {
    ac0(p, acts);
    // com quem é casado(a) com outra pessoa não existe namoro: só o caso
    if (Lovers.wed(p)) { const i = acts.findIndex(a => a[0] === 'date'); if (i >= 0) acts.splice(i, 1); }
    if (Lovers.canAsk(p)) {
      const i = acts.findIndex(a => a[0] === 'date'); const a = ['aCase', '💋 Propor um caso'];
      if (i >= 0) acts.splice(i, 1, a); else acts.push(a);
    }
    if (Lovers.isLover(p)) {
      // com cônjuge ou namoro, o amante não vira namoro (só quando o herói ficou sem ninguém)
      if (Lovers.partner()) { const i = acts.findIndex(a => a[0] === 'date'); if (i >= 0) acts.splice(i, 1); }
      acts.push(['aMeet', '🌙 Encontro às escondidas']);
      const sp = Lovers.wed(p); if (sp) acts.push(['aLeave', `💍 Convencer a largar ${sp.sex === 'm' ? 'o marido' : 'a esposa'}`]);
      acts.push(['aEnd', '💔 Terminar o caso']);
    }
    if (p === Lovers.partner() && p.knowsLover !== undefined && Lovers.list().length) acts.push(['aSorry', '🙏 Prometer largar os casos']);
  };
  const tka0 = UI.talkAct.bind(UI);
  UI.talkAct = function (d) {
    if (!d || !['aCase', 'aMeet', 'aEnd', 'aSorry', 'aLeave'].includes(d.op)) return tka0(d);
    const p = People.get(+d.id); if (!p) return;
    const r = d.op === 'aCase' ? Lovers.ask(p) : d.op === 'aMeet' ? Lovers.meet(p) : d.op === 'aEnd' ? Lovers.end(p) : d.op === 'aLeave' ? Lovers.leave(p) : Lovers.forgive(p);
    this.showTalk(p.id, r);
  };
  // o rótulo e a ficha
  const rl0 = People.relation.bind(People);
  People.relation = function (p) { return p && p.lover && p.alive && !p.kin && p.spouse !== 'player' && !p.dating ? { text: p.sex === 'f' ? 'Sua amante' : 'Seu amante', col: '#e0508a' } : rl0(p); };
  const lc0 = Lifesim.chips.bind(Lifesim);
  Lifesim.chips = function (p) {
    const out = lc0(p);
    if (p.knowsLover !== undefined && p === Lovers.partner()) { const q = G.people[p.knowsLover]; if (q) out.unshift(`<span class="tag" style="background:#5a1010">💔 Sabe do caso com ${UI.esc(q.name)}</span>`); }
    return out;
  };
  if (typeof Social !== 'undefined' && Social.marital) {
    const mr0 = Social.marital.bind(Social);
    Social.marital = function (p) { return p.lover && p.alive && p.spouse !== 'player' && !p.dating ? `💋 ${p.sex === 'f' ? 'Sua amante' : 'Seu amante'}${Lovers.wed(p) ? ' (casad' + (p.sex === 'f' ? 'a)' : 'o)') : ''}` : mr0(p); };
  }
  // romance (encanto) também com quem é casado(a) com outra pessoa — mas namoro e casamento, não
  const cr0 = People.canRomance.bind(People);
  People.canRomance = function (p) { return cr0(p) || (!!p && p.alive && this.isAdult(p) && P.age >= 16 && !p.kin && p.rank !== 'child' && p.sex !== P.sex && !!Lovers.wed(p)); };
  const dt1 = People.date.bind(People);
  People.date = function (p, ...a) { if (Lovers.wed(p)) return { text: `Eu sou ${p.sex === 'f' ? 'casada' : 'casado'}!`, note: 'Com gente casada só existe o caso (💋 Propor um caso).' }; return dt1(p, ...a); };
  // a casa em guerra não conta o seu amante: ele(a) nunca ataca você
  const ep0 = Court.enemyPerson.bind(Court);
  Court.enemyPerson = function (p) { return !!p && !p.lover && ep0(p); };
  // na ficha de quem é casado(a) com outra pessoa, o romance se chama encanto
  const st0 = UI.showTalk.bind(UI);
  UI.showTalk = function (id, ...a) {
    const r = st0(id, ...a); const p = People.get(+id);
    if (p && Lovers.wed(p)) for (const s of document.querySelectorAll('.tk2 .rbar > span')) if (s.textContent === 'Romance') s.textContent = 'Encanto';
    return r;
  };
  // namorar o amante (quando o herói ficou sem ninguém): o caso vira namoro
  const dt0 = People.date.bind(People);
  People.date = function (p, ...a) { const r = dt0(p, ...a); if (p && p.dating) p.lover = false; return r; };
  // morte e fim do namoro/casamento: limpa as marcas
  const bu0 = People.breakUp.bind(People);
  People.breakUp = function (p, ...a) { const r = bu0(p, ...a); if (p) p.knowsLover = undefined; return r; };
  // o mês
  const mt0 = Lifesim.monthTick.bind(Lifesim);
  Lifesim.monthTick = function () { mt0(); try { Lovers.monthTick(); } catch (e) { console.error(e); } };
}

// ====================================================================== bastardos: filhos com os amantes
// Num encontro às escondidas com um amante do outro sexo pode vir um bebê (12%):
//  · a amante engravida (p.preg.father = 'player'): o bebê nasce na casa dela, com o sobrenome e a família dela —
//    é o seu filho bastardo (p.bastard, pais: você e ela); o boato corre a vila e o cônjuge pode descobrir;
//  · a heroína engravida do amante (G.family.bastardOf): o bebê nasce com você, como os outros filhos, mas o pai é o
//    amante (e o cônjuge pode desconfiar no parto);
//  · na conversa com o bastardo: "👑 Reconhecer como seu filho" — entra na sua família (sobrenome, casa e herança; até
//    os 18 vem morar com você), mas o clero e a nobreza torcem o nariz e o cônjuge não gosta.
const Bastards = {
  CHANCE: 0.12,
  mine(p) { return !!p && p.bastard === true && (p.parents || []).includes('player'); },
  list() { return G.people.filter(p => p.alive && this.mine(p)); },
  // a mãe do bebê: a amante, ou a heroína
  fertile(m) { return m === 'player' ? P.sex === 'f' && P.age >= 16 && P.age <= 45 && !G.family.dueDay : m.sex === 'f' && m.age >= 16 && m.age <= 45 && !m.preg && m.alive; },
  tryConceive(lover) {
    if (!lover || lover.sex === P.sex || Math.random() >= this.CHANCE) return null;
    const mom = P.sex === 'f' ? 'player' : lover;
    if (!this.fertile(mom)) return null;
    if (mom === 'player') {
      Birth.startPlayer(); G.family.bastardOf = lover.id;
      return `🤰 Você está grávida de ${lover.name}. Nasce em ${Birth.LEN} meses.`;
    }
    Birth.conceive(lover, 'player'); lover.preg.bastard = true;
    return `🤰 ${lover.name} está grávida de você. O bebê nasce em ${Birth.LEN} meses.`;
  },
  // o parto da amante
  deliver(m) {
    m.preg = null;
    const sex = Math.random() < 0.5 ? 'm' : 'f', name = U.pick(sex === 'm' ? NAMES_M : NAMES_F);
    const c = People.create({ name, sex, age: 0, rank: 'child', civ: m.civ, home: Object.assign({}, m.home), surname: m.surname, fam: m.fam, hair: Math.random() < 0.5 ? P.hairBase : m.hair, parents: ['player', m.id] });
    c.bastard = true; c.met = true; c.aff = 30; m.children.push(c.id);
    if (typeof Mind !== 'undefined') Mind.feel(m, 'joy', 60);
    const vi = m.home && m.home.type === 'village' ? m.home.idx : -1;
    if (vi >= 0) Rumors.atV(vi, `${People.full(m)} teve ${sex === 'm' ? 'um menino' : 'uma menina'}... e dizem que o pai é ${G.name}!`);
    Progress.diary(`👶 Nasceu ${name}, ${sex === 'm' ? 'seu filho bastardo' : 'sua filha bastarda'} com ${People.full(m)}.`);
    UI.banner(`👶 ${m.name} teve ${sex === 'm' ? 'um filho seu' : 'uma filha sua'}`);
    UI.msg(`👶 ${People.full(m)} deu à luz ${sex === 'm' ? 'o seu filho bastardo' : 'a sua filha bastarda'}, ${name}. Na conversa você pode reconhecer a criança como sua.`, 'gold', true);
    if (Lovers.partner() && Math.random() < 0.5) Lovers.caught(m, 'bastardo');
    if (Lovers.wed(m) && Math.random() < Lovers.WED_BABY) Lovers.cuckold(m, 'bastardo');
    return c;
  },
  // reconhecer como filho: entra na sua família
  recognize(p) {
    if (!this.mine(p) || p.kin) return null;
    p.kin = 'child'; p.recognized = true;
    if (p.surname !== G.surname) { p.maiden = p.maiden || p.surname; p.surname = G.surname; }
    if (p.fam !== undefined && p.fam !== G.playerFam) p.maidenFam = p.fam; p.fam = G.playerFam;
    if (p.age >= 18) p.grown = true; else { p.home = { type: 'player' }; p.civ = -1; }
    People.addAff(p, 25);
    Society.rep('clero', -5, 'filho bastardo'); Society.rep('nobreza', -3);
    const sp = Society.spouse(); let extra = '';
    if (sp && sp.alive && !(p.parents || []).includes(sp.id)) { sp.rom = Math.max(0, sp.rom - 20); People.addAff(sp, -15); extra = ` ${sp.name} não gostou nada (romance −20).`; }
    Progress.add('children'); Progress.diary(`👑 Reconheceu ${p.name} como ${p.sex === 'f' ? 'filha' : 'filho'}.`);
    return { text: p.age >= 6 ? 'Então... você é mesmo meu pai? Eu sempre soube!' : '*sorri e estende os bracinhos*', note: `👑 ${p.name} agora é ${p.sex === 'f' ? 'sua filha' : 'seu filho'} reconhecid${p.sex === 'f' ? 'a' : 'o'}: leva o sobrenome ${G.surname}, entra na herança${p.age < 18 ? ' e vem morar com você' : ''}. −5 com o clero, −3 com a nobreza.${extra}` };
  },
};

{
  // o encontro pode dar um bebê
  const mt0 = Lovers.meet.bind(Lovers);
  Lovers.meet = function (p) {
    const r = mt0(p); if (!r || !p.lover || p.meetDay !== G.day || /Um encontro por dia/.test(r.note || '')) return r;
    const b = Bastards.tryConceive(p); if (b) r.note += ' ' + b;
    return r;
  };
  // o parto da amante (o do herói continua no Birth)
  const bm0 = Birth.monthTick.bind(Birth);
  Birth.monthTick = function () {
    bm0();
    for (const m of G.people) if (m.alive && m.preg && m.preg.bastard && G.day >= m.preg.due) { try { Bastards.deliver(m); } catch (e) { console.error(e); } }
  };
  // uma gravidez do casal (ou o bebê do amante que não vingou e uma gravidez nova) não leva a marca do amante
  const sp0 = Birth.startPlayer.bind(Birth);
  Birth.startPlayer = function (...a) { G.family.bastardOf = undefined; return sp0(...a); };
  // a heroína grávida do amante: o pai do bebê é ele
  const gb0 = Game.birth.bind(Game);
  Game.birth = function (name, sex) {
    const lv = G.family.bastardOf !== undefined ? G.people[G.family.bastardOf] : null; G.family.bastardOf = undefined;
    const before = G.people.length; const r = gb0(name, sex); if (!lv) return r;
    const c = G.people[before]; if (!c || c.name !== name) return r;
    const sp = Society.spouse(); if (sp) sp.children = sp.children.filter(id => id !== c.id);
    c.parents = ['player', lv.id]; c.bastard = true; c.recognized = true; if (Math.random() < 0.5) c.hair = lv.hair; lv.children.push(c.id);
    Progress.diary(`👶 ${name} é ${sex === 'f' ? 'filha' : 'filho'} de ${People.full(lv)}.`);
    if (sp && sp.alive && sp.sex !== 'f' && Math.random() < 0.4) Lovers.caught(lv, 'bastardo');
    if (Lovers.wed(lv) && Math.random() < Lovers.WED_BABY) Lovers.cuckold(lv, 'bastardo');
    return r;
  };
  const sb0 = UI.showBirth.bind(UI);
  UI.showBirth = function (...a) {
    const r = sb0(...a); const lv = G.family.bastardOf !== undefined ? G.people[G.family.bastardOf] : null;
    const p = lv && document.querySelector('#birth .birthbox p'); if (p) p.textContent = `${lv.name} e ${G.name} receberam ${this.babySex === 'm' ? 'um filho' : 'uma filha'} saudável (em segredo).`;
    return r;
  };
  // na conversa
  const ac1 = Lifesim.acts.bind(Lifesim);
  Lifesim.acts = function (p, acts) { ac1(p, acts); if (Bastards.mine(p) && !p.kin && p.alive) acts.push(['aRecog', `👑 Reconhecer como ${p.sex === 'f' ? 'sua filha' : 'seu filho'}`]); };
  const tka1 = UI.talkAct.bind(UI);
  UI.talkAct = function (d) { if (!d || d.op !== 'aRecog') return tka1(d); const p = People.get(+d.id); if (!p) return; this.showTalk(p.id, Bastards.recognize(p)); };
  const rl1 = People.relation.bind(People);
  People.relation = function (p) {
    if (p && Bastards.mine(p) && !p.kin) return { text: p.sex === 'f' ? 'Sua filha bastarda' : 'Seu filho bastardo', col: '#e0a050' };
    return rl1(p);
  };
  const lc1 = Lifesim.chips.bind(Lifesim);
  Lifesim.chips = function (p) {
    const out = lc1(p);
    if (p.preg && p.preg.bastard) out.unshift(`<span class="tag" style="background:#7a1a4a">🤰 Grávida de você</span>`);
    if (Bastards.mine(p) && p.recognized && p.kin) out.unshift(`<span class="tag" style="background:#6a4a10">👑 Bastard${p.sex === 'f' ? 'a' : 'o'} reconhecid${p.sex === 'f' ? 'a' : 'o'}</span>`);
    return out;
  };
}
// na árvore da família: os bastardos aparecem entre os seus filhos (com o sobrenome da mãe) e o cartão diz de quem são
if (typeof Arvore !== 'undefined') {
  const cd1 = Arvore.card.bind(Arvore);
  Arvore.card = function (q, o) {
    const h = cd1(q, o); if (!Bastards.mine(q)) return h;
    const other = G.people[(q.parents || []).find(id => id !== 'player')];
    const t = `<i class="av-t bast">${q.recognized && q.kin ? '👑 reconhecid' + (q.sex === 'f' ? 'a' : 'o') : '🌙 bastard' + (q.sex === 'f' ? 'a' : 'o')}${other ? ' · de ' + UI.esc(other.name) : ''}</i>`;
    return h.includes('<span class="av-tags">') ? h.replace('<span class="av-tags">', '<span class="av-tags">' + t) : h.replace('</small></span>', `</small><span class="av-tags">${t}</span></span>`);
  };
}
