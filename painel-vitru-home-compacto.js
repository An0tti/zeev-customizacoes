// Painel Vitru na tela "Iniciar aplicativos" do Zeev (v1.5-compacto: só o topo; filtro de aplicativo com busca digitada)
// Carregar em Configurar > Personalização > Código customizado:
// Protótipo publicado em https://an0tti.github.io/zeev-customizacoes/painel-vitru-home-compacto.js
// Não carregar junto com tela-inicial-v2.js, tela-inicial-amigavel.js ou painel-tela-inicial.js:
// eles reescrevem a mesma tela.
(function () {
    "use strict";

    if (!/^\/my\/services/i.test(location.pathname)) {
        return;
    }
    if (window.__vitruHomeV1) {
        return;
    }
    window.__vitruHomeV1 = true;

    var CFG = {
        id: "vitru-home",
        asterisco: "https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/vitru-asterisco.png",
        maxPaginas: 10,
        porPagina: 100,
        // cacheMs evita refazer as chamadas a cada volta para a home
        cacheMs: 2 * 60 * 1000,
        itensFila: 4,
        // larguraTotal libera a coluna estreita em que o Zeev centraliza a lista
        larguraTotal: true
    };
    var DIA = 86400000;
    var estado = { periodo: 30, app: "todos", soAtraso: false };
    var dados = null;
    var painel = null;
    var nomeUsuario = "";
    var opcoesApp = [];
    var listaApp = null;
    var marcadoApp = -1;

    // ---------- Dados ----------

    function buscar(url) {
        return fetch(url, { credentials: "include", headers: { accept: "application/json" } })
            .then(function (r) {
                if (!r.ok) {
                    throw new Error("HTTP " + r.status + " em " + url);
                }
                return r.json();
            });
    }

    function buscarTudo(base) {
        var todos = [];
        function pagina(n) {
            var sep = base.indexOf("?") >= 0 ? "&" : "?";
            return buscar(base + sep + "pageNumber=" + n + "&recordsPerPage=" + CFG.porPagina).then(function (lista) {
                if (!Array.isArray(lista) || !lista.length) {
                    return todos;
                }
                todos = todos.concat(lista);
                if (lista.length < CFG.porPagina) {
                    return todos;
                }
                if (n >= CFG.maxPaginas) {
                    console.warn("[vitru-home] " + base + " passou de " + todos.length + " registros; números podem estar incompletos");
                    return todos;
                }
                return pagina(n + 1);
            });
        }
        return pagina(1);
    }

    function carregar() {
        var chave = CFG.id + ":dados";
        try {
            var c = JSON.parse(sessionStorage.getItem(chave) || "null");
            if (c && Date.now() - c.em < CFG.cacheMs) {
                return Promise.resolve(c);
            }
        } catch (e) {
            // sem cache
        }
        return Promise.all([buscarTudo("/api/2/assignments"), buscarTudo("/api/2/instances")]).then(function (r) {
            var d = { em: Date.now(), tarefas: r[0], minhas: r[1] };
            try {
                sessionStorage.setItem(chave, JSON.stringify(d));
            } catch (e) {
                // cota cheia: segue sem cache
            }
            return d;
        });
    }

    // ---------- Utilitários ----------

    function esc(t) {
        return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function diasDesde(iso) {
        if (!iso) {
            return 0;
        }
        return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DIA));
    }

    function inicioTarefa(t) {
        return t.startDateTime || t.creationDateTime || null;
    }

    function nomeApp(t) {
        var n = t.requestName || (t.flow && t.flow.name) || "Outros";
        return String(n).replace(/\s+v\.\s*\d+\s*$/i, "").trim();
    }

    function etapa(t) {
        var partes = String(t.taskName || "").split(" - ");
        return (partes[partes.length - 1] || "Tarefa").trim();
    }

    function plural(n, um, varios) {
        return n + " " + (n === 1 ? um : varios);
    }

    // ---------- Cálculo ----------

    function calcular() {
        var todas = dados.tarefas || [];
        var minhas = (dados.minhas || []).filter(function (i) { return !i.simulation; });
        var ativas = minhas.filter(function (i) { return i.active; });

        var idsAtivas = {};
        ativas.forEach(function (i) { idsAtivas[i.id] = true; });

        // Solicitações que abri e que têm tarefa comigo (conta solicitação, não tarefa)
        var instComigo = {};
        todas.forEach(function (t) {
            if (!t.instance) {
                return;
            }
            [t.instance.id, t.instance.masterInstanceId].forEach(function (id) {
                if (id && idsAtivas[id]) {
                    instComigo[id] = true;
                }
            });
        });
        var nComigo = Object.keys(instComigo).length;
        var aguardando = ativas.filter(function (i) { return !instComigo[i.id]; }).length;

        var limite = Date.now() - estado.periodo * DIA;
        var concluidas = minhas.filter(function (i) {
            return !i.active && i.flowResult !== "cancel" && i.endDateTime &&
                new Date(i.endDateTime).getTime() >= limite;
        }).length;

        var doApp = todas.filter(function (t) {
            return estado.app === "todos" || nomeApp(t) === estado.app;
        });
        var atrasadas = doApp.filter(function (t) { return t.late; });
        var visiveis = estado.soAtraso ? atrasadas : doApp;

        // Por aplicativo
        var porApp = {};
        visiveis.forEach(function (t) {
            var n = nomeApp(t);
            porApp[n] = porApp[n] || { nome: n, ok: 0, atraso: 0 };
            porApp[n][t.late ? "atraso" : "ok"]++;
        });
        var apps = Object.keys(porApp).map(function (k) {
            var a = porApp[k];
            a.total = a.ok + a.atraso;
            return a;
        }).sort(function (a, b) { return b.total - a.total || b.atraso - a.atraso; });

        // Idade
        var faixas = [
            { rot: "0-2 dias", min: 0, max: 2, ok: 0, atraso: 0 },
            { rot: "3-7", min: 3, max: 7, ok: 0, atraso: 0 },
            { rot: "8-15", min: 8, max: 15, ok: 0, atraso: 0 },
            { rot: "16-30", min: 16, max: 30, ok: 0, atraso: 0 },
            { rot: "+30", min: 31, max: Infinity, ok: 0, atraso: 0 }
        ];
        var mais15 = 0;
        visiveis.forEach(function (t) {
            var d = diasDesde(inicioTarefa(t));
            if (d > 15) {
                mais15++;
            }
            for (var i = 0; i < faixas.length; i++) {
                if (d >= faixas[i].min && d <= faixas[i].max) {
                    faixas[i][t.late ? "atraso" : "ok"]++;
                    break;
                }
            }
        });

        // Fila de ação: atrasadas mais antigas primeiro; sem atraso, as mais antigas
        var base = atrasadas.length ? atrasadas : doApp;
        var fila = base.slice().sort(function (a, b) {
            return new Date(inicioTarefa(a) || 0) - new Date(inicioTarefa(b) || 0);
        }).slice(0, CFG.itensFila);

        var nomesApps = {};
        todas.forEach(function (t) { nomesApps[nomeApp(t)] = true; });

        return {
            total: doApp.length,
            atrasadas: atrasadas.length,
            nComigo: nComigo,
            aguardando: aguardando,
            concluidas: concluidas,
            apps: apps,
            faixas: faixas,
            mais15: mais15,
            fila: fila,
            filaEhAtraso: atrasadas.length > 0,
            opcoesApp: Object.keys(nomesApps).sort()
        };
    }

    // ---------- HTML ----------

    function htmlCabecalho(c) {
        var data = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
        var resumo = c.atrasadas
            ? "Você tem <strong>" + plural(c.atrasadas, "tarefa em atraso", "tarefas em atraso") + "</strong>. Comece pelas mais antigas."
            : "Nenhuma tarefa em atraso.";

        var chips = [7, 30, 90].map(function (p) {
            return '<button type="button" class="vh-chip" data-periodo="' + p + '" aria-pressed="' + (estado.periodo === p) + '">' + p + " dias</button>";
        }).join("");

        opcoesApp = c.opcoesApp.slice();
        var valorApp = estado.app === "todos" ? "" : estado.app;

        var pOk = c.total ? (c.total - c.atrasadas) : 0;

        return '<section class="vh-hero">' +
            '<img class="vh-ast vh-ast-g" src="' + CFG.asterisco + '" alt="" aria-hidden="true">' +
            '<img class="vh-ast vh-ast-p" src="' + CFG.asterisco + '" alt="" aria-hidden="true">' +
            '<div class="vh-topo">' +
                "<div>" +
                    '<p class="vh-data">' + esc(data) + "</p>" +
                    '<h2 class="vh-ola">Olá' + (nomeUsuario ? ", " + esc(nomeUsuario) : "") + "</h2>" +
                    '<p class="vh-resumo">' + resumo + "</p>" +
                "</div>" +
                '<button type="button" class="vh-nova" data-abrir="1">+ Abrir nova solicitação</button>' +
                "</div>" +
                '<div class="vh-topo vh-topo-filtros">' +
                '<div class="vh-filtros">' +
                    '<span class="vh-rot">Período</span>' + chips +
                    '<label class="vh-rot" for="vh-app-q">Aplicativo</label>' +
                    '<span class="vh-combo"><input id="vh-app-q" class="vh-select vh-combo-in" type="text" role="combobox" aria-expanded="false" aria-controls="vh-app-lista" autocomplete="off" placeholder="Todos (digite para buscar)" value="' + esc(valorApp) + '">' +
                    (valorApp ? '<button type="button" class="vh-combo-x" data-limpar-app="1" aria-label="Mostrar todos os aplicativos">×</button>' : "") +
                    "</span>" +
                    '<button type="button" class="vh-chip" data-atraso="1" aria-pressed="' + estado.soAtraso + '">Só em atraso</button>' +
                "</div>" +
            "</div>" +
            '<div class="vh-cards">' +
                '<a class="vh-card vh-card-dest" href="/my/tasks">' +
                    '<span class="vh-c-rot">Tarefas pendentes comigo</span>' +
                    '<span class="vh-c-linha"><span class="vh-c-num">' + c.total + "</span>" +
                    (c.atrasadas ? '<span class="vh-c-alerta">' + c.atrasadas + " em atraso</span>" : "") + "</span>" +
                    '<span class="vh-c-barra" aria-hidden="true"><i style="flex:' + pOk + '"></i><b style="flex:' + c.atrasadas + '"></b></span>' +
                    '<span class="vh-c-sub">Abrir minhas tarefas →</span>' +
                "</a>" +
                '<a class="vh-card" href="/my/tasks">' +
                    '<span class="vh-c-rot">Abri e preciso responder</span>' +
                    '<span class="vh-c-num">' + c.nComigo + "</span>" +
                    '<span class="vh-c-sub">Solicitações suas paradas com você</span>' +
                "</a>" +
                '<a class="vh-card" href="/report/my">' +
                    '<span class="vh-c-rot">Aguardando outras pessoas</span>' +
                    '<span class="vh-c-num">' + c.aguardando + "</span>" +
                    '<span class="vh-c-sub">Solicitações suas em andamento</span>' +
                "</a>" +
                '<a class="vh-card" href="/report/my">' +
                    '<span class="vh-c-rot">Concluídas em ' + estado.periodo + " dias</span>" +
                    '<span class="vh-c-num">' + c.concluidas + "</span>" +
                    '<span class="vh-c-sub">Solicitações que você abriu</span>' +
                "</a>" +
            "</div>" +
        "</section>";
    }

    function htmlApps(c) {
        var max = c.apps.length ? c.apps[0].total : 1;
        var topo = c.apps.slice(0, 4);
        var resto = c.apps.slice(4);
        var linhas = topo.map(function (a) {
            var w = Math.max(3, Math.round(a.total / max * 100));
            var pOk = Math.round(a.ok / a.total * 100);
            return '<div class="vh-linha">' +
                '<span class="vh-nome" title="' + esc(a.nome) + '">' + esc(a.nome) + "</span>" +
                '<span class="vh-trilha"><span style="width:' + w + "%;background:linear-gradient(90deg,#3b3480 0 " + pOk + "%,#fec53e " + pOk + '% 100%)"></span></span>' +
                '<span class="vh-val">' + a.total + "</span>" +
            "</div>";
        }).join("");
        if (resto.length) {
            var somaResto = resto.reduce(function (t, a) { return t + a.total; }, 0);
            linhas += '<p class="vh-nota">+ ' + plural(resto.length, "outro aplicativo", "outros aplicativos") + " com " + plural(somaResto, "tarefa", "tarefas") + "</p>";
        }
        return '<section class="vh-box vh-box-apps">' +
            '<div class="vh-box-topo"><h3>Minhas tarefas por aplicativo</h3>' +
            '<span class="vh-leg"><span><i class="vh-cor-ok"></i>No prazo</span><span><i class="vh-cor-atraso"></i>Em atraso</span></span></div>' +
            (linhas || '<p class="vh-vazio">Nenhuma tarefa para este filtro.</p>') +
        "</section>";
    }

    function htmlIdade(c) {
        var max = Math.max.apply(null, c.faixas.map(function (f) { return f.ok + f.atraso; }).concat([1]));
        var cols = c.faixas.map(function (f) {
            var n = f.ok + f.atraso;
            var h = n ? Math.max(3, Math.round(n / max * 52)) : 2;
            var hAtraso = n ? Math.round(f.atraso / n * h) : 0;
            return '<div class="vh-col">' +
                '<span class="vh-col-n">' + n + "</span>" +
                '<span class="vh-col-barra' + (n ? "" : " vh-zero") + '" style="height:' + h + 'px">' +
                    '<b style="height:' + hAtraso + 'px"></b><i style="flex:1"></i>' +
                "</span>" +
                '<span class="vh-col-rot">' + f.rot + "</span>" +
            "</div>";
        }).join("");
        var nota = c.mais15
            ? plural(c.mais15, "tarefa está", "tarefas estão") + " com você há mais de 15 dias."
            : "Nenhuma tarefa com mais de 15 dias.";
        return '<section class="vh-box vh-box-idade"><h3>Há quanto tempo estão comigo</h3>' +
            '<div class="vh-cols">' + cols + "</div>" +
            '<p class="vh-nota">' + nota + "</p></section>";
    }

    function htmlFila(c) {
        if (!c.fila.length) {
            return "";
        }
        var itens = c.fila.map(function (t) {
            var d = diasDesde(inicioTarefa(t));
            var prot = t.instance && t.instance.id ? "#" + t.instance.id : "";
            return '<a class="vh-item" href="' + esc(t.taskLink || "/my/tasks") + '">' +
                '<span class="vh-prot">' + esc(prot) + "</span>" +
                '<span class="vh-i-app">' + esc(nomeApp(t)) + "</span>" +
                '<span class="vh-i-etapa">' + esc(etapa(t)) + "</span>" +
                '<span class="vh-dias' + (t.late ? "" : " vh-dias-ok") + '">' + plural(d, "dia", "dias") + "</span>" +
            "</a>";
        }).join("");
        return '<section class="vh-box vh-box-fila">' +
            '<div class="vh-box-topo"><h3>' + (c.filaEhAtraso ? "Precisam da sua ação primeiro" : "Tarefas mais antigas") + "</h3>" +
            '<a class="vh-link" href="/my/tasks">Ver todas as ' + plural(c.total, "tarefa", "tarefas") + "</a></div>" +
            itens + "</section>";
    }

    function htmlAbrir() {
        return '<section class="vh-abrir" id="vh-abrir">' +
            '<div class="vh-abrir-txt"><h3>Precisa abrir uma solicitação?</h3>' +
            "<p>Digite o que você precisa ou escolha um serviço na lista logo abaixo.</p></div>" +
            '<div class="vh-abrir-busca"><input id="vh-abrir-q" type="search" placeholder="Ex.: acesso, estágio, certificado, nota fiscal" autocomplete="off">' +
            '<button type="button" data-abrir="2">Buscar serviço</button></div>' +
        "</section>";
    }

    function irParaCatalogo(texto) {
        var campo = document.getElementById("appSearchInput");
        if (!campo) {
            location.href = "/my/services";
            return;
        }
        if (typeof texto === "string") {
            campo.value = texto;
            campo.dispatchEvent(new Event("input", { bubbles: true }));
            campo.dispatchEvent(new Event("keyup", { bubbles: true }));
        }
        var alvo = campo.closest(".search-sticky-container") || campo;
        alvo.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(function () {
            campo.focus();
        }, 400);
    }

    function renderizar() {
        var c = calcular();
        painel.innerHTML = htmlCabecalho(c);
    }

    // ---------- CSS ----------

    function injetarCss() {
        if (document.getElementById(CFG.id + "-css")) {
            return;
        }
        var P = "#" + CFG.id;
        var s = document.createElement("style");
        s.id = CFG.id + "-css";
        s.textContent = [
            ".vh-oculto{display:none!important}",
            P + "{--vh-navy:#1d1934;--vh-roxo:#3b3480;--vh-amarelo:#fec53e;--vh-claro:#c9c6e0;--vh-cinza:#5d5878;--vh-borda:#e4e2ee;font-family:inherit;color:var(--vh-navy);margin:0 0 1.5rem;width:100%}",
            P + " *{box-sizing:border-box}",
            P + " h2," + P + " h3," + P + " p{margin:0}",
            P + " .vh-hero{position:relative;overflow:hidden;background:var(--vh-navy);border-radius:20px;padding:32px 32px 56px;display:flex;flex-direction:column;gap:26px}",
            P + " .vh-ast{position:absolute;pointer-events:none}",
            P + " .vh-ast-g{width:480px;height:480px;right:-90px;top:50%;transform:translateY(-50%) rotate(12deg);opacity:.13}",
            P + " .vh-ast-p{width:90px;height:90px;left:38%;top:-30px;opacity:.1}",
            P + " .vh-topo{position:relative;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:20px}",
            P + " .vh-data{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--vh-amarelo);font-weight:600;margin-bottom:6px}",
            P + " .vh-ola{font-size:32px;font-weight:700;color:#fff;line-height:1.15}",
            P + " .vh-resumo{font-size:15px;color:var(--vh-claro);margin-top:6px}",
            P + " .vh-resumo strong{color:#fff}",
            P + " .vh-filtros{display:flex;flex-wrap:wrap;align-items:center;gap:8px}",
            P + " .vh-rot{font-size:12px;color:var(--vh-claro);margin:0 2px 0 8px}",
            P + " .vh-chip," + P + " .vh-select{font-family:inherit;font-size:13px;font-weight:500;line-height:1;min-height:36px;border-radius:999px;padding:0 14px;color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25);cursor:pointer}",
            P + " .vh-chip[aria-pressed=true]{background:var(--vh-amarelo);border-color:var(--vh-amarelo);color:var(--vh-navy)}",
            P + " .vh-select{max-width:260px}",
            P + " .vh-select option{color:var(--vh-navy)}",
            P + " .vh-chip:focus-visible," + P + " .vh-select:focus-visible," + P + " a:focus-visible{outline:2px solid var(--vh-amarelo);outline-offset:2px}",
            P + " .vh-cards{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}",
            P + " .vh-card{display:flex;flex-direction:column;gap:10px;padding:20px 22px;border-radius:18px;color:#fff;text-decoration:none;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}",
            P + " .vh-card:hover{color:#fff;text-decoration:none}",
            P + " .vh-card-dest{background:rgba(254,197,62,.16);border-color:rgba(254,197,62,.5)}",
            P + " .vh-c-rot{font-size:13px;font-weight:500;color:var(--vh-claro)}",
            P + " .vh-card-dest .vh-c-rot{color:#fde2a1}",
            P + " .vh-c-linha{display:flex;align-items:baseline;gap:10px}",
            P + " .vh-c-num{font-size:42px;font-weight:700;line-height:1}",
            P + " .vh-c-alerta{font-size:14px;font-weight:600;color:var(--vh-amarelo)}",
            P + " .vh-c-barra{display:flex;height:6px;border-radius:3px;overflow:hidden;background:rgba(255,255,255,.15)}",
            P + " .vh-c-barra i{background:#8f88e6}",
            P + " .vh-c-barra b{background:var(--vh-amarelo)}",
            P + " .vh-c-sub{font-size:12px;color:var(--vh-claro)}",
            P + " .vh-corpo{position:relative;margin-top:-24px;padding:0 16px;display:flex;flex-direction:column;gap:20px}",
            P + " .vh-grade{display:flex;flex-wrap:wrap;gap:20px}",
            P + " .vh-box{background:#fff;border:1px solid var(--vh-borda);border-radius:18px;padding:22px 24px;display:flex;flex-direction:column;gap:12px}",
            P + " .vh-box-apps{flex:999 1 480px;min-width:0}",
            P + " .vh-box-idade{flex:1 1 320px;min-width:0}",
            P + " .vh-box h3{font-size:17px;font-weight:600}",
            P + " .vh-box-topo{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:12px}",
            P + " .vh-leg{display:flex;gap:14px;font-size:12px;color:var(--vh-cinza)}",
            P + " .vh-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}",
            P + " .vh-cor-ok{background:var(--vh-roxo)}",
            P + " .vh-cor-atraso{background:var(--vh-amarelo)}",
            P + " .vh-linha{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr) 32px;gap:12px;align-items:center;font-size:14px}",
            P + " .vh-nome{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            P + " .vh-trilha{display:block;height:10px;border-radius:5px;background:#efedf5;overflow:hidden}",
            P + " .vh-trilha span{display:block;height:100%;border-radius:5px}",
            P + " .vh-val{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}",
            P + " .vh-cols{display:flex;align-items:flex-end;gap:14px;height:160px}",
            P + " .vh-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:6px}",
            P + " .vh-col-n{font-size:14px;font-weight:600}",
            P + " .vh-col-barra{width:70%;display:flex;flex-direction:column-reverse;border-radius:8px 8px 3px 3px;overflow:hidden;background:var(--vh-roxo)}",
            P + " .vh-col-barra b{display:block;background:var(--vh-amarelo)}",
            P + " .vh-col-barra.vh-zero{background:#d8d5e6}",
            P + " .vh-col-rot{font-size:12px;color:var(--vh-cinza);white-space:nowrap}",
            P + " .vh-nota," + P + " .vh-vazio{font-size:13px;color:var(--vh-cinza)}",
            P + " .vh-link{font-size:13px;font-weight:500;color:var(--vh-roxo)}",
            P + " .vh-item{display:grid;grid-template-columns:100px minmax(0,1fr) minmax(0,1fr) auto;gap:16px;align-items:center;padding:12px 14px;border-radius:12px;background:#faf9fc;color:var(--vh-navy);text-decoration:none}",
            P + " .vh-item:hover{color:var(--vh-navy);text-decoration:none;background:#f3f1f9}",
            P + " .vh-prot{font-size:13px;color:var(--vh-cinza);font-variant-numeric:tabular-nums}",
            P + " .vh-i-app{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            P + " .vh-i-etapa{font-size:13px;color:var(--vh-cinza);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            P + " .vh-dias{font-size:12px;font-weight:600;color:#6b4e00;background:#fff1c7;border-radius:999px;padding:4px 10px;white-space:nowrap}",
            P + " .vh-dias-ok{color:var(--vh-roxo);background:#ecebf8}",
            P + " .vh-card," + P + " .vh-box," + P + " .vh-item{transition:transform .2s ease,box-shadow .2s ease}",
            P + " .vh-card:hover," + P + " .vh-box:hover{transform:translateY(-3px);box-shadow:0 10px 28px rgba(29,25,52,.14)}",
            P + " .vh-carregando{padding:24px 32px;border-radius:20px;background:var(--vh-navy);color:var(--vh-claro);font-size:14px}",
            P + " .vh-erro{padding:12px 16px;border-radius:12px;background:#fff1c7;color:#6b4e00;font-size:13px}",
            P + " .vh-corpo{gap:12px}",
            P + " .vh-grade{gap:12px}",
            P + " .vh-box{padding:14px 18px;gap:8px;border-radius:14px}",
            P + " .vh-box h3{font-size:14px}",
            P + " .vh-box-apps{flex:999 1 420px}",
            P + " .vh-box-idade{flex:1 1 260px}",
            P + " .vh-leg{font-size:11px;gap:10px}",
            P + " .vh-linha{grid-template-columns:minmax(0,190px) minmax(0,1fr) 26px;gap:10px;font-size:12.5px}",
            P + " .vh-trilha{height:6px;border-radius:3px}",
            P + " .vh-trilha span{border-radius:3px}",
            P + " .vh-cols{height:86px;gap:10px}",
            P + " .vh-col{gap:3px}",
            P + " .vh-col-n{font-size:12px}",
            P + " .vh-col-barra{width:56%;border-radius:5px 5px 2px 2px}",
            P + " .vh-col-rot{font-size:11px}",
            P + " .vh-nota{font-size:12px}",
            P + " .vh-box:hover{transform:none;box-shadow:0 4px 14px rgba(29,25,52,.08)}",
            P + " .vh-nova{font-family:inherit;font-size:15px;font-weight:700;border:0;border-radius:12px;padding:12px 20px;background:var(--vh-amarelo);color:var(--vh-navy);cursor:pointer;box-shadow:0 6px 18px rgba(254,197,62,.35);align-self:flex-start}",
            P + " .vh-nova:hover{background:#ffd666}",
            P + " .vh-topo-filtros{justify-content:flex-start;margin-top:-10px}",
            P + " .vh-abrir{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;background:#fff8e6;border:2px solid var(--vh-amarelo);border-radius:16px;padding:18px 22px}",
            P + " .vh-abrir h3{font-size:18px;font-weight:700}",
            P + " .vh-abrir p{font-size:13px;color:var(--vh-cinza);margin-top:4px}",
            P + " .vh-abrir-busca{display:flex;gap:8px;flex:1 1 380px;max-width:560px}",
            P + " .vh-abrir-busca input{flex:1;min-width:0;font-family:inherit;font-size:14px;padding:11px 14px;border:1px solid var(--vh-borda);border-radius:10px;background:#fff}",
            P + " .vh-abrir-busca input:focus{outline:2px solid var(--vh-amarelo);outline-offset:1px}",
            P + " .vh-abrir-busca button{font-family:inherit;font-size:14px;font-weight:700;border:0;border-radius:10px;padding:0 18px;background:var(--vh-navy);color:#fff;cursor:pointer;white-space:nowrap}",
            P + " .vh-hero{padding:18px 24px 38px;gap:12px;border-radius:16px}",
            P + " .vh-ast-g{width:300px;height:300px;right:-60px}",
            P + " .vh-data{font-size:11px;margin-bottom:2px}",
            P + " .vh-ola{font-size:24px}",
            P + " .vh-resumo{font-size:13px;margin-top:2px}",
            P + " .vh-topo{align-items:center;gap:12px}",
            P + " .vh-topo-filtros{margin-top:-4px}",
            P + " .vh-chip," + P + " .vh-select{min-height:28px;font-size:12px;padding:0 11px}",
            P + " .vh-nova{font-size:14px;padding:10px 18px;align-self:center}",
            P + " .vh-cards{gap:10px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}",
            P + " .vh-card{flex-direction:row;flex-wrap:wrap;align-items:center;gap:2px 10px;padding:10px 14px;border-radius:12px}",
            P + " .vh-c-rot{flex:1 1 100%;font-size:12px}",
            P + " .vh-c-num{font-size:26px}",
            P + " .vh-c-linha{gap:8px}",
            P + " .vh-c-alerta{font-size:12px}",
            P + " .vh-c-barra{flex:1 1 100%;height:4px;margin-top:2px}",
            P + " .vh-c-sub{font-size:11px;flex:1 1 0;min-width:0}",
            P + " .vh-card-dest .vh-c-sub{flex:1 1 100%}",
            P + " .vh-corpo{margin-top:-22px;padding:0 12px;gap:10px}",
            P + " .vh-grade{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr) minmax(200px,.55fr);gap:10px;align-items:stretch}",
            P + " .vh-box{padding:12px 16px;gap:6px}",
            P + " .vh-box h3{font-size:13.5px}",
            P + " .vh-linha{grid-template-columns:minmax(0,150px) minmax(0,1fr) 24px;font-size:12px}",
            P + " .vh-cols{height:70px}",
            P + " .vh-box-fila .vh-link{font-size:12px}",
            P + " .vh-item{grid-template-columns:52px minmax(0,1fr) auto;gap:10px;padding:5px 10px;border-radius:8px}",
            P + " .vh-item .vh-i-etapa{display:none}",
            P + " .vh-prot{font-size:11.5px}",
            P + " .vh-i-app{font-size:12.5px}",
            P + " .vh-dias{font-size:11px;padding:2px 8px}",
            P + " .vh-abrir{padding:10px 16px;gap:12px;border-radius:12px}",
            P + "{margin-bottom:12px}",
            P + " .vh-hero{padding-bottom:18px}",
            P + " .vh-combo{position:relative;display:inline-flex;align-items:center}",
            P + " .vh-combo-in{cursor:text;width:260px;padding-right:30px}",
            P + " .vh-combo-in::placeholder{color:#fff;opacity:.85}",
            P + " .vh-combo-in:focus{outline:2px solid var(--vh-amarelo);outline-offset:1px;background:rgba(255,255,255,.16)}",
            P + " .vh-combo-x{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:#fff;font-size:16px;line-height:1;cursor:pointer;padding:2px 6px}",
            "#vh-app-lista{position:fixed;z-index:2000;display:none;margin:0;padding:6px;list-style:none;max-height:280px;overflow:auto;background:#fff;border:1px solid #e4e2ee;border-radius:12px;box-shadow:0 12px 30px rgba(29,25,52,.18);font-size:13px;color:#1d1934;max-width:420px}",
            "#vh-app-lista li{padding:8px 10px;border-radius:8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            "#vh-app-lista li[data-app]:hover,#vh-app-lista li.vh-li-marcado{background:#f3f1f9}",
            "#vh-app-lista li[aria-selected=true]{font-weight:600;color:#3b3480}",
            "#vh-app-lista .vh-li-todos{color:#5d5878;border-bottom:1px solid #efedf5;border-radius:8px 8px 0 0}",
            "#vh-app-lista .vh-li-vazio{color:#5d5878;cursor:default}",
            P + " .vh-nota{font-size:11.5px}",
            P + " .vh-abrir h3{font-size:15px}",
            P + " .vh-abrir p{font-size:12px;margin-top:2px}",
            P + " .vh-abrir-busca input{padding:8px 12px;font-size:13px}",
            P + " .vh-abrir-busca button{font-size:13px;padding:0 14px}",
            "@media (max-width:1100px){" + P + " .vh-grade{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}" + P + " .vh-box-idade{grid-column:1 / -1}}",
            "@media (max-width:760px){" + P + " .vh-grade{grid-template-columns:minmax(0,1fr)}}",
            "@media (max-width:700px){" + P + " .vh-hero{padding:24px 20px 48px}" + P + " .vh-corpo{padding:0}" + P + " .vh-item{grid-template-columns:minmax(0,1fr) auto}" + P + " .vh-prot," + P + " .vh-i-etapa{display:none}}",
            "@media (prefers-reduced-motion:reduce){" + P + " .vh-card," + P + " .vh-box," + P + " .vh-item{transition:none}" + P + " .vh-card:hover," + P + " .vh-box:hover{transform:none}}"
        ].join("\n");
        document.head.appendChild(s);
    }

    // ---------- Largura total ----------
    // O Zeev centraliza a lista numa coluna estreita (max-width/col do Bootstrap).
    // Sobe a partir do painel liberando cada ancestral mais estreito que o pai,
    // até encontrar um ancestral que divide a linha com outro elemento (ex.: menu lateral).

    function ladoALado(no, pai) {
        var r = no.getBoundingClientRect();
        return Array.prototype.some.call(pai.children, function (s) {
            if (s === no || !s.offsetParent) {
                return false;
            }
            var q = s.getBoundingClientRect();
            return q.width > 0 && q.height > 0 && q.top < r.bottom && q.bottom > r.top &&
                (q.right <= r.left + 1 || q.left >= r.right - 1);
        });
    }

    function expandirLargura() {
        if (!CFG.larguraTotal) {
            return;
        }
        var no = painel.parentElement;
        while (no && no !== document.body && no.parentElement) {
            var pai = no.parentElement;
            if (pai === document.body || ladoALado(no, pai)) {
                break;
            }
            var cs = getComputedStyle(pai);
            var livre = pai.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            if (livre - no.getBoundingClientRect().width > 24) {
                ["max-width:none", "width:100%", "flex:1 1 100%", "margin-left:0", "margin-right:0"].forEach(function (d) {
                    var p = d.split(":");
                    no.style.setProperty(p[0], p[1], "important");
                });
                no.setAttribute("data-vh-expandido", "");
            }
            no = pai;
        }
    }

    // ---------- Montagem ----------

    function semAcento(t) {
        return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    }

    function esconderListaApp() {
        if (listaApp) {
            listaApp.style.display = "none";
        }
        marcadoApp = -1;
        var campo = document.getElementById("vh-app-q");
        if (campo) {
            campo.setAttribute("aria-expanded", "false");
        }
    }

    function mostrarListaApp(campo) {
        if (!listaApp) {
            listaApp = document.createElement("ul");
            listaApp.id = "vh-app-lista";
            listaApp.setAttribute("role", "listbox");
            document.body.appendChild(listaApp);
            listaApp.addEventListener("mousedown", function (e) {
                var li = e.target.closest("li[data-app]");
                if (li) {
                    e.preventDefault();
                    escolherApp(li.getAttribute("data-app"));
                }
            });
        }
        var termo = semAcento(campo.value).trim();
        var achados = opcoesApp.filter(function (n) {
            return !termo || semAcento(n).indexOf(termo) !== -1;
        });
        var itens = ['<li data-app="todos" class="vh-li-todos">Todos os aplicativos</li>'].concat(achados.map(function (n) {
            return '<li data-app="' + esc(n) + '"' + (estado.app === n ? ' aria-selected="true"' : "") + ">" + esc(n) + "</li>";
        }));
        if (!achados.length) {
            itens.push('<li class="vh-li-vazio">Nenhum aplicativo encontrado</li>');
        }
        listaApp.innerHTML = itens.join("");
        var r = campo.getBoundingClientRect();
        listaApp.style.left = r.left + "px";
        listaApp.style.top = (r.bottom + 4) + "px";
        listaApp.style.minWidth = Math.max(r.width, 260) + "px";
        listaApp.style.display = "block";
        marcadoApp = -1;
        campo.setAttribute("aria-expanded", "true");
    }

    function moverMarcaApp(passo) {
        if (!listaApp || listaApp.style.display === "none") {
            return;
        }
        var lis = listaApp.querySelectorAll("li[data-app]");
        if (!lis.length) {
            return;
        }
        marcadoApp = (marcadoApp + passo + lis.length) % lis.length;
        lis.forEach(function (li, i) {
            li.classList.toggle("vh-li-marcado", i === marcadoApp);
        });
        lis[marcadoApp].scrollIntoView({ block: "nearest" });
    }

    function escolherApp(nome) {
        estado.app = nome || "todos";
        esconderListaApp();
        renderizar();
    }

    function ligarEventos() {
        painel.addEventListener("input", function (e) {
            if (e.target.id === "vh-app-q") {
                mostrarListaApp(e.target);
            }
        });
        painel.addEventListener("focusin", function (e) {
            if (e.target.id === "vh-app-q") {
                e.target.select();
                mostrarListaApp(e.target);
            }
        });
        painel.addEventListener("focusout", function (e) {
            if (e.target.id === "vh-app-q") {
                setTimeout(esconderListaApp, 150);
            }
        });
        window.addEventListener("scroll", esconderListaApp, true);
        window.addEventListener("resize", esconderListaApp);
        painel.addEventListener("click", function (e) {
            if (e.target.closest("[data-limpar-app]")) {
                escolherApp("todos");
                return;
            }
            var abrir = e.target.closest("[data-abrir]");
            if (abrir) {
                if (abrir.getAttribute("data-abrir") === "1") {
                    var faixa = document.getElementById("vh-abrir");
                    if (faixa) {
                        faixa.scrollIntoView({ behavior: "smooth", block: "center" });
                        setTimeout(function () {
                            var q = document.getElementById("vh-abrir-q");
                            if (q) {
                                q.focus();
                            }
                        }, 400);
                    } else {
                        irParaCatalogo();
                    }
                } else {
                    var q2 = document.getElementById("vh-abrir-q");
                    irParaCatalogo(q2 ? q2.value : "");
                }
                return;
            }
            var b = e.target.closest("[data-periodo],[data-atraso]");
            if (!b) {
                return;
            }
            if (b.hasAttribute("data-periodo")) {
                estado.periodo = Number(b.getAttribute("data-periodo"));
            } else {
                estado.soAtraso = !estado.soAtraso;
            }
            renderizar();
            var foco = painel.querySelector(b.hasAttribute("data-periodo")
                ? '[data-periodo="' + estado.periodo + '"]' : "[data-atraso]");
            if (foco) {
                foco.focus();
            }
        });
        painel.addEventListener("keydown", function (e) {
            if (e.target.id === "vh-app-q") {
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    if (!listaApp || listaApp.style.display === "none") {
                        mostrarListaApp(e.target);
                    }
                    moverMarcaApp(e.key === "ArrowDown" ? 1 : -1);
                } else if (e.key === "Enter") {
                    e.preventDefault();
                    var lis = listaApp ? listaApp.querySelectorAll("li[data-app]") : [];
                    if (marcadoApp >= 0 && lis[marcadoApp]) {
                        escolherApp(lis[marcadoApp].getAttribute("data-app"));
                    } else if (!e.target.value.trim()) {
                        escolherApp("todos");
                    } else if (lis.length > 1) {
                        escolherApp(lis[1].getAttribute("data-app"));
                    }
                } else if (e.key === "Escape") {
                    esconderListaApp();
                    e.target.blur();
                }
                return;
            }
            if (e.target.id === "vh-abrir-q" && e.key === "Enter") {
                irParaCatalogo(e.target.value);
            }
        });
    }

    function iniciar() {
        var titulo = document.querySelector("#crudList h2");
        if (!titulo) {
            return false;
        }
        if (document.getElementById(CFG.id)) {
            return true;
        }
        var m = (titulo.textContent || "").match(/(?:Ol[aá]|Bom dia|Boa tarde|Boa noite),\s*(.+)$/i);
        nomeUsuario = m ? m[1].trim().split(/\s+/)[0] : "";

        injetarCss();
        painel = document.createElement("div");
        painel.id = CFG.id;
        painel.innerHTML = '<div class="vh-carregando">Carregando seus indicadores…</div>';
        titulo.parentNode.insertBefore(painel, titulo.nextSibling);
        expandirLargura();
        ligarEventos();

        carregar().then(function (d) {
            dados = d;
            renderizar();
            titulo.classList.add("vh-oculto");
        }).catch(function (e) {
            console.warn("[vitru-home] falha ao carregar indicadores", e);
            painel.innerHTML = '<p class="vh-erro">Não foi possível carregar seus indicadores agora. Os aplicativos abaixo funcionam normalmente.</p>';
        });
        return true;
    }

    // A lista de apps é montada depois do carregamento; tenta por até 10 s
    var tentativas = 0;
    var timer = setInterval(function () {
        tentativas++;
        if (iniciar() || tentativas > 40) {
            clearInterval(timer);
        }
    }, 250);
})();
