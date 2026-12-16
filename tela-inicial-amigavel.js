// Tela inicial mais amigavel (Iniciar aplicativos) - v0.5 protótipo
// Destino: arquivo carregado pelo Código customizado da Zeev.
// Roda em todas as páginas, por isso só age em /my/services.
(function () {
    if (!/^\/my\/services/i.test(location.pathname)) {
        return;
    }
    if (window.__telaAmigavelIniciada) {
        return;
    }
    window.__telaAmigavelIniciada = true;

    var ID = "tela-amigavel";
    var MAX_PAGINAS = 10;

    var ICONES = [
        ["acad", "📚", "#f1ebfb"],
        ["acess", "🔑", "#e8f1fb"],
        ["administr", "🗂️", "#e6f6ee"],
        ["comerc", "🤝", "#fdeee8"],
        ["csc", "🗂️", "#e6f6ee"],
        ["est", "🎓", "#e8f1fb"],
        ["financ", "💰", "#fdf3dc"],
        ["jur", "⚖️", "#eceef3"],
        ["market", "📣", "#fdeee8"],
        ["pedag", "🧑‍🏫", "#fdf3dc"],
        ["plataf", "🌐", "#e8f1fb"],
        ["polo", "📍", "#e5f4f7"],
        ["process", "⚙️", "#eceef3"],
        ["regul", "📜", "#f1ebfb"],
        ["tecnol", "💻", "#e5f4f7"]
    ];

    function norm(t) {
        return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    }

    function esc(t) {
        return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function iconeDaArea(nome) {
        var n = norm(nome);
        for (var i = 0; i < ICONES.length; i++) {
            if (n.indexOf(ICONES[i][0]) === 0 || n.indexOf(ICONES[i][0]) > 0) {
                return ICONES[i];
            }
        }
        return ["", "📁", "#eceef3"];
    }

    function buscar(url) {
        return fetch(url, { credentials: "include", headers: { accept: "application/json" } })
            .then(function (r) {
                if (!r.ok) {
                    throw new Error("HTTP " + r.status);
                }
                return r.json();
            });
    }

    function buscarTudo(base) {
        var todos = [];
        function pagina(n) {
            return buscar(base + "?pageNumber=" + n + "&recordsPerPage=100").then(function (lista) {
                if (!Array.isArray(lista) || !lista.length) {
                    return todos;
                }
                todos = todos.concat(lista);
                if (lista.length < 100 || n >= MAX_PAGINAS) {
                    return todos;
                }
                return pagina(n + 1);
            });
        }
        return pagina(1);
    }

    function injetarCss() {
        if (document.getElementById(ID + "-css")) {
            return;
        }
        var p = "#" + ID;
        var s = document.createElement("style");
        s.id = ID + "-css";
        s.textContent = [
            "#painel-vitru-home{display:none!important}",
            ".filters-nav-desktop-wrap{display:none!important}",
            "#crudList h2.ta-saudacao{font-size:1.9rem;font-weight:700;margin-bottom:.25rem!important}",
            ".ta-sub{text-align:center;color:#5b5b70;margin:0 0 1rem;font-size:1rem}",
            p + "{margin:1rem 0 .5rem;color:#1d1934}",
            p + " .ta-hoje{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:.75rem;margin-bottom:1.25rem}",
            p + " .ta-card{display:flex;gap:.9rem;align-items:center;background:#fff;border:1px solid #e6e6ee;border-radius:16px;padding:.9rem 1.1rem;color:inherit;text-decoration:none;transition:box-shadow .15s,transform .15s}",
            p + " .ta-card:hover{box-shadow:0 6px 18px rgba(30,30,60,.08);transform:translateY(-1px);color:inherit}",
            p + " .ta-ic{width:44px;height:44px;border-radius:13px;display:grid;place-items:center;font-size:1.35rem;flex:none}",
            p + " .ta-num{font-size:1.5rem;font-weight:700;line-height:1.1;display:block}",
            p + " .ta-txt{font-size:.85rem;color:#55556a}",
            p + " .ta-txt b{color:#c0392b;font-weight:600}",
            p + " .ta-ir{margin-left:auto;color:#2a78c7;font-size:.82rem;white-space:nowrap}",
            p + " h3{font-size:1.02rem;font-weight:700;margin:1.2rem 0 .6rem}",
            p + " .ta-atalhos{display:flex;gap:.5rem;flex-wrap:wrap}",
            p + " .ta-atalho{display:inline-flex;align-items:center;gap:.4rem;background:#fff;border:1px solid #e6e6ee;border-radius:999px;padding:.45rem .9rem;font-size:.86rem;color:inherit;text-decoration:none;cursor:pointer}",
            p + " .ta-atalho:hover{border-color:#2a78c7;color:inherit}",
            p + " .ta-areas{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:.6rem}",
            p + " .ta-area{display:flex;gap:.6rem;align-items:center;background:#fff;border:2px solid transparent;box-shadow:0 0 0 1px #e6e6ee inset;border-radius:14px;padding:.6rem .7rem;text-align:left;font:inherit;color:inherit;cursor:pointer}",
            p + " .ta-area:hover{box-shadow:0 0 0 1px #2a78c7 inset}",
            p + " .ta-area.ta-on{border-color:#2a78c7;background:#eef5fc}",
            p + " .ta-area i{font-style:normal;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;font-size:1.05rem;flex:none}",
            p + " .ta-area span{font-size:.84rem;font-weight:600;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
            ".app-card{border-radius:16px;border:1px solid #e6e6ee;box-shadow:none;transition:box-shadow .15s,transform .15s,border-color .15s}",
            ".app-card:not(.app-card-create):hover{box-shadow:0 8px 22px rgba(30,30,60,.09);transform:translateY(-2px);border-color:var(--ta-cor,#2a78c7)}",
            ".app-card:not(.app-card-create) .card-body{display:flex;flex-direction:column;gap:.6rem;padding:1rem 1.1rem}",
            ".app-card:not(.app-card-create) .card-header-section{display:grid;grid-template-columns:44px 1fr;column-gap:.8rem;row-gap:.25rem;align-items:center;padding-right:1.6rem}",
            ".app-card:not(.app-card-create) .app-card-type-icon{grid-row:1 / span 2;width:44px;height:44px;border-radius:13px;display:grid;place-items:center;margin:0}",
            ".app-card:not(.app-card-create) .card-title{margin:0;font-size:.98rem;font-weight:700;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
            ".app-card .card-title-version{display:none}",
            ".app-card:not(.app-card-create) .card-meta-row{display:flex;flex-wrap:wrap;gap:.3rem;margin:0}",
            ".app-card .team-tag{max-width:100%!important;font-size:.72rem}",
            ".app-card:not(.app-card-create) .card-header-section{grid-template-columns:44px minmax(0,1fr)!important}",
            ".app-card:not(.app-card-create) .card-meta-row{min-width:0}",
            ".app-card .team-tag{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
            ".app-card:not(.app-card-create) .card-description-section{flex:1 0 auto!important;height:auto!important;max-height:none!important;overflow:visible!important}",
            ".app-card:not(.app-card-create) .card-text{font-size:.86rem;line-height:1.45;color:#55556a;margin:0;display:-webkit-box;-webkit-line-clamp:3!important;-webkit-box-orient:vertical;overflow:hidden;max-height:none!important}",
            ".app-card .card-text.ta-sem-desc{color:#8a8aa0;font-style:italic}",
            ".app-card:not(.app-card-create) .card-actions{max-height:none!important;height:auto!important;opacity:1!important;overflow:visible!important;margin-top:auto!important}",
            "#appsResultsPane .app-card-item{height:auto!important}",
            ".app-card:not(.app-card-create){height:auto!important;min-height:100%;overflow:hidden}",
            ".app-card:not(.app-card-create) .card-body{padding:0!important;gap:0!important;height:auto!important;min-height:100%}",
            ".app-card:not(.app-card-create) .card-header-section{background:var(--ta-bg,#eceef3);padding:1rem 1.1rem!important;display:grid!important;grid-template-columns:52px minmax(0,1fr)!important;column-gap:.85rem!important;align-items:center}",
            ".app-card:not(.app-card-create) .app-card-type-icon{width:52px!important;height:52px!important;border-radius:16px!important;background:#fff!important;box-shadow:0 2px 8px rgba(0,0,0,.08)}",
            ".app-card:not(.app-card-create) .app-card-type-icon svg{width:26px;height:26px}",
            ".app-card:not(.app-card-create) .card-title{font-size:1rem!important}",
            ".app-card:not(.app-card-create) .team-tag{background:rgba(255,255,255,.75)!important;border:0!important;color:#3a3a50!important}",
            ".app-card:not(.app-card-create) .card-description-section{padding:.9rem 1.1rem 0!important}",
            ".app-card:not(.app-card-create) .card-actions{padding:.8rem 1.1rem 1.1rem!important}",
            ".app-card:not(.app-card-create) .btn-open-request{width:100%;background:var(--ta-cor,#2a78c7)!important;border-color:var(--ta-cor,#2a78c7)!important;border-radius:999px!important}",
            ".app-card:not(.app-card-create) .btn-open-request:hover{filter:brightness(.9)}",
            ".app-card .btn-open-request{background:#2a78c7;border-color:#2a78c7;color:#fff;font-weight:600}",
            ".app-card .btn-open-request:hover{background:#1f5f9f;border-color:#1f5f9f;color:#fff}",
            p + " .ta-ajuda{margin-top:1.2rem;background:#fff;border:1px solid #e6e6ee;border-radius:16px;padding:.9rem 1.2rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;font-size:.9rem}",
            p + " .ta-ajuda a{color:#2a78c7;font-weight:600;text-decoration:none;cursor:pointer}"
        ].join("\n");
        document.head.appendChild(s);
    }

    function saudacao() {
        var h2 = document.querySelector("#crudList h2");
        if (!h2 || h2.dataset.taFeito) {
            return;
        }
        var nome = (h2.textContent.match(/Ol[aá],\s*(.+)$/i) || [])[1] || "";
        var hora = new Date().getHours();
        var cumprimento = hora < 12 ? "Bom dia" : (hora < 18 ? "Boa tarde" : "Boa noite");
        h2.textContent = cumprimento + (nome ? ", " + nome.trim() : "");
        h2.classList.add("ta-saudacao");
        h2.dataset.taFeito = "1";
        var sub = document.createElement("p");
        sub.className = "ta-sub";
        sub.textContent = "O que você precisa resolver hoje?";
        h2.parentNode.insertBefore(sub, h2.nextSibling);
        var busca = document.getElementById("appSearchInput");
        if (busca) {
            busca.placeholder = "Busque por assunto: acesso, estágio, certificado, nota fiscal...";
        }
    }

    function ajustarCards() {
        document.querySelectorAll("#appsResultsPane .app-card:not(.app-card-create)").forEach(function (card) {
            if (card.dataset.taCard) {
                return;
            }
            card.dataset.taCard = "1";
            var icone = card.querySelector(".app-card-type-icon");
            if (icone) {
                card.style.setProperty("--ta-cor", icone.style.color || "#2a78c7");
                card.style.setProperty("--ta-bg", icone.style.backgroundColor || "#eceef3");
            }
            var texto = card.querySelector(".card-text");
            if (!texto || !texto.textContent.trim()) {
                var secao = card.querySelector(".card-description-section");
                if (!secao) {
                    secao = document.createElement("div");
                    secao.className = "card-description-section";
                    var acoes = card.querySelector(".card-actions");
                    if (acoes) {
                        acoes.parentNode.insertBefore(secao, acoes);
                    }
                }
                if (!texto) {
                    texto = document.createElement("p");
                    texto.className = "card-text";
                    secao.appendChild(texto);
                }
                texto.classList.add("ta-sem-desc");
                texto.textContent = "Clique em Solicitar para ver os detalhes.";
            }
        });
    }

    function limparDescricoes() {
        ajustarCards();
        var textos = document.querySelectorAll("#appsResultsPane .card-text");
        textos.forEach(function (p) {
            if (p.dataset.taLimpo) {
                return;
            }
            p.dataset.taLimpo = "1";
            var original = p.textContent.trim();
            var t = original;
            t = t.replace(/^Bem[- ]vind[oa]s?\s+(?:ao|à|a|aos)\s+(?:processo|aplicativo|canal)[^.!]*[.!]\s*/i, "");
            t = t.replace(/^Este\s+(?:processo|aplicativo|canal)\s+é\s+destinado\s+(?:à|a|ao|aos|às)\s+/i, "");
            if (t.length > 20 && t !== original) {
                t = t.charAt(0).toUpperCase() + t.slice(1);
                p.title = original;
                p.textContent = t;
            }
        });
    }

    function montarAreas(container) {
        var pills = document.querySelectorAll(".filter-pill");
        var html = '<button type="button" class="ta-area" data-filtro="all" title="Mostrar todos os aplicativos"><i style="background:#eceef3">🗃️</i><span>Todas as categorias</span></button>';
        pills.forEach(function (b) {
            var f = b.dataset.filter;
            if (f === "all" || f === "favorites") {
                return;
            }
            var nome = b.textContent.trim();
            var ic = iconeDaArea(nome);
            html += '<button type="button" class="ta-area" data-filtro="' + esc(f) + '" title="' + esc(nome) + '"><i style="background:' + ic[2] + '">' + ic[1] + "</i><span>" + esc(nome) + "</span></button>";
        });
        container.innerHTML = html;
    }

    function sincronizarAreas() {
        document.querySelectorAll("#" + ID + " .ta-area").forEach(function (t) {
            var pill = document.querySelector('.filter-pill[data-filter="' + t.dataset.filtro + '"]');
            var ativo = pill && pill.getAttribute("aria-pressed") === "true";
            t.classList.toggle("ta-on", !!ativo);
        });
    }

    function clicarPill(filtro) {
        var pill = document.querySelector('.filter-pill[data-filter="' + filtro + '"]');
        if (pill) {
            pill.click();
        }
    }

    function cardResumo(emoji, fundo, numero, texto, acao, link) {
        return '<a class="ta-card" href="' + link + '"><div class="ta-ic" style="background:' + fundo + '">' + emoji + '</div><div><span class="ta-num">' + numero + '</span><span class="ta-txt">' + texto + '</span></div><span class="ta-ir">' + acao + " →</span></a>";
    }

    function resumo(tarefas, minhas) {
        var atrasadas = tarefas.filter(function (t) { return t.late; }).length;
        var ativas = minhas.filter(function (i) { return i.active && !i.simulation; }).length;
        var limite = Date.now() - 30 * 86400000;
        var concluidas = minhas.filter(function (i) {
            return !i.active && i.endDateTime && new Date(i.endDateTime).getTime() >= limite;
        }).length;
        var txtTarefas = "tarefa" + (tarefas.length === 1 ? "" : "s") + " esperando você" + (atrasadas ? " · <b>" + atrasadas + " atrasada" + (atrasadas > 1 ? "s" : "") + "</b>" : "");
        return cardResumo("📋", "#fdeee8", tarefas.length, txtTarefas, "Ver tarefas", "/my/tasks") +
            cardResumo("⏳", "#e8f1fb", ativas, "pedido" + (ativas === 1 ? "" : "s") + " seu" + (ativas === 1 ? "" : "s") + " em andamento", "Acompanhar", "/report/my") +
            cardResumo("✅", "#e6f6ee", concluidas, "pedido" + (concluidas === 1 ? "" : "s") + " concluído" + (concluidas === 1 ? "" : "s") + " nos últimos 30 dias", "Ver histórico", "/report/my");
    }

    function criarPainel() {
        if (document.getElementById(ID)) {
            return;
        }
        var busca = document.querySelector(".search-sticky-container");
        if (!busca) {
            return;
        }
        injetarCss();
        var painel = document.createElement("div");
        painel.id = ID;
        painel.innerHTML =
            '<div class="ta-hoje" id="' + ID + '-hoje"></div>' +
            '<h3>Seus atalhos</h3><div class="ta-atalhos">' +
            '<a class="ta-atalho" data-filtro="favorites">⭐ Meus favoritos</a>' +
            '<a class="ta-atalho" href="/my/tasks">📋 Executar tarefas</a>' +
            '<a class="ta-atalho" href="/report/my">🔍 Acompanhar solicitações</a></div>' +
            '<h3>Escolha por área</h3><div class="ta-areas" id="' + ID + '-areas"></div>';
        busca.parentNode.insertBefore(painel, busca.nextSibling);
        montarAreas(document.getElementById(ID + "-areas"));
        sincronizarAreas();

        painel.addEventListener("click", function (e) {
            var area = e.target.closest(".ta-area");
            var atalho = e.target.closest(".ta-atalho[data-filtro]");
            if (area) {
                var ativa = area.classList.contains("ta-on");
                clicarPill(ativa || area.dataset.filtro === "all" ? "all" : area.dataset.filtro);
                setTimeout(sincronizarAreas, 50);
            } else if (atalho) {
                clicarPill(atalho.dataset.filtro);
                setTimeout(sincronizarAreas, 50);
                var pane = document.getElementById("appsResultsPane");
                if (pane) {
                    pane.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            }
        });

        var hoje = document.getElementById(ID + "-hoje");
        hoje.innerHTML = '<div class="ta-txt">Carregando seu resumo...</div>';
        Promise.all([buscarTudo("/api/2/assignments"), buscarTudo("/api/2/instances")])
            .then(function (r) {
                hoje.innerHTML = resumo(r[0], r[1]);
            })
            .catch(function (e) {
                console.warn("[tela-amigavel] resumo indisponível", e);
                hoje.remove();
            });
    }

    function iniciar() {
        if (!document.querySelector("#crudList h2") || !document.querySelector(".search-sticky-container") || !document.querySelector(".filter-pill")) {
            return false;
        }
        saudacao();
        criarPainel();
        limparDescricoes();
        var pane = document.getElementById("appsResultsPane");
        if (pane && !pane.dataset.taObs) {
            pane.dataset.taObs = "1";
            new MutationObserver(limparDescricoes).observe(pane, { childList: true, subtree: true });
        }
        var nav = document.getElementById("teamFiltersDesktop");
        if (nav && !nav.dataset.taObs) {
            nav.dataset.taObs = "1";
            new MutationObserver(sincronizarAreas).observe(nav, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
        }
        return true;
    }

    var tentativas = 0;
    var timer = setInterval(function () {
        tentativas++;
        if (iniciar() || tentativas > 60) {
            clearInterval(timer);
        }
    }, 250);
})();
