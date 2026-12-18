/* =====================================================================
   AGENDA FÁCIL by DayIA  ·  servidor (Google Apps Script)
   ---------------------------------------------------------------------
   UMA planilha só para todos os negócios. Cada negócio se cadastra
   sozinho na página "Criar minha agenda" e recebe o próprio link.
   Você controla tudo pela aba "Negocios" (coluna situacao):
     teste     → funciona até a data da coluna teste_ate
     ativo     → cliente pagante, funciona normalmente
     cortesia  → funciona sempre, sem cobrança e sem nenhum aviso
     suspenso  → o link e o painel mostram "fale com a DayIA"

   Instalação (uma vez só):
   1. Crie uma planilha Google em branco chamada "Agenda Fácil".
   2. Extensões > Apps Script. Apague o que estiver lá e cole este arquivo.
   3. Selecione a função "configurar" e clique em Executar (autorize).
   4. Implantar > Nova implantação > App da Web
        Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa
   5. Copie o endereço que termina em /exec.
   ===================================================================== */

var VERSAO_SISTEMA = "2.9";
var ABAS = {
  Negocios:     ["n","nome","segmento","situacao","teste_ate","criado","dono","whatsapp_dono","email_dono","senha","telefone","endereco","instagram","email_aviso","dias","abre","fecha","intervalo_ini","intervalo_fim","passo","antecedencia","cancelar_ate","observacao","marketing","lancamento_ate","pago_ate","valor_mensal","limite_dia"],
  Agendamentos: ["negocio","id","criado","ini","fim","quando","cliente","tel","email","pet","servico","servico_nome","prof","prof_nome","preco","status","origem","obs","conversa","recado_novo","chave","promo"],
  Servicos:     ["negocio","id","nome","minutos","preco","ativo"],
  Equipe:       ["negocio","id","nome","ativo"],
  Bloqueios:    ["negocio","id","prof","ini","fim","quando","motivo"],
  Config:       ["chave","valor","explicacao"],
  Clientes:     ["negocio","id","nome","tel","email","aniversario","pet","origem","criado","nao_receber"],
  Promocoes:    ["negocio","id","tipo","servicos","desconto","de","ate","horas","ativo","criado"],
  Envios:       ["negocio","tel","tipo","canal","quando"]
};
var MIN = 60000, DIA = 86400000;
var MODELOS = {
  manicure: { serv: [["Manicure",40,35],["Pedicure",50,40],["Pé e mão",80,70],["Esmaltação em gel",60,80],["Design de sobrancelhas",30,40],["Alongamento em fibra",150,180],["Manutenção do alongamento",90,120]], dias: "2,3,4,5,6", abre: "09:00", fecha: "19:00", alm: ["12:00","13:00"] },
  estetica: { serv: [["Limpeza de pele",60,150],["Drenagem linfática",50,120],["Massagem relaxante",60,130],["Design de sobrancelhas",30,45],["Depilação a laser",30,90],["Peeling",45,180]], dias: "1,2,3,4,5,6", abre: "08:00", fecha: "19:00", alm: ["12:00","13:00"] },
  medico:   { serv: [["Primeira consulta",50,300],["Consulta",30,250],["Retorno",20,0],["Pequeno procedimento",40,200]], dias: "1,2,3,4,5", abre: "08:00", fecha: "18:00", alm: ["12:00","13:30"] },
  odonto:   { serv: [["Avaliação",30,0],["Limpeza",45,180],["Restauração",60,250],["Clareamento",90,600],["Manutenção de aparelho",30,150]], dias: "1,2,3,4,5,6", abre: "08:00", fecha: "18:00", alm: ["12:00","13:00"] },
  psico:    { serv: [["Primeira sessão",60,180],["Sessão individual",50,160],["Sessão de casal",80,250],["Sessão online",50,150]], dias: "1,2,3,4,5", abre: "08:00", fecha: "21:00", alm: ["12:00","13:00"] },
  salao:    { serv: [["Corte masculino",30,45],["Barba",30,35],["Corte + barba",60,70],["Corte feminino",60,90],["Escova",45,60],["Coloração",120,180]], dias: "2,3,4,5,6", abre: "09:00", fecha: "20:00", alm: ["13:00","14:00"] },
  pet:      { serv: [["Banho (porte pequeno)",60,60],["Banho (porte grande)",90,90],["Banho e tosa",120,110],["Tosa higiênica",40,45],["Consulta veterinária",30,150]], dias: "1,2,3,4,5,6", abre: "08:00", fecha: "18:00", alm: ["12:00","13:00"] },
  fisio:    { serv: [["Avaliação",60,150],["Sessão de fisioterapia",50,120],["Pilates",50,90],["RPG",50,130]], dias: "1,2,3,4,5,6", abre: "07:00", fecha: "20:00", alm: ["12:00","13:00"] },
  outro:    { serv: [["Atendimento",60,100]], dias: "1,2,3,4,5", abre: "09:00", fecha: "18:00", alm: ["12:00","13:00"] }
};

/* ---------------- instalação (uma vez só) ---------------- */
function configurar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Abra este script a partir da planilha (Extensões > Apps Script).");
  PropertiesService.getScriptProperties().setProperty("PLANILHA", ss.getId());
  Object.keys(ABAS).forEach(function (nome) {
    var sh = ss.getSheetByName(nome) || ss.insertSheet(nome);
    if (sh.getLastRow() === 0) {
      sh.appendRow(ABAS[nome]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, ABAS[nome].length).setFontWeight("bold").setBackground("#0E2238").setFontColor("#FFFFFF");
    }
  });
  var cfg = ss.getSheetByName("Config");
  var padrao = [
    ["dias_teste", "30", "Quantos dias de teste grátis cada negócio novo ganha"],
    ["cadastro_aberto", "SIM", "SIM = qualquer negócio pode criar a agenda pelo site · NÃO = só você cadastra"],
    ["email_admin", "", "Seu e-mail: recebe aviso a cada negócio novo que se cadastrar"],
    ["whatsapp_dayia", "5519999389118", "WhatsApp que aparece para negócios com teste vencido ou suspensos"],
    ["fuso_minutos", "-180", "Fuso horário (Brasília = -180). Não mexa."],
    ["proximo_id", "1", "Uso interno (não mexa)"],
    ["link_base", "", "Preenchido sozinho"],
    ["push_chave", "", "Chave do OneSignal: avisos no celular mesmo com o app fechado (cole aqui a chave)"],
    ["dias_carencia", "5", "Dias de tolerância depois do vencimento antes de pausar a agenda"]
  ];
  var tem = cfg.getDataRange().getValues().map(function (r) { return r[0]; });
  padrao.forEach(function (p) { if (tem.indexOf(p[0]) < 0) cfg.appendRow([p[0], txt_(p[1]), p[2]]); });
  cfg.autoResizeColumns(1, 3);
  // a Ilumine-se já entra pronta, como cortesia
  if (!negocio_("ilumine-se", true)) {
    criarNegocio_({ n: "ilumine-se", nome: "Ilumine-se", segmento: "manicure", situacao: "cortesia", dono: "Palmira Pastor", senha: "1234",
      servicos: [["Manicure",40,35],["Pedicure",50,40],["Pé e mão",80,70],["Esmaltação em gel",60,80],["Design de sobrancelhas",30,40],["Sobrancelha com henna",40,50],["Alongamento em fibra",150,180],["Manutenção do alongamento",90,120]] });
  }
  var sobra = ss.getSheetByName("Página1") || ss.getSheetByName("Sheet1");
  if (sobra && sobra.getLastRow() === 0 && ss.getSheets().length > 6) ss.deleteSheet(sobra);
  garantirAbas_(true);
  instalarRotina_();
  MailApp.getRemainingDailyQuota();
  return "Pronto! Agora faça a implantação como App da Web.";
}

/* ---------------- entrada ---------------- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.acao) return responder_(executar_(p));
  return ContentService.createTextOutput("Agenda Fácil by DayIA · servidor funcionando (versão " + VERSAO_SISTEMA + ").");
}
function doPost(e) {
  var d = {};
  try { d = JSON.parse(e.postData.contents || "{}"); } catch (x) { return responder_({ erro: "Pedido inválido." }); }
  return responder_(executar_(d));
}
function responder_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function executar_(d) {
  try { garantirAbas_(); var f = ACOES[d.acao]; if (!f) return { erro: "Ação desconhecida." }; return f(d); }
  catch (x) { return { erro: String(x && x.message || x) }; }
}

var ACOES = {
  /* ======== PAINEL DA DAYIA (controle das clientes e pagamentos) ======== */
  adminCodigo: function () {
    var adm = cfgVal_("email_admin") || "dayaraujoia@gmail.com";
    limite_("adm_cod", 5, 900, "Muitos pedidos de código. Aguarde 15 minutos.");
    var cod = String(Math.floor(100000 + Math.random() * 900000));
    CacheService.getScriptCache().put("ADM_COD", cod, 600);
    enviar_(adm, "Seu código do Painel DayIA: " + cod, "<p>Seu código para entrar no <b>Painel DayIA</b> é:</p><p style='font-size:28px;font-weight:bold;letter-spacing:4px'>" + cod + "</p><p>Ele vale por 10 minutos. Se não foi você que pediu, ignore este e-mail.</p>", "DayIA");
    return { ok: true, email: adm.replace(/^(.{2}).*(@.*)$/, "$1***$2") };
  },
  adminEntrar: function (d) {
    tentativa_("adm");
    var c = CacheService.getScriptCache(), cod = c.get("ADM_COD");
    if (!cod || String(d.codigo || "").trim() !== cod) { errou_("adm"); throw new Error("Código incorreto ou vencido. Peça um novo."); }
    acertou_("adm"); c.remove("ADM_COD");
    var tk = Utilities.getUuid();
    PropertiesService.getScriptProperties().setProperty("ADM_TK_" + tk, String(Date.now() + 30 * DIA));
    return { ok: true, token: tk };
  },
  adminLista: function (d) {
    admin_(d);
    var ags = linhas_("Agendamentos"), cont = {};
    ags.forEach(function (a) { var k = String(a.negocio).toLowerCase(); cont[k] = (cont[k] || 0) + 1; });
    return { ok: true, carencia: Number(cfgVal_("dias_carencia")) || 5, negocios: linhas_("Negocios").map(function (N) {
      var n = String(N.n).toLowerCase(), L = liberado_(N);
      return { n: n, nome: String(N.nome), segmento: String(N.segmento || ""), dono: String(N.dono || ""), whatsapp: String(N.whatsapp_dono || N.telefone || ""), email: String(N.email_dono || ""),
        situacao: String(N.situacao || "").toLowerCase().trim(), teste_ate: dataDe_(N.teste_ate), pago_ate: dataDe_(N.pago_ate), valor: Number(String(N.valor_mensal || "").replace(",", ".")) || 0,
        criado: dataDe_(N.criado), agendamentos: cont[n] || 0, liberado: L.ok, estado: L.situacao };
    }) };
  },
  adminPagou: function (d) {
    admin_(d);
    return comTrava_(function () {
      var N = negocio_(String(d.alvo || "").toLowerCase()), meses = Math.max(1, Math.min(12, Number(d.meses) || 1));
      var hoje = inicioDia_(Date.now()), atual = dataDe_(N.pago_ate), emDia = atual && atual >= hoje - (Number(cfgVal_("dias_carencia")) || 5) * DIA;
      var escolhida = Number(d.base) || 0, baseT = emDia ? atual : (escolhida && escolhida > hoje - 120 * DIA && escolhida < hoje + 60 * DIA ? escolhida : hoje);
      var b = new Date(baseT + 12 * 3600000); b.setMonth(b.getMonth() + meses);
      var campos = { situacao: "ativo", pago_ate: legivel_(b.getTime()).slice(0, 10) };
      if (d.valor !== undefined && d.valor !== "") campos.valor_mensal = String(d.valor);
      atualizarNeg_(N.n, campos); tocar_(N.n);
      return { ok: true, pago_ate: dataDe_(campos.pago_ate) };
    });
  },
  adminSituacao: function (d) {
    admin_(d);
    var sit = String(d.situacao || ""), ok = ["ativo", "teste", "cortesia", "suspenso"];
    if (ok.indexOf(sit) < 0) throw new Error("Situação inválida.");
    return comTrava_(function () {
      var N = negocio_(String(d.alvo || "").toLowerCase()), campos = { situacao: sit };
      if (d.valor !== undefined && d.valor !== "") campos.valor_mensal = String(d.valor);
      if (d.pago_ate) campos.pago_ate = legivel_(Number(d.pago_ate) + 12 * 3600000).slice(0, 10);
      atualizarNeg_(N.n, campos); tocar_(N.n);
      return { ok: true };
    });
  },
  adminSair: function (d) { if (d.token) PropertiesService.getScriptProperties().deleteProperty("ADM_TK_" + d.token); return { ok: true }; },

  ping: function () { return { ok: true, versao: VERSAO_SISTEMA, cadastro: sim_(cfgVal_("cadastro_aberto")) }; },
  sair: function (d) { encerrarSessao_(d.token); return { ok: true }; },

  /* guarda o aparelho para receber avisos com o app fechado */
  pushReg: function (d) {
    if (d.token) { pushGuardar_("N_" + sessao_(d), d.sub); }
    else {
      var N = negocio_(d.n);
      (d.lista || []).slice(0, 10).forEach(function (x) { try { var a = daCliente_(N, x); pushGuardar_("A_" + N.n + "_" + a.id, d.sub); } catch (e) {} });
    }
    return { ok: true, ativo: !!pushChave_() };
  },

  /* ======== CADASTRO DE NEGÓCIO NOVO ======== */
  cadastro: function (d) {
    if (!sim_(cfgVal_("cadastro_aberto"))) throw new Error("O cadastro de novas agendas está fechado. Fale com a DayIA pelo WhatsApp.");
    limite_("cadastro", 10, 3600, "Muitos cadastros agora. Tente de novo mais tarde.");
    var c = d.dados || {};
    var nome = lim_(c.nome, 60), dono = lim_(c.dono, 60), senha = String(c.senha || "");
    if (!nome) throw new Error("Coloque o nome do seu negócio.");
    if (!dono) throw new Error("Coloque o seu nome.");
    if (String(c.whatsapp || "").replace(/\D/g, "").length < 10) throw new Error("Coloque o seu WhatsApp com DDD.");
    if (senha.length < 4) throw new Error("A senha precisa ter pelo menos 4 caracteres.");
    var seg = MODELOS[c.segmento] ? c.segmento : "outro";
    return comTrava_(function () {
      var base = slug_(nome) || "agenda", n = base, i = 2;
      var todos = linhas_("Negocios").map(function (x) { return String(x.n).toLowerCase(); });
      while (todos.indexOf(n) >= 0) n = base + "-" + (i++);
      var dias = Number(cfgVal_("dias_teste")) || 30;
      criarNegocio_({ n: n, nome: nome, segmento: seg, situacao: "teste", teste_ate: Date.now() + dias * DIA, dono: dono,
        whatsapp_dono: lim_(c.whatsapp, 30), email_dono: lim_(c.email, 120), telefone: lim_(c.whatsapp, 30), email_aviso: lim_(c.email, 120), senha: senha });
      if (d.base) setCfg_("link_base", String(d.base).split("?")[0].split("#")[0]);
      var adm = cfgVal_("email_admin");
      if (/@/.test(adm)) enviar_(adm, "🎉 Novo cadastro na Agenda Fácil: " + nome,
        "<p><b>" + esc_(nome) + "</b> (" + esc_(seg) + ") criou uma agenda.</p><p>Responsável: " + esc_(dono) + "<br>WhatsApp: " + esc_(c.whatsapp) + "<br>E-mail: " + esc_(c.email) + "</p><p>Situação: teste por " + dias + " dias. Para mudar, use a aba Negocios da planilha.</p>", "Agenda Fácil");
      var lk = linkNeg_({ n: n });
      if (/@/.test(c.email || "") && lk) enviar_(lim_(c.email, 120), "Sua agenda " + nome + " está pronta!",
        "<p>Olá, " + esc_(dono.split(" ")[0]) + "!</p><p>Sua agenda online está pronta. Guarde este e-mail.</p>" +
        "<p><b>Link para as suas clientes agendarem</b> (coloque na bio e no WhatsApp):<br><a href='" + lk + "'>" + lk + "</a></p>" +
        "<p><b>Seu painel</b> (entre com a senha que você criou):<br><a href='" + lk + "#painel'>" + lk + "#painel</a></p>" +
        "<p>Você tem " + dias + " dias para testar à vontade.</p><p style='color:#4A5B75'>Agenda Fácil by DayIA</p>", "Agenda Fácil");
      return { ok: true, n: n, token: novoToken_(n), nome: nome, dias_teste: dias };
    });
  },

  /* ======== PÁGINA DA CLIENTE ======== */
  info: function (d) {
    var N = negocio_(d.n), agora = Date.now();
    if (!liberado_(N).ok) return { ok: true, bloqueado: true, negocio: { nome: String(N.nome) } };
    var ocup = agendamentos_(N.n).filter(function (a) { return a.status !== "cancelado" && a.fim > agora - DIA && a.ini < agora + 45 * DIA; })
      .map(function (a) { return { prof: a.prof, ini: a.ini, fim: a.fim }; });
    var bloq = bloqueios_(N.n).filter(function (b) { return b.fim > agora; }).map(function (b) { return { prof: b.prof, ini: b.ini, fim: b.fim, motivo: b.motivo.indexOf("SO:") === 0 ? b.motivo : "" }; });
    return { ok: true, negocio: publicoNeg_(N), segmento: N.segmento, horario: horario_(N), passo: Number(N.passo) || 15, antecedencia: Number(N.antecedencia) || 0,
      cancelar_ate: Number(N.cancelar_ate) || 0, servicos: servicos_(N.n, true), profs: equipe_(N.n, true), ocupados: ocup, bloq: bloq, lotados: lotados_(N, agendamentos_(N.n)),
      promos: promos_(N.n).filter(function (p) { return p.tipo === "ultima" || p.ate > agora; }) };
  },

  agendar: function (d) {
    var N = negocio_(d.n);
    if (!liberado_(N).ok) throw new Error("Esta agenda está indisponível no momento.");
    var c = d.dados || {};
    if (!lim_(c.nome, 80)) throw new Error("Coloque o seu nome.");
    if (String(c.tel || "").replace(/\D/g, "").length < 10) throw new Error("Coloque um WhatsApp com DDD.");
    var sv = servicos_(N.n, true).filter(function (s) { return s.id === String(c.servico); })[0];
    if (!sv) throw new Error("Serviço não encontrado.");
    var ini = Number(c.ini);
    if (!ini) throw new Error("Escolha um horário.");
    return comTrava_(function () {
      var H = horario_(N), ags = agendamentos_(N.n), bl = bloqueios_(N.n);
      var profs = equipe_(N.n, true).map(function (p) { return p.id; });
      var candidatos = c.prof ? [String(c.prof)] : profs;
      var livres = candidatos.filter(function (p) { return profs.indexOf(p) >= 0 && livre_(N, H, ags, bl, p, ini, sv.minutos, null, false) && !lotado_(N, ags, p, ini, c.tel); });
      if (!livres.length) return { ok: false, ocupado: true, erro: "Esse horário acabou de ser ocupado. Escolha outro, por favor." };
      var pid = livres[0], pr = promoPara_(promos_(N.n), sv.id, ini, Date.now());
      if (livres.length > 1) {
        var d0 = inicioDia_(ini), cont = {};
        livres.forEach(function (p) { cont[p] = 0; });
        ags.forEach(function (a) { if (a.status !== "cancelado" && inicioDia_(a.ini) === d0 && cont[a.prof] !== undefined) cont[a.prof]++; });
        pid = livres.sort(function (a, b) { return cont[a] - cont[b]; })[0];
      }
      if (d.base) setCfg_("link_base", String(d.base).split("?")[0].split("#")[0]);
      var a = {
        negocio: N.n, id: proximoId_(), criado: Date.now(), ini: ini, fim: ini + sv.minutos * MIN, quando: legivel_(ini), cliente: lim_(c.nome, 80), tel: lim_(c.tel, 30),
        email: lim_(c.email, 120), pet: lim_(c.pet, 40), servico: sv.id, servico_nome: sv.nome, prof: pid, prof_nome: nomeProf_(N.n, pid), preco: pr ? precoCom_(sv.preco, pr.desconto) : sv.preco, promo: pr ? pr.nome + " -" + pr.desconto + "%" : "",
        status: "pendente", origem: "online", obs: lim_(c.obs, 500), conversa: c.obs ? JSON.stringify([{ de: "cli", x: lim_(c.obs, 500), t: Date.now() }]) : "[]",
        recado_novo: c.obs ? "SIM" : "", chave: Utilities.getUuid().replace(/-/g, "").slice(0, 10)
      };
      inserir_("Agendamentos", a);
      mudou_(N.n);
      avisarNegocio_(a, N);
      emailCliente_(a, N, "novo");
      push_(["N_" + N.n], "📅 Novo agendamento: " + a.cliente, a.servico_nome + " · " + a.quando + (a.promo ? " · 🔥 " + a.promo : "") + (a.obs ? " · " + a.obs : ""), linkPainel_(N));
      return { ok: true, agendamento: publico_(a, true), chave: a.chave };
    });
  },

  meus: function (d) {
    var N = negocio_(d.n), todos = agendamentos_(N.n), out = [];
    (d.lista || []).slice(0, 30).forEach(function (x) {
      var a = todos.filter(function (y) { return y.id === Number(x.id) && String(y.chave) === String(x.chave); })[0];
      if (a) out.push(publico_(a, true));
    });
    return { ok: true, agendamentos: out, negocio: publicoNeg_(N), cancelar_ate: Number(N.cancelar_ate) || 0 };
  },

  cancelar: function (d) {
    return comTrava_(function () {
      var N = negocio_(d.n), a = daCliente_(N, d);
      if (a.status === "cancelado") return { ok: true };
      if (a.ini - Date.now() < (Number(N.cancelar_ate) || 0) * MIN) throw new Error("Falta pouco para o horário. Para cancelar, fale direto pelo WhatsApp.");
      var conv = conversa_(a); conv.push({ de: "sis", x: "Cancelado pela cliente.", t: Date.now() });
      atualizarAg_(a.id, { status: "cancelado", conversa: JSON.stringify(conv), recado_novo: "SIM" });
      mudou_(N.n);
      push_(["N_" + N.n], "❌ " + a.cliente + " cancelou o horário", a.servico_nome + " · " + a.quando, linkPainel_(N));
      return { ok: true };
    });
  },

  recado: function (d) {
    var x = lim_(d.texto, 500);
    if (!x) throw new Error("Escreva o recado.");
    return comTrava_(function () {
      var N = negocio_(d.n), a = daCliente_(N, d), conv = conversa_(a);
      conv.push({ de: "cli", x: x, t: Date.now() });
      atualizarAg_(a.id, { conversa: JSON.stringify(conv), recado_novo: "SIM" });
      mudou_(N.n);
      push_(["N_" + N.n], "💬 Recado de " + a.cliente, x, linkPainel_(N));
      return { ok: true };
    });
  },

  /* ======== PAINEL DO NEGÓCIO ======== */
  login: function (d) {
    var N = negocio_(d.n);
    tentativa_("n_" + N.n);
    if (!confereSenha_(N, String(d.senha || ""))) { errou_("n_" + N.n); throw new Error("Senha incorreta."); }
    acertou_("n_" + N.n);
    return { ok: true, token: novoToken_(N.n), nome: String(N.nome) };
  },

  esqueci: function (d) {
    var N = negocio_(d.n);
    tentativa_("rs_" + N.n);
    var para = String(N.email_dono || N.email_aviso || "").trim();
    if (!para) throw new Error("Esta agenda não tem e-mail cadastrado. Fale com a DayIA pelo WhatsApp (19) 99938-9118 para criar uma senha nova.");
    var cod = String(Math.floor(100000 + Math.random() * 900000));
    CacheService.getScriptCache().put("rs_" + N.n, hash_(cod), 900);
    errou_("rs_" + N.n);
    enviar_(para, "Código para criar uma nova senha", "<p>Olá!</p><p>Seu código para criar uma nova senha da agenda <b>" + esc_(String(N.nome)) + "</b> é:</p><p style='font-size:28px;font-weight:bold;letter-spacing:4px'>" + cod + "</p><p>Ele vale por 15 minutos. Se não foi você que pediu, é só ignorar este e-mail.</p>", "Agenda Fácil");
    var m = para.replace(/^(.{2}).*(@.*)$/, "$1•••$2");
    return { ok: true, email: m };
  },

  redefinir: function (d) {
    var N = negocio_(d.n), c = CacheService.getScriptCache(), h = c.get("rs_" + N.n);
    tentativa_("rd_" + N.n);
    if (!h || hash_(String(d.codigo || "").trim()) !== h) { errou_("rd_" + N.n); throw new Error("Código errado ou vencido. Peça um código novo."); }
    var nova = String(d.senha || "");
    if (nova.length < 4) throw new Error("A senha precisa ter pelo menos 4 caracteres.");
    atualizarNeg_(N.n, { senha: hash_(nova) });
    c.remove("rs_" + N.n); acertou_("rd_" + N.n);
    return { ok: true, token: novoToken_(N.n), nome: String(N.nome) };
  },

  painel: function (d) {
    var n = sessao_(d), N = negocio_(n), lib = liberado_(N);
    var v = versao_(n);
    lib.lancamento_ate = lancAte_(N);
    if (d.v && Number(d.v) === v) return { ok: true, mudou: false, v: v, licenca: lib };
    var de = Date.now() - 400 * DIA;
    return { ok: true, mudou: true, v: v, licenca: lib, negocio: publicoNeg_(N), segmento: N.segmento, horario: horario_(N), passo: Number(N.passo) || 15,
      antecedencia: Number(N.antecedencia) || 0, cancelar_ate: Number(N.cancelar_ate) || 0, limite_dia: Number(N.limite_dia) || 0, email_aviso: String(N.email_aviso || ""),
      servicos: servicos_(n, false), profs: equipe_(n, false),
      ags: agendamentos_(n).filter(function (a) { return a.ini > de; }).map(function (a) { return publico_(a, false); }),
      bloq: bloqueios_(n).filter(function (b) { return b.fim > Date.now() - 400 * DIA; }),
      versao: VERSAO_SISTEMA, clientes: clientesDe_(n), promos: promos_(n), marketing: marketing_(N),
      envios: envios_(n).filter(function (x) { return x.t > Date.now() - 400 * DIA; }) };
  },

  acao: function (d) {
    var n = sessao_(d), N = negocio_(n);
    if (!liberado_(N).ok && d.tipo !== "lido") throw new Error("Agenda suspensa. Fale com a DayIA para reativar.");
    return comTrava_(function () {
      var H = horario_(N), a, conv, agora = Date.now();
      switch (d.tipo) {
        case "status":
          a = doNegocio_(n, d.id);
          if (["pendente", "confirmado", "concluido", "faltou", "cancelado"].indexOf(d.valor) < 0) throw new Error("Situação inválida.");
          conv = conversa_(a);
          if (d.valor === "confirmado" || d.valor === "cancelado") conv.push({ de: "sis", x: d.valor === "confirmado" ? "Horário confirmado." : "Horário cancelado pelo negócio.", t: agora });
          atualizarAg_(a.id, { status: d.valor, conversa: JSON.stringify(conv) });
          if (d.valor === "confirmado") emailCliente_(a, N, "confirmado");
          if (d.valor === "cancelado") emailCliente_(a, N, "cancelado");
          if (d.valor === "confirmado" || d.valor === "cancelado") push_(["A_" + n + "_" + a.id], String(N.nome), (d.valor === "confirmado" ? "✅ Seu horário está confirmado: " : "❌ Seu horário foi cancelado: ") + a.servico_nome + " · " + a.quando, linkCliAg_(N, a));
          break;
        case "remarcar":
          a = doNegocio_(n, d.id);
          var sv = servicoPorId_(n, a.servico) || { minutos: (a.fim - a.ini) / MIN };
          var ini = Number(d.ini), prof = String(d.prof || a.prof);
          if (!d.forcar && !livre_(N, H, agendamentos_(n), bloqueios_(n), prof, ini, sv.minutos, a.id, true)) return { ok: false, ocupado: true, erro: "Horário ocupado ou fora do expediente." };
          conv = conversa_(a);
          conv.push({ de: "sis", x: "Horário remarcado para " + legivel_(ini) + ".", t: agora });
          atualizarAg_(a.id, { ini: ini, fim: ini + sv.minutos * MIN, quando: legivel_(ini), prof: prof, prof_nome: nomeProf_(n, prof), status: a.status === "faltou" || a.status === "cancelado" ? "confirmado" : a.status, conversa: JSON.stringify(conv) });
          a.quando = legivel_(ini); a.prof_nome = nomeProf_(n, prof);
          emailCliente_(a, N, "remarcado");
          push_(["A_" + n + "_" + a.id], String(N.nome), "🔁 Seu horário foi remarcado para " + a.quando + " (" + a.servico_nome + ")", linkCliAg_(N, a));
          break;
        case "novo":
          var c = d.dados || {}, s2 = servicoPorId_(n, c.servico);
          if (!s2) throw new Error("Serviço não encontrado.");
          if (!lim_(c.nome, 80)) throw new Error("Coloque o nome.");
          var i2 = Number(c.ini);
          if (!d.forcar && !livre_(N, H, agendamentos_(n), bloqueios_(n), String(c.prof), i2, s2.minutos, null, true)) return { ok: false, ocupado: true, erro: "Horário ocupado ou fora do expediente." };
          inserir_("Agendamentos", { negocio: n, id: proximoId_(), criado: agora, ini: i2, fim: i2 + s2.minutos * MIN, quando: legivel_(i2), cliente: lim_(c.nome, 80), tel: lim_(c.tel, 30), email: lim_(c.email, 120),
            pet: lim_(c.pet, 40), servico: s2.id, servico_nome: s2.nome, prof: String(c.prof), prof_nome: nomeProf_(n, c.prof), preco: s2.preco, status: "confirmado", origem: "balcão",
            obs: lim_(c.obs, 500), conversa: "[]", recado_novo: "", chave: Utilities.getUuid().replace(/-/g, "").slice(0, 10) });
          break;
        case "responder":
          a = doNegocio_(n, d.id);
          var x = lim_(d.texto, 500);
          if (!x) throw new Error("Escreva a resposta.");
          conv = conversa_(a); conv.push({ de: "neg", x: x, t: agora });
          atualizarAg_(a.id, { conversa: JSON.stringify(conv), recado_novo: "" });
          emailCliente_(a, N, "resposta", x);
          push_(["A_" + n + "_" + a.id], String(N.nome), "💬 " + x, linkCliAg_(N, a));
          break;
        case "lido":
          a = doNegocio_(n, d.id);
          atualizarAg_(a.id, { recado_novo: "" });
          break;
        case "bloquear":
          var bi = Number(d.ini), bf = Number(d.fim);
          if (!(bf > bi)) throw new Error("O horário final precisa ser depois do inicial.");
          inserir_("Bloqueios", { negocio: n, id: "b" + agora, prof: String(d.prof || "todos"), ini: bi, fim: bf, quando: legivel_(bi) + " até " + legivel_(bf), motivo: lim_(d.motivo, 400) });
          break;
        case "desbloquear":
          apagarLinha_("Bloqueios", n, String(d.id));
          break;
        case "config":
          salvarConfig_(N, d);
          break;
        case "clientes":
          var res = importarClientes_(n, d.lista || []);
          mudou_(n);
          return { ok: true, novos: res.novos, atualizados: res.atualizados };
        case "cliente":
          salvarCliente_(n, d.cliente || {});
          break;
        case "clienteApagar":
          apagarLinha_("Clientes", n, String(d.id));
          break;
        case "promo":
          salvarPromo_(n, d.promo || {});
          break;
        case "promoFim":
          apagarLinha_("Promocoes", n, String(d.id));
          break;
        case "marketing":
          var mk = JSON.stringify(d.marketing || {});
          if (mk.length > 20000) throw new Error("Textos grandes demais.");
          atualizarNeg_(n, { marketing: mk });
          break;
        case "enviado":
          registrarEnvios_(n, (d.lista || []).slice(0, 500), "whatsapp");
          break;
        default: throw new Error("Ação desconhecida.");
      }
      mudou_(n);
      return { ok: true };
    });
  }
};

/* ---------------- painel da DayIA ---------------- */
function admin_(d) {
  var t = String(d.token || ""), P = PropertiesService.getScriptProperties(), v = t && P.getProperty("ADM_TK_" + t);
  if (!v || Number(v) < Date.now()) { if (v) P.deleteProperty("ADM_TK_" + t); throw new Error("ADMIN_SESSAO"); }
}
function tocar_(n) { try { mudou_(n); } catch (x) {} }
/* pagamento mensal: avisa a DayIA e a cliente 3 dias antes, no dia e quando pausar */
function avisarPagamento_(N, agora) {
  var L = liberado_(N);
  if (String(N.situacao || "").toLowerCase().trim() !== "ativo" || !dataDe_(N.pago_ate)) return;
  var dias = L.ok ? L.dias_pagamento : -999, tipo = dias === 3 ? "3dias" : dias === 0 ? "hoje" : !L.ok ? "pausado" : "";
  if (!tipo) return;
  var P = PropertiesService.getScriptProperties(), k = "PAG_" + N.n + "_" + String(N.pago_ate) + "_" + tipo;
  if (P.getProperty(k)) return;
  var data = legivel_(dataDe_(N.pago_ate)).slice(0, 10), adm = cfgVal_("email_admin") || "dayaraujoia@gmail.com", nome1 = esc_(String(N.dono || "").split(" ")[0]);
  var tit = { "3dias": "vence em 3 dias", hoje: "vence hoje", pausado: "foi pausada por falta de pagamento" }[tipo];
  if (/@/.test(adm)) enviar_(adm, "💰 Agenda Fácil de " + N.nome + " " + tit + " (" + data + ")",
    "<p>A mensalidade de <b>" + esc_(N.nome) + "</b> " + tit + ".</p><p>Vencimento: <b>" + data + "</b><br>Responsável: " + esc_(N.dono) + "<br>WhatsApp: " + esc_(N.whatsapp_dono || N.telefone) + "</p><p>Quando ela pagar, toque em <b>Registrar pagamento</b> no Painel DayIA.</p>", "DayIA");
  if (/@/.test(N.email_dono || "")) {
    var txt = tipo === "3dias" ? "<p>A mensalidade da sua Agenda Fácil vence em <b>" + data + "</b>.</p><p>Para continuar sem parar, é só fazer o pagamento e mandar o comprovante para a DayIA no WhatsApp.</p>"
      : tipo === "hoje" ? "<p>A mensalidade da sua Agenda Fácil vence <b>hoje</b>.</p><p>Se você já pagou, obrigada! Se ainda não, é só fazer o pagamento e mandar o comprovante para a DayIA no WhatsApp.</p>"
      : "<p>A sua Agenda Fácil foi pausada porque a mensalidade está em aberto. Seus horários, clientes e serviços continuam guardados.</p><p>Assim que o pagamento for feito, ela volta a funcionar na hora.</p>";
    enviar_(String(N.email_dono), tipo === "pausado" ? "Sua Agenda Fácil foi pausada" : "Mensalidade da Agenda Fácil " + tit, "<p>Olá, " + nome1 + "!</p>" + txt + "<p>Obrigada!</p><p style='color:#4A5B75'>Agenda Fácil by DayIA</p>", "Agenda Fácil");
  }
  P.setProperty(k, String(agora));
}

/* ---------------- negócios e licença ---------------- */
function criarNegocio_(o) {
  var m = MODELOS[o.segmento] || MODELOS.outro;
  inserir_("Negocios", {
    n: o.n, nome: o.nome, segmento: o.segmento, situacao: o.situacao, teste_ate: o.teste_ate ? legivel_(o.teste_ate).slice(0, 10) : "", criado: legivel_(Date.now()),
    dono: o.dono || "", whatsapp_dono: o.whatsapp_dono || "", email_dono: o.email_dono || "", senha: hash_(o.senha), telefone: o.telefone || "", endereco: "", instagram: "",
    email_aviso: o.email_aviso || "", dias: m.dias, abre: m.abre, fecha: m.fecha, intervalo_ini: m.alm[0], intervalo_fim: m.alm[1], passo: "15", antecedencia: "60", cancelar_ate: "120", observacao: ""
  });
  var serv = o.servicos || m.serv, sh = aba_("Servicos");
  sh.getRange(sh.getLastRow() + 1, 1, serv.length, ABAS.Servicos.length)
    .setValues(serv.map(function (s, i) { return txtRow_([o.n, "s" + (i + 1), s[0], s[1], s[2], "SIM"]); }));
  inserir_("Equipe", { negocio: o.n, id: "p1", nome: o.dono || o.nome, ativo: "SIM" });
}
function liberado_(N) {
  var s = String(N.situacao || "").toLowerCase().trim();
  if (s === "cortesia") return { ok: true, situacao: s };
  if (s === "ativo") {
    var pg = dataDe_(N.pago_ate), car = Number(cfgVal_("dias_carencia")) || 5;
    if (!pg) return { ok: true, situacao: s };
    var falta = Math.floor((pg + DIA - Date.now()) / DIA);
    if (falta < -car) return { ok: false, situacao: "pagamento_vencido", whatsapp: cfgVal_("whatsapp_dayia") };
    return { ok: true, situacao: s, pago_ate: pg, dias_pagamento: falta, carencia: car, whatsapp: cfgVal_("whatsapp_dayia") };
  }
  if (s === "suspenso") return { ok: false, situacao: s, whatsapp: cfgVal_("whatsapp_dayia") };
  var ate = dataDe_(N.teste_ate);
  if (ate && Date.now() > ate + DIA) return { ok: false, situacao: "teste_vencido", whatsapp: cfgVal_("whatsapp_dayia") };
  return { ok: true, situacao: "teste", dias_restantes: ate ? Math.max(0, Math.floor((ate + DIA - Date.now()) / DIA)) : null, whatsapp: cfgVal_("whatsapp_dayia") };
}
function dataDe_(v) {
  if (!v) return 0;
  if (v instanceof Date) return v.getTime();
  var m = String(v).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]) - fuso_() * MIN; // meia-noite de Brasília
  var t = Date.parse(v); return isNaN(t) ? 0 : t;
}
function negocio_(n, semErro) {
  n = String(n || "").toLowerCase().trim();
  var N = linhas_("Negocios").filter(function (x) { return String(x.n).toLowerCase() === n; })[0];
  if (!N && !semErro) throw new Error("Agenda não encontrada. Confira o link.");
  if (N) N.n = String(N.n).toLowerCase();
  return N || null;
}
function publicoNeg_(N) { return { n: N.n, nome: String(N.nome), tel: String(N.telefone || ""), end: String(N.endereco || ""), insta: String(N.instagram || "") }; }
function horario_(N) {
  /* coluna dias: "0=09:00-13:00,2,3,4" → dia 0 (domingo) com horário próprio, sem intervalo */
  var dias = [], esp = {}, so = {};
  String(N.dias || "").split(",").forEach(function (x) {
    x = x.trim(); if (x === "") return;
    var m = x.match(/^(\d)(?:\s*=\s*(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2}))?(?:@([\d.]+))?$/);
    if (m) { dias.push(Number(m[1])); if (m[2]) esp[m[1]] = [m[2], m[3]]; if (m[4]) so[m[1]] = m[4].split(".").map(Number).filter(function (v) { return v >= 0 && v < 1440; }); }
  });
  return { dias: dias, esp: esp, so: so, ini: hmTxt_(N.abre) || "09:00", fim: hmTxt_(N.fecha) || "18:00",
    almoco: [hmTxt_(N.intervalo_ini), hmTxt_(N.intervalo_fim)] };
}
function hDia_(H, wd) { var e = H.esp && H.esp[wd]; return e ? { ini: e[0], fim: e[1], almoco: ["", ""] } : H; }
function hmTxt_(v) { if (v instanceof Date) return ("0" + v.getHours()).slice(-2) + ":" + ("0" + v.getMinutes()).slice(-2); return String(v || "").trim(); }
/* segurança: no máximo 5 senhas erradas a cada 15 minutos e limite de uso (protege contra robôs) */
function tentativa_(k) { if (Number(CacheService.getScriptCache().get("lf_" + k) || 0) >= 5) throw new Error("Muitas tentativas erradas. Aguarde 15 minutos e tente de novo."); }
function errou_(k) { var c = CacheService.getScriptCache(); c.put("lf_" + k, String(Number(c.get("lf_" + k) || 0) + 1), 900); }
function acertou_(k) { CacheService.getScriptCache().remove("lf_" + k); }
function limite_(nome, max, seg, msg) {
  var c = CacheService.getScriptCache(), k = "lim_" + nome + "_" + Math.floor(Date.now() / (seg * 1000)), n = Number(c.get(k) || 0);
  if (n >= max) throw new Error(msg);
  c.put(k, String(n + 1), seg);
}
function confereSenha_(N, senha) {
  var s = String(N.senha || "");
  if (/^[0-9a-f]{64}$/.test(s)) return hash_(senha) === s;
  // senha digitada direto na planilha (ex.: você trocou para ajudar o cliente): aceita e já guarda protegida
  if (s !== "" && s === senha) { atualizarNeg_(N.n, { senha: hash_(senha) }); return true; }
  return false;
}
function hash_(s) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, "agendafacil:" + String(s), Utilities.Charset.UTF_8);
  return b.map(function (x) { return ("0" + ((x + 256) % 256).toString(16)).slice(-2); }).join("");
}
function salvarConfig_(N, d) {
  var m = {};
  if (d.negocio) { m.nome = lim_(d.negocio.nome, 60) || N.nome; m.telefone = lim_(d.negocio.tel, 30); m.endereco = lim_(d.negocio.end, 150); m.instagram = lim_(d.negocio.insta, 60); }
  if (d.horario) { var esp = d.horario.esp || {}; var soC = d.horario.so || {}; m.dias = (d.horario.dias || []).map(function (x) { var e = esp[x], t = e && /^\d{1,2}:\d{2}$/.test(e[0]) && /^\d{1,2}:\d{2}$/.test(e[1]) && e[0] < e[1] ? x + "=" + e[0] + "-" + e[1] : String(x); var q = (soC[x] || []).map(Number).filter(function (v) { return v >= 0 && v < 1440; }); return q.length ? t + "@" + q.join(".") : t; }).join(","); m.abre = d.horario.ini; m.fecha = d.horario.fim; m.intervalo_ini = (d.horario.almoco || [])[0] || ""; m.intervalo_fim = (d.horario.almoco || [])[1] || ""; }
  if (d.antecedencia !== undefined) m.antecedencia = String(Number(d.antecedencia) || 0);
  if (d.limite_dia !== undefined) m.limite_dia = String(Math.max(0, Math.floor(Number(d.limite_dia) || 0)) || "");
  if (d.email_aviso !== undefined) m.email_aviso = lim_(d.email_aviso, 120);
  if (d.senha) { if (String(d.senha).length < 4) throw new Error("A senha precisa ter pelo menos 4 caracteres."); m.senha = hash_(d.senha); }
  atualizarNeg_(N.n, m);
  if (d.servicos) regravar_("Servicos", N.n, d.servicos.map(function (s, i) {
    return [N.n, s.id || "s" + Date.now() + i, lim_(s.nome, 60) || "Serviço", Math.max(5, Number(s.min) || 30), Math.max(0, Number(s.preco) || 0), s.ativo === false ? "NÃO" : "SIM"]; }));
  if (d.profs) regravar_("Equipe", N.n, d.profs.map(function (p, i) { return [N.n, p.id || "p" + Date.now() + i, lim_(p.nome, 60) || "Profissional", p.ativo === false ? "NÃO" : "SIM"]; }));
}
function regravar_(aba, n, novas) {
  var sh = aba_(aba), v = sh.getDataRange().getValues();
  for (var i = v.length - 1; i >= 1; i--) if (String(v[i][0]).toLowerCase() === n) sh.deleteRow(i + 1);
  if (novas.length) sh.getRange(sh.getLastRow() + 1, 1, novas.length, ABAS[aba].length).setValues(novas.map(txtRow_));
}

/* ---------------- disponibilidade ---------------- */
function livre_(N, H, ags, bl, pid, ini, minutos, ignorar, semAntecedencia) {
  var fim = ini + minutos * MIN, off = fuso_();
  var local = ini / MIN + off, minDia = ((local % 1440) + 1440) % 1440, dsem = ((Math.floor(local / 1440) + 4) % 7 + 7) % 7;
  if (H.dias.indexOf(dsem) < 0) return false;
  var soW = H.so && H.so[dsem];
  H = hDia_(H, dsem);
  var a = minDia, b = minDia + minutos;
  if (soW && soW.length && soW.indexOf(a) < 0 && !bl.some(function (k) { return (k.prof === pid || k.prof === "todos") && String(k.motivo || "").indexOf("SO:") === 0 && ini >= k.ini && ini < k.fim; })) return false;
  if (a < hm_(H.ini) || b > hm_(H.fim)) return false;
  if (H.almoco[0] && H.almoco[1] && a >= hm_(H.almoco[0]) && a < hm_(H.almoco[1])) return false;
  if (!semAntecedencia && ini < Date.now() + (Number(N.antecedencia) || 0) * MIN) return false;
  for (var i = 0; i < ags.length; i++) { var x = ags[i]; if (x.prof !== pid || x.status === "cancelado" || (ignorar != null && x.id === ignorar)) continue; if (ini < x.fim && fim > x.ini) return false; }
  for (var j = 0; j < bl.length; j++) { var k = bl[j]; if (k.prof !== pid && k.prof !== "todos") continue; if (String(k.motivo || "").indexOf("SO:") === 0) { if (ini >= k.ini && ini < k.fim && String(k.motivo).slice(3).split(",").map(Number).indexOf(a) < 0) return false; continue; } if (ini < k.fim && fim > k.ini) return false; }
  return true;
}
var FUSO_CACHE = null;
function fuso_() { if (FUSO_CACHE === null) FUSO_CACHE = Number(cfgVal_("fuso_minutos")) || -180; return FUSO_CACHE; }
function telChave_(t) { return String(t || "").replace(/\D/g, "").slice(-9); }
function lotado_(N, ags, pid, ini, tel) {
  var L = Number(N.limite_dia) || 0; if (!L) return false;
  var d0 = inicioDia_(ini), s = {}, k = telChave_(tel);
  ags.forEach(function (a) { if (a.prof !== pid || a.status === "cancelado" || inicioDia_(a.ini) !== d0) return; s[telChave_(a.tel) || ("#" + a.id)] = 1; });
  if (k && s[k]) return false;
  return Object.keys(s).length >= L;
}
function lotados_(N, ags) {
  var L = Number(N.limite_dia) || 0, out = []; if (!L) return out;
  var agora = Date.now(), c = {};
  ags.forEach(function (a) { if (a.status === "cancelado" || a.ini < agora - DIA) return; var key = a.prof + "|" + inicioDia_(a.ini); (c[key] = c[key] || {})[telChave_(a.tel) || ("#" + a.id)] = 1; });
  Object.keys(c).forEach(function (key) { if (Object.keys(c[key]).length >= L) out.push(key); });
  return out;
}
function inicioDia_(t) { var off = fuso_() * MIN; return Math.floor((t + off) / DIA) * DIA - off; }
function hm_(s) { var p = String(s || "0:0").split(":"); return Number(p[0]) * 60 + (Number(p[1]) || 0); }
function legivel_(t) {
  var d = new Date(t + fuso_() * MIN), p = function (n) { return (n < 10 ? "0" : "") + n; };
  return p(d.getUTCDate()) + "/" + p(d.getUTCMonth() + 1) + "/" + d.getUTCFullYear() + " " + p(d.getUTCHours()) + ":" + p(d.getUTCMinutes());
}

/* ---------------- e-mails ---------------- */
function linkPainel_(N) { var l = linkNeg_(N); return l ? l + "#painel" : ""; }
function linkCliAg_(N, a) { var l = linkNeg_(N); return l ? l + "&ag=" + a.id + "&k=" + a.chave : ""; }
function linkNeg_(N) { var b = cfgVal_("link_base"); return b ? b + "?n=" + encodeURIComponent(N.n) : ""; }
function avisarNegocio_(a, N) {
  if (!/@/.test(N.email_aviso || "")) return;
  var link = linkNeg_(N);
  enviar_(String(N.email_aviso), "📅 Novo agendamento: " + a.cliente + " · " + a.quando,
    "<h2 style='margin:0 0 8px'>Novo agendamento online</h2><p><b>" + esc_(a.cliente) + "</b>" + (a.pet ? " · pet " + esc_(a.pet) : "") + "<br>" + esc_(a.servico_nome) + " com " + esc_(a.prof_nome) + "<br><b>" + esc_(a.quando) + "</b><br>WhatsApp: " + esc_(a.tel) + (a.obs ? "<br>Recado: " + esc_(a.obs) : "") + "</p>" +
    (link ? "<p><a href='" + link + "#painel' style='background:#0E2238;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold'>Abrir o painel</a></p>" : ""), String(N.nome));
}
function emailCliente_(a, N, tipo, texto) {
  if (!/@/.test(a.email || "")) return;
  var link = linkNeg_(N); if (link) link += "&ag=" + a.id + "&k=" + a.chave;
  var tit = { novo: "Recebemos seu agendamento", confirmado: "Seu horário está confirmado", cancelado: "Seu horário foi cancelado", remarcado: "Seu horário foi remarcado", resposta: "Você recebeu uma resposta" }[tipo];
  enviar_(a.email, tit + " · " + N.nome,
    "<p>Olá, " + esc_(String(a.cliente).split(" ")[0]) + "!</p><p><b>" + tit + "</b>.</p><p>" + esc_(a.servico_nome) + " com " + esc_(a.prof_nome) + "<br><b>" + esc_(a.quando) + "</b></p>" +
    (texto ? "<blockquote style='border-left:4px solid #8EC5E8;margin:0;padding:8px 12px;background:#F2F6FA'>" + esc_(texto) + "</blockquote>" : "") +
    (link ? "<p><a href='" + link + "' style='background:#0E2238;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold'>Ver meu horário</a></p>" : "") +
    "<p style='color:#4A5B75'>" + esc_(N.nome) + (N.endereco ? " · " + esc_(N.endereco) : "") + "</p>", String(N.nome));
}
function enviar_(para, assunto, html, nome) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return;
    MailApp.sendEmail({ to: para, subject: assunto, htmlBody: "<div style='font-family:Arial,sans-serif;color:#0E2238;font-size:14px'>" + html + "</div>", name: nome || "Agenda Fácil" });
  } catch (x) { console.log("e-mail não enviado: " + x); }
}

/* ---------------- planilha ---------------- */
function planilha_() { var id = PropertiesService.getScriptProperties().getProperty("PLANILHA"); return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet(); }
function aba_(n) { var sh = planilha_().getSheetByName(n); if (!sh) throw new Error("A aba " + n + " não existe. Rode a função configurar."); return sh; }
function linhas_(n) {
  var v = aba_(n).getDataRange().getValues(), cab = v.shift();
  return v.filter(function (r) { return r.join("") !== ""; }).map(function (r) { var o = {}; cab.forEach(function (c, i) { o[c] = r[i]; }); return o; });
}
var CAB_ = {};
function cab_(n) { if (!CAB_[n]) { var sh = aba_(n); CAB_[n] = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String); } return CAB_[n]; }
function linhaDe_(n, o) { return txtRow_(cab_(n).map(function (c) { return o[c] === undefined || o[c] === null ? "" : o[c]; })); }
function inserir_(n, o) { aba_(n).appendRow(linhaDe_(n, o)); }
function inserirVarias_(n, lista) { if (!lista.length) return; var sh = aba_(n), c = cab_(n); sh.getRange(sh.getLastRow() + 1, 1, lista.length, c.length).setValues(lista.map(function (o) { return linhaDe_(n, o); })); }
function atualizarAg_(id, campos) { atualizarPor_("Agendamentos", 1, Number(id), campos); }
function atualizarNeg_(n, campos) { atualizarPor_("Negocios", 0, n, campos); }
function atualizarPor_(aba, col0, chave, campos) {
  var sh = aba_(aba), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    var k = v[i][col0];
    if ((typeof chave === "number" && Number(k) === chave) || (typeof chave === "string" && String(k).toLowerCase() === chave)) {
      var cab = cab_(aba);
      Object.keys(campos).forEach(function (c) { var col = cab.indexOf(c); if (col >= 0) sh.getRange(i + 1, col + 1).setValue(txt_(campos[c])); });
      return;
    }
  }
}
function apagarLinha_(aba, n, id) {
  var sh = aba_(aba), v = sh.getDataRange().getValues();
  for (var i = v.length - 1; i >= 1; i--) if (String(v[i][0]).toLowerCase() === n && String(v[i][1]) === id) { sh.deleteRow(i + 1); return; }
}
function agendamentos_(n) {
  return linhas_("Agendamentos").filter(function (a) { return String(a.negocio).toLowerCase() === n; }).map(function (a) {
    a.id = Number(a.id); a.ini = Number(a.ini); a.fim = Number(a.fim); a.preco = Number(a.preco) || 0; a.criado = Number(a.criado);
    a.prof = String(a.prof); a.servico = String(a.servico); return a;
  });
}
function bloqueios_(n) { return linhas_("Bloqueios").filter(function (b) { return String(b.negocio).toLowerCase() === n; }).map(function (b) { return { id: String(b.id), prof: String(b.prof), ini: Number(b.ini), fim: Number(b.fim), motivo: String(b.motivo || "") }; }); }
function servicos_(n, soAtivos) {
  return linhas_("Servicos").filter(function (s) { return String(s.negocio).toLowerCase() === n && (!soAtivos || sim_(s.ativo)); })
    .map(function (s) { return { id: String(s.id), nome: String(s.nome), minutos: Number(s.minutos) || 30, min: Number(s.minutos) || 30, preco: Number(s.preco) || 0, ativo: sim_(s.ativo) }; });
}
function servicoPorId_(n, id) { return servicos_(n, false).filter(function (s) { return s.id === String(id); })[0]; }
function equipe_(n, soAtivos) { return linhas_("Equipe").filter(function (p) { return String(p.negocio).toLowerCase() === n && (!soAtivos || sim_(p.ativo)); }).map(function (p) { return { id: String(p.id), nome: String(p.nome), ativo: sim_(p.ativo) }; }); }
function nomeProf_(n, id) { var p = equipe_(n, false).filter(function (x) { return x.id === String(id); })[0]; return p ? p.nome : ""; }
function doNegocio_(n, id) { var a = agendamentos_(n).filter(function (x) { return x.id === Number(id); })[0]; if (!a) throw new Error("Agendamento não encontrado."); return a; }
function daCliente_(N, d) { var a = doNegocio_(N.n, d.id); if (!d.chave || String(a.chave) !== String(d.chave)) throw new Error("Agendamento não encontrado."); return a; }
function conversa_(a) { try { var c = JSON.parse(a.conversa || "[]"); return Array.isArray(c) ? c : []; } catch (x) { return []; } }
function cfgVal_(k) { var r = linhas_("Config").filter(function (x) { return x.chave === k; })[0]; return r ? String(r.valor) : ""; }
function setCfg_(k, v) {
  var sh = aba_("Config"), v0 = sh.getDataRange().getValues();
  for (var i = 1; i < v0.length; i++) if (v0[i][0] === k) { if (String(v0[i][1]) !== String(v)) sh.getRange(i + 1, 2).setValue(txt_(String(v))); return; }
  sh.appendRow([k, txt_(String(v)), ""]);
}
function proximoId_() { var id = Number(cfgVal_("proximo_id")) || 1; setCfg_("proximo_id", id + 1); return id; }
function publico_(a, paraCliente) {
  var o = { id: a.id, ini: a.ini, fim: a.fim, cli: String(a.cliente), tel: String(a.tel), email: String(a.email || ""), pet: String(a.pet || ""), serv: a.servico, servico_nome: String(a.servico_nome), prof: a.prof, prof_nome: String(a.prof_nome),
    preco: a.preco, promo: String(a.promo || ""), status: a.status, origem: a.origem, obs: String(a.obs || ""), conversa: conversa_(a), recado_novo: sim_(a.recado_novo), criado: a.criado };
  if (paraCliente) { o.chave = a.chave; delete o.recado_novo; }
  return o;
}
function slug_(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40); }

/* ---------------- sessão, versão e trava ---------------- */
function novoToken_(n) { var t = Utilities.getUuid(); guardarSessao_(t, n); return t; }
function sessao_(d) { var n = lerSessao_(d.token, function (v) { return !!negocio_(v, true); }); if (!n) throw new Error("SESSAO"); return n; }
function versao_(n) { return Number(PropertiesService.getScriptProperties().getProperty("V_" + n) || 1); }
function mudou_(n) { PropertiesService.getScriptProperties().setProperty("V_" + n, String(Date.now())); }
function comTrava_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw new Error("Muita gente agendando agora. Tente de novo em alguns segundos.");
  try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); }
}

/* ---------------- utilidades ---------------- */
// o apóstrofo faz a planilha guardar como texto: telefone não vira número, "09:00" não vira hora e nada vira fórmula
function txt_(v) { return (typeof v === "string" && v !== "") ? "'" + v : v; }
function txtRow_(r) { return r.map(txt_); }
function sim_(v) { return /^s/i.test(String(v).trim()); }
function lim_(v, n) { return String(v === undefined || v === null ? "" : v).trim().slice(0, n); }
function esc_(s) { return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

/* ---------------- avisos no celular, mesmo com o app fechado (OneSignal) ---------------- */
var ONESIGNAL_APP = "7a1178de-2e8b-4205-aeb9-8171f97fb614";
function pushGuardar_(chave, sub) {
  sub = String(sub || "").trim();
  if (!/^[0-9a-zA-Z-]{20,80}$/.test(sub)) throw new Error("Aparelho inválido.");
  var P = PropertiesService.getScriptProperties(), k = "PS_" + chave, o = { s: [], t: 0 };
  try { o = JSON.parse(P.getProperty(k) || '{"s":[]}'); } catch (x) {}
  var l = (o.s || []).filter(function (s) { return s !== sub; }); l.push(sub);
  P.setProperty(k, JSON.stringify({ s: l.slice(-5), t: Date.now() }));
  if (Math.random() < 0.03) pushLimpar_();
}
function pushLimpar_() {
  try {
    var P = PropertiesService.getScriptProperties(), tudo = P.getProperties(), velho = Date.now() - 120 * 86400000;
    Object.keys(tudo).forEach(function (k) {
      if (k.indexOf("PS_") !== 0) return;
      try { if ((JSON.parse(tudo[k]).t || 0) < velho) P.deleteProperty(k); } catch (x) { P.deleteProperty(k); }
    });
  } catch (x) {}
}
function pushDe_(chave) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("PS_" + chave) || '{"s":[]}').s || []; } catch (x) { return []; } }
function pushChave_() { return String(cfgVal_("push_chave") || "").trim(); }
function push_(chaves, titulo, texto, url) {
  try {
    var key = pushChave_();
    if (!key) return;
    var subs = [];
    chaves.forEach(function (c) { pushDe_(c).forEach(function (s) { if (subs.indexOf(s) < 0) subs.push(s); }); });
    if (!subs.length) return;
    var corpo = { app_id: ONESIGNAL_APP, target_channel: "push", include_subscription_ids: subs, headings: { en: String(titulo).slice(0, 80) }, contents: { en: String(texto).slice(0, 200) },
      chrome_web_icon: "https://dailva123.github.io/dayia/agenda/app/icon-192.png", chrome_web_badge: "https://dailva123.github.io/dayia/agenda/app/icon-192.png", ttl: 86400 };
    if (url) corpo.url = url;
    var r = UrlFetchApp.fetch("https://api.onesignal.com/notifications?c=push", { method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: { Authorization: (/^os_v2_/.test(key) ? "Key " : "Basic ") + key }, payload: JSON.stringify(corpo) });
    if (r.getResponseCode() >= 300) console.log("aviso push recusado: " + r.getResponseCode() + " " + r.getContentText().slice(0, 300));
  } catch (x) { console.log("aviso push não enviado: " + x); }
}
function testarAviso() {
  var key = pushChave_();
  if (!key) { console.log("❌ Falta colar a chave do OneSignal na aba Config (linha push_chave, coluna B)."); return "Falta colar a chave do OneSignal na aba Config (linha push_chave)."; }
  var r = UrlFetchApp.fetch("https://api.onesignal.com/notifications?c=push", { method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { Authorization: (/^os_v2_/.test(key) ? "Key " : "Basic ") + key },
    payload: JSON.stringify({ app_id: ONESIGNAL_APP, target_channel: "push", include_subscription_ids: ["00000000-0000-0000-0000-000000000000"], contents: { en: "teste" } }) });
  var c = r.getResponseCode();
  var msg = (c === 401 || c === 403) ? "❌ A chave não foi aceita (" + c + "). Confira se copiou inteira, sem espaço." : "✅ Chave do OneSignal funcionando!";
  console.log(msg);
  return msg;
}

/* ---------------- sessão longa: fica conectado por 30 dias ---------------- */
var SESSAO_DIAS = 30;
function guardarSessao_(token, valor) {
  CacheService.getScriptCache().put("tk_" + token, valor, 21600);
  PropertiesService.getScriptProperties().setProperty("SS_" + token, JSON.stringify({ v: valor, exp: Date.now() + SESSAO_DIAS * 86400000 }));
  if (Math.random() < 0.05) limparSessoes_();
}
function lerSessao_(token, valida) {
  token = String(token || "");
  if (!token) return null;
  var c = CacheService.getScriptCache(), v = c.get("tk_" + token);
  if (v) return v;
  var P = PropertiesService.getScriptProperties(), raw = P.getProperty("SS_" + token);
  if (!raw) return null;
  try {
    var o = JSON.parse(raw);
    if (!(o.exp > Date.now()) || (valida && !valida(o.v))) { P.deleteProperty("SS_" + token); return null; }
    P.setProperty("SS_" + token, JSON.stringify({ v: o.v, exp: Date.now() + SESSAO_DIAS * 86400000 }));
    c.put("tk_" + token, o.v, 21600);
    return o.v;
  } catch (x) { return null; }
}
function encerrarSessao_(token) {
  token = String(token || "");
  if (!token) return;
  try { CacheService.getScriptCache().remove("tk_" + token); } catch (x) {}
  PropertiesService.getScriptProperties().deleteProperty("SS_" + token);
}
function limparSessoes_() {
  try {
    var P = PropertiesService.getScriptProperties(), tudo = P.getProperties(), agora = Date.now();
    Object.keys(tudo).forEach(function (k) {
      if (k.indexOf("SS_") !== 0) return;
      try { if (!(JSON.parse(tudo[k]).exp > agora)) P.deleteProperty(k); } catch (x) { P.deleteProperty(k); }
    });
  } catch (x) {}
}

/* =====================================================================
   MARKETING (versão 2.4): clientes importados, promoções e mensagens
   ===================================================================== */

/* cria as abas novas e as colunas que faltarem, sem mexer nos dados */
function garantirAbas_(forcar) {
  var P = PropertiesService.getScriptProperties();
  if (!forcar && P.getProperty("ESQUEMA") === VERSAO_SISTEMA) return;
  var ss = planilha_();
  Object.keys(ABAS).forEach(function (nome) {
    var sh = ss.getSheetByName(nome) || ss.insertSheet(nome), cols = ABAS[nome];
    if (sh.getLastRow() === 0) {
      sh.appendRow(cols); sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, cols.length).setFontWeight("bold").setBackground("#0E2238").setFontColor("#FFFFFF");
      return;
    }
    var cab = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
    cols.forEach(function (c) {
      if (cab.indexOf(c) >= 0) return;
      cab.push(c);
      sh.getRange(1, cab.length).setValue(c).setFontWeight("bold").setBackground("#0E2238").setFontColor("#FFFFFF");
    });
  });
  CAB_ = {};
  P.setProperty("ESQUEMA", VERSAO_SISTEMA);
}

/* roda a rotina das mensagens automáticas todo dia por volta das 10h */
function instalarRotina_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "rotinaDiaria") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("rotinaDiaria").timeBased().everyDays(1).atHour(10).inTimezone("America/Sao_Paulo").create();
}

/* ---------- clientes cadastrados ou importados ---------- */
function soDig_(t) { return String(t || "").replace(/\D/g, ""); }
function chaveTel_(t) { var d = soDig_(t); if (d.length > 11 && d.indexOf("55") === 0) d = d.slice(2); return d.slice(-11); }
function chaveEnv_(t) { t = String(t || ""); return /^nome:/.test(t) ? t : (chaveTel_(t) || t); }
function anivTxt_(v) {
  if (v instanceof Date) return ("0" + v.getDate()).slice(-2) + "/" + ("0" + (v.getMonth() + 1)).slice(-2);
  var m = String(v || "").match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})/);
  if (!m) return "";
  var d = +m[1], M = +m[2];
  if (d < 1 || d > 31 || M < 1 || M > 12) return "";
  return ("0" + d).slice(-2) + "/" + ("0" + M).slice(-2);
}
function clientesDe_(n) {
  return linhas_("Clientes").filter(function (c) { return String(c.negocio).toLowerCase() === n; }).map(function (c) {
    return { id: String(c.id), nome: String(c.nome || ""), tel: String(c.tel || ""), email: String(c.email || ""), aniv: anivTxt_(c.aniversario), pet: String(c.pet || ""), origem: String(c.origem || ""), naoQuer: sim_(c.nao_receber) };
  });
}
function importarClientes_(n, lista) {
  if (lista.length > 3000) throw new Error("Importe no máximo 3.000 contatos de cada vez.");
  var atuais = clientesDe_(n), porTel = {}, porNome = {}, novos = [], atualizados = 0, agora = Date.now();
  atuais.forEach(function (c) { var k = chaveTel_(c.tel); if (k) porTel[k] = c; porNome[c.nome.toLowerCase()] = c; });
  lista.forEach(function (x, i) {
    var nome = lim_(x.nome, 80), tel = lim_(x.tel, 30), k = chaveTel_(tel);
    if (!nome && !k) return;
    if (k.length < 8) { k = ""; tel = ""; }
    var ja = k ? porTel[k] : porNome[nome.toLowerCase()];
    if (ja) {
      var m = {};
      if (!ja.email && x.email) m.email = lim_(x.email, 120);
      if (!ja.aniv && anivTxt_(x.aniv)) m.aniversario = anivTxt_(x.aniv);
      if (!ja.nome && nome) m.nome = nome;
      if (Object.keys(m).length) { atualizarCli_(n, ja.id, m); atualizados++; }
      return;
    }
    var c = { negocio: n, id: "c" + agora + "-" + i, nome: nome || tel, tel: tel, email: lim_(x.email, 120), aniversario: anivTxt_(x.aniv), pet: lim_(x.pet, 40), origem: lim_(x.origem, 20) || "importado", criado: legivel_(agora) };
    novos.push(c);
    if (k) porTel[k] = { id: c.id, nome: c.nome, email: c.email, aniv: c.aniversario };
    else porNome[(nome || "").toLowerCase()] = { id: c.id, nome: c.nome, email: c.email, aniv: c.aniversario };
  });
  inserirVarias_("Clientes", novos);
  return { novos: novos.length, atualizados: atualizados };
}
function atualizarCli_(n, id, campos) {
  var sh = aba_("Clientes"), v = sh.getDataRange().getValues(), cab = cab_("Clientes");
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]).toLowerCase() === n && String(v[i][1]) === String(id)) {
      Object.keys(campos).forEach(function (c) { var col = cab.indexOf(c); if (col >= 0) sh.getRange(i + 1, col + 1).setValue(txt_(campos[c])); });
      return true;
    }
  }
  return false;
}
function salvarCliente_(n, c) {
  var nome = lim_(c.nome, 80), tel = lim_(c.tel, 30);
  if (!nome) throw new Error("Coloque o nome.");
  var campos = { nome: nome, tel: tel, email: lim_(c.email, 120), aniversario: anivTxt_(c.aniv), pet: lim_(c.pet, 40), nao_receber: c.naoQuer ? "SIM" : "" };
  if (c.id && atualizarCli_(n, c.id, campos)) return;
  var k = chaveTel_(tel), ja = k ? clientesDe_(n).filter(function (x) { return chaveTel_(x.tel) === k; })[0] : null;
  if (ja) { atualizarCli_(n, ja.id, campos); return; }
  campos.negocio = n; campos.id = "c" + Date.now(); campos.origem = "manual"; campos.criado = legivel_(Date.now());
  inserir_("Clientes", campos);
}

/* ---------- promoções ---------- */
function promos_(n) {
  return linhas_("Promocoes").filter(function (p) { return String(p.negocio).toLowerCase() === n && sim_(p.ativo); }).map(function (p) {
    var sv = String(p.servicos || "todos");
    return { id: String(p.id), tipo: String(p.tipo), servicos: sv === "todos" ? "todos" : sv.split(",").filter(String), desconto: Number(p.desconto) || 0,
      de: Number(p.de) || 0, ate: Number(p.ate) || 0, horas: Number(p.horas) || 0 };
  });
}
function salvarPromo_(n, p) {
  var tipo = p.tipo === "ultima" ? "ultima" : "rapida", desc = Math.round(Number(p.desconto) || 0);
  if (desc < 1 || desc > 90) throw new Error("O desconto precisa ser de 1% a 90%.");
  var sv = p.servicos === "todos" || !p.servicos || !p.servicos.length ? "todos" : p.servicos.map(String).join(",");
  var o = { negocio: n, id: "pr" + Date.now(), tipo: tipo, servicos: sv, desconto: desc, de: "", ate: "", horas: "", ativo: "SIM", criado: legivel_(Date.now()) };
  if (tipo === "rapida") {
    o.de = Number(p.de) || 0; o.ate = Number(p.ate) || 0;
    if (!(o.ate > o.de)) throw new Error("Confira as datas da promoção.");
  } else {
    o.horas = Math.max(1, Math.min(48, Number(p.horas) || 2));
    promos_(n).filter(function (x) { return x.tipo === "ultima"; }).forEach(function (x) { apagarLinha_("Promocoes", n, x.id); });
  }
  inserir_("Promocoes", o);
}
function promoPara_(lista, sid, ini, agora) {
  var melhor = null;
  lista.forEach(function (p) {
    if (p.servicos !== "todos" && p.servicos.indexOf(String(sid)) < 0) return;
    var vale = p.tipo === "rapida" ? (ini >= p.de && ini < p.ate && agora < p.ate) : (ini > agora && ini - agora <= p.horas * 3600000);
    if (vale && (!melhor || p.desconto > melhor.desconto)) melhor = { desconto: p.desconto, nome: p.tipo === "rapida" ? "Promoção" : "Última hora" };
  });
  return melhor;
}
function precoCom_(preco, desc) { return Math.round(Number(preco || 0) * (100 - desc)) / 100; }

/* ---------- configurações de marketing e envios ---------- */
function marketing_(N) { try { var o = JSON.parse(N.marketing || "{}"); return o && typeof o === "object" ? o : {}; } catch (x) { return {}; } }
function envios_(n) {
  return linhas_("Envios").filter(function (e) { return String(e.negocio).toLowerCase() === n; })
    .map(function (e) { return { tel: chaveEnv_(e.tel), tipo: String(e.tipo), canal: String(e.canal), t: Number(e.quando) || 0 }; });
}
function registrarEnvios_(n, lista, canal) {
  var agora = Date.now();
  inserirVarias_("Envios", lista.filter(function (x) { return x && x.tel && x.tipo; }).map(function (x) {
    return { negocio: n, tel: chaveEnv_(lim_(x.tel, 80)), tipo: lim_(x.tipo, 60), canal: x.canal || canal, quando: agora };
  }));
}

/* mesmas regras do painel: quem deve receber cada mensagem automática hoje */
var MSG_PADRAO = {
  boasvindas: "Olá, {nome}! Agradecemos a sua visita na {negocio} 💛 Foi um prazer te atender. Quando quiser marcar de novo, é só usar o link: {link}",
  servicos: "Olá, {nome}! Tudo bem? Aqui é da {negocio}. Você sabia que a gente também faz {servicos}? Veja os horários livres e agende em 1 minuto: {link}",
  volta21: "Olá, {nome}! Já faz umas semanas desde o seu último horário na {negocio}. Que tal agendar o próximo? É rapidinho: {link}",
  volta45: "Olá, {nome}! Estamos com saudade de você aqui na {negocio} 💛 Separe um tempinho para você e agende o seu horário: {link}",
  volta90: "Olá, {nome}! Faz tempo que você não vem na {negocio}. Que tal voltar? Veja os horários livres: {link}",
  aniver: "Olá, {nome}! Seu aniversário está chegando 🎉 Toda a equipe da {negocio} deseja um ano lindo para você. Que tal comemorar se cuidando? Agende aqui: {link}"
};
function fichas_(ags, clis, agora) {
  var m = {};
  function ficha(tel, nome) { var k = chaveTel_(tel) || ("nome:" + String(nome).toLowerCase()); return m[k] || (m[k] = { k: k, nome: nome, tel: tel, email: "", aniv: "", vis: 0, prim: 0, ult: 0, prox: 0, ultId: 0 }); }
  ags.forEach(function (a) {
    var c = ficha(a.tel, a.cliente);
    if (a.email && !c.email) c.email = String(a.email);
    if (a.id > c.ultId) c.ultId = a.id;
    if (a.status === "concluido") { c.vis++; c.prim = c.prim ? Math.min(c.prim, a.ini) : a.ini; c.ult = Math.max(c.ult, a.ini); }
    if ((a.status === "confirmado" || a.status === "pendente") && a.ini > agora) c.prox = c.prox ? Math.min(c.prox, a.ini) : a.ini;
  });
  clis.forEach(function (x) { var c = ficha(x.tel, x.nome); if (x.naoQuer) c.naoQuer = true; if (x.nome) c.nome = x.nome; if (x.email && !c.email) c.email = x.email; if (x.aniv) c.aniv = x.aniv; });
  return Object.keys(m).map(function (k) { return m[k]; });
}
function devidas_(fichas, envios, mk, agora) {
  var auto = (mk && mk.auto) || {}, H = 3600000, out = [];
  function enviado(c, tipo, desde) { return envios.some(function (e) { return e.tipo === tipo && e.tel === c.k && e.t >= desde; }); }
  fichas.forEach(function (c) {
    if (c.naoQuer) return;
    var tipos = [];
    if (auto.boasvindas && c.prim && agora >= c.prim + 2 * H && agora <= c.prim + 3 * DIA && !enviado(c, "boasvindas", 0)) tipos.push("boasvindas");
    if (auto.servicos && c.prim && agora >= c.prim + 21 * DIA && agora <= c.prim + 35 * DIA && !enviado(c, "servicos", 0)) tipos.push("servicos");
    if (c.ult && !c.prox) {
      var x = agora - c.ult;
      if (auto.volta21 && x >= 21 * DIA && x < 45 * DIA && !enviado(c, "volta21", c.ult)) tipos.push("volta21");
      if (auto.volta45 && x >= 45 * DIA && x < 90 * DIA && !enviado(c, "volta45", c.ult)) tipos.push("volta45");
      if (auto.volta90 && x >= 90 * DIA && x < 120 * DIA && !enviado(c, "volta90", c.ult)) tipos.push("volta90");
    }
    if (auto.aniver && c.aniv) {
      var p = c.aniv.split("/"), hoje = new Date(agora + fuso_() * MIN), ano = hoje.getUTCFullYear();
      var dt = Date.UTC(ano, +p[1] - 1, +p[0]), h0 = Date.UTC(ano, hoje.getUTCMonth(), hoje.getUTCDate());
      if (dt < h0) dt = Date.UTC(ano + 1, +p[1] - 1, +p[0]);
      if (dt - h0 <= 7 * DIA && !enviado(c, "aniver", agora - 300 * DIA)) tipos.push("aniver");
    }
    if (tipos.length) out.push({ c: c, tipo: tipos[0] });
  });
  return out;
}
function textoMsg_(mk, tipo, nome, N, servs) {
  var t = (mk && mk.textos && mk.textos[tipo]) || MSG_PADRAO[tipo] || "";
  return t.replace(/\{nome\}/g, String(nome || "").split(" ")[0]).replace(/\{negocio\}/g, String(N.nome)).replace(/\{link\}/g, linkNeg_(N))
    .replace(/\{servicos\}/g, servs.slice(0, 4).join(", "));
}

/* ---------- preço de lançamento: 6 meses depois que o teste acaba ---------- */
var MESES_LANCAMENTO = 6;
function lancAte_(N) {
  var manual = dataDe_(N.lancamento_ate);
  if (manual) return manual;
  var base = dataDe_(N.teste_ate) || dataDe_(N.criado);
  if (!base) return 0;
  var d = new Date(base); d.setMonth(d.getMonth() + MESES_LANCAMENTO);
  return d.getTime();
}
/* avisa a DayIA e a dona do negócio uma semana antes do preço de lançamento acabar */
function avisarLancamento_(N, agora) {
  var s = String(N.situacao || "").toLowerCase().trim();
  if (s !== "ativo") return;
  var fim = lancAte_(N);
  if (!fim || fim - agora > 7 * DIA || agora - fim > DIA) return;
  var P = PropertiesService.getScriptProperties(), k = "LANC_" + N.n;
  if (P.getProperty(k)) return;
  var data = legivel_(fim).slice(0, 10), adm = cfgVal_("email_admin") || "dayaraujoia@gmail.com";
  if (/@/.test(adm)) enviar_(adm, "⏰ Fim do preço de lançamento: " + N.nome + " (" + data + ")",
    "<p>O preço de lançamento de <b>" + esc_(N.nome) + "</b> termina em <b>" + data + "</b>.</p><p>Responsável: " + esc_(N.dono) + " · WhatsApp: " + esc_(N.whatsapp_dono) + "</p><p>No painel dela, os botões de pagamento já mudam sozinhos para o valor novo nessa data. Se ela pagava por assinatura no Mercado Pago, cancele a assinatura antiga lá.</p>", "Agenda Fácil");
  if (/@/.test(N.email_dono || "")) enviar_(String(N.email_dono), "Seu preço de lançamento da Agenda Fácil termina em " + data,
    "<p>Olá, " + esc_(String(N.dono || "").split(" ")[0]) + "!</p><p>Obrigada por usar a Agenda Fácil. O seu preço de lançamento vai até <b>" + data + "</b>. A partir daí, o plano continua com o valor normal.</p><p>No seu painel, em <b>Ver planos e pagar</b>, já aparece o link certo. Qualquer dúvida, é só chamar a DayIA no WhatsApp.</p><p style='color:#4A5B75'>Agenda Fácil by DayIA</p>", "Agenda Fácil");
  P.setProperty(k, String(agora));
}

/* teste grátis: lembra a dona quando faltam 10 e 3 dias, mostrando o que a agenda já fez */
function avisarTeste_(N, agora, ags) {
  var L = liberado_(N);
  if (L.situacao !== "teste" || L.dias_restantes === null || [10, 3].indexOf(L.dias_restantes) < 0) return;
  if (!/@/.test(N.email_dono || "")) return;
  var P = PropertiesService.getScriptProperties(), k = "TESTE_" + N.n + "_" + L.dias_restantes;
  if (P.getProperty(k)) return;
  var meus = ags.filter(function (a) { return String(a.negocio).toLowerCase() === N.n && String(a.status) !== "cancelado"; });
  var online = meus.filter(function (a) { return String(a.origem) === "online"; }).length, lk = linkPainel_(N);
  enviar_(String(N.email_dono), "Faltam " + L.dias_restantes + " dias do seu teste da Agenda Fácil",
    "<p>Olá, " + esc_(String(N.dono || "").split(" ")[0]) + "!</p><p>Faltam <b>" + L.dias_restantes + " dias</b> para acabar o seu teste grátis da Agenda Fácil.</p>" +
    (meus.length ? "<p>Até agora a sua agenda recebeu <b>" + meus.length + " agendamento" + (meus.length > 1 ? "s" : "") + "</b>" + (online ? ", sendo <b>" + online + "</b> feito" + (online > 1 ? "s" : "") + " pelas clientes sozinhas, pelo link" : "") + ".</p>" : "<p>Ainda não chegou nenhum agendamento pelo link. Coloque o link na bio do Instagram e no WhatsApp para as clientes começarem a marcar.</p>") +
    "<p>Para continuar sem parar, é só assinar em <b>Ver planos e pagar</b>, no seu painel. O tempo pago só começa quando o teste acabar.</p>" +
    (lk ? "<p><a href='" + lk + "' style='background:#0E2238;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold'>Abrir o meu painel</a></p>" : "") +
    "<p>Obrigada por testar!<br>Qualquer dúvida, é só chamar a DayIA no WhatsApp.</p><p style='color:#4A5B75'>Agenda Fácil by DayIA</p>", "Agenda Fácil");
  P.setProperty(k, String(agora));
}

/* todo dia: manda por e-mail e aviso no celular para quem tem; o resto aparece no painel para mandar pelo WhatsApp */
function rotinaDiaria() {
  garantirAbas_();
  var agora = Date.now(), negs = linhas_("Negocios"), ags = linhas_("Agendamentos"), clis = linhas_("Clientes"), env = linhas_("Envios"), servs = linhas_("Servicos");
  negs.forEach(function (N) {
    try {
      N.n = String(N.n).toLowerCase();
      avisarLancamento_(N, agora);
      avisarTeste_(N, agora, ags);
      avisarPagamento_(N, agora);
      var mk = marketing_(N);
      if (!mk.auto || !Object.keys(mk.auto).some(function (k) { return mk.auto[k]; }) || !liberado_(N).ok) return;
      var a1 = ags.filter(function (a) { return String(a.negocio).toLowerCase() === N.n; }).map(function (a) { a.id = Number(a.id); a.ini = Number(a.ini); return a; });
      var c1 = clis.filter(function (c) { return String(c.negocio).toLowerCase() === N.n; }).map(function (c) { return { nome: String(c.nome || ""), tel: String(c.tel || ""), email: String(c.email || ""), aniv: anivTxt_(c.aniversario), naoQuer: sim_(c.nao_receber) }; });
      var e1 = env.filter(function (e) { return String(e.negocio).toLowerCase() === N.n; }).map(function (e) { return { tel: chaveEnv_(e.tel), tipo: String(e.tipo), t: Number(e.quando) || 0 }; });
      var sv = servs.filter(function (s) { return String(s.negocio).toLowerCase() === N.n && sim_(s.ativo); }).map(function (s) { return String(s.nome); });
      var feitos = [];
      devidas_(fichas_(a1, c1, agora), e1, mk, agora).forEach(function (d) {
        var txt = textoMsg_(mk, d.tipo, d.c.nome, N, sv), foi = false;
        if (/@/.test(d.c.email)) { enviar_(d.c.email, String(N.nome), "<p>" + esc_(txt).replace(/(https?:\/\/\S+)/g, "<a href='$1'>$1</a>") + "</p>", String(N.nome)); foi = true; }
        if (d.c.ultId && pushDe_("A_" + N.n + "_" + d.c.ultId).length) { push_(["A_" + N.n + "_" + d.c.ultId], String(N.nome), txt, linkNeg_(N)); foi = true; }
        if (foi) feitos.push({ tel: d.c.k, tipo: d.tipo, canal: "automático" });
      });
      registrarEnvios_(N.n, feitos, "automático");
    } catch (x) { console.log("rotina " + N.n + ": " + x); }
  });
}
