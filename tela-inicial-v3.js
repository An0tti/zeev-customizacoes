// Tela inicial da Zeev - painel Início compacto + Catálogo de serviços - v3.0 protótipo
// Destino: arquivo carregado pelo Código customizado da Zeev.
// Roda em todas as páginas, por isso só age em /my/services.
(function () {
    if (!/^\/my\/services/i.test(location.pathname)) {
        return;
    }
    if (window.__telaV3Iniciada) {
        return;
    }
    window.__telaV3Iniciada = true;
    window.__telaAmigavelIniciada = true;
    window.__telaV2Iniciada = true;
    window.__painelVitruIniciado = true;

    var ID = "ta2";
    var MAX_PAGINAS = 10;
    var BASE = "https://an0tti.github.io/zeev-customizacoes/";
    var CHAVE_RECENTES = "ta2-recentes";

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

    function plural(n, um, varios) {
        return n === 1 ? um : varios;
    }

    function iconeDaArea(nome) {
        var n = norm(nome);
        for (var i = 0; i < ICONES.length; i++) {
            if (n.indexOf(ICONES[i][0]) >= 0) {
                return ICONES[i];
            }
        }
        return ["", "📁", "#eceef3"];
    }

    function nomeApp(t) {
        return String(t || "").replace(/\s*-?\s*v\.?\s*\d+\s*$/i, "").trim();
    }

    function buscar(url, opcoes) {
        var cfg = { credentials: "include", headers: { accept: "application/json", "content-type": "application/json" } };
        if (opcoes) {
            cfg.method = opcoes.method;
            cfg.body = opcoes.body;
        }
        return fetch(url, cfg).then(function (r) {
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

    function limiteUteis(n) {
        var d = new Date();
        var cont = 0;
        while (cont < n) {
            d.setDate(d.getDate() + 1);
            if (d.getDay() !== 0 && d.getDay() !== 6) {
                cont++;
            }
        }
        d.setHours(23, 59, 59, 999);
        return d;
    }

    function diasAte(iso) {
        return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
    }

    function diasDesde(iso) {
        return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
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
            "body.ta2-inicio .ta2-cat{display:none!important}",
            "body.ta2-catalogo #" + ID + "-inicio{display:none!important}",
            "#crudList h2.ta2-saudacao{font-size:2rem;font-weight:800;margin-bottom:.25rem!important;text-align:left!important}",
            ".ta2-eyebrow{display:flex;align-items:center;gap:.6rem;font-size:.75rem;letter-spacing:.14em;font-weight:700;color:#5b5b70;margin-bottom:.3rem}",
            ".ta2-eyebrow::before{content:'';width:36px;height:2px;background:#fec53e}",
            ".ta2-topo{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap}",
            ".ta2-sub{color:#5b5b70;margin:0;font-size:1rem}",
            ".ta2-nova{background:#fec53e;color:#1d1934;border:0;border-radius:12px;padding:.75rem 1.2rem;font-weight:700;cursor:pointer}",
            ".ta2-nova:hover{background:#f2b520}",
            ".ta2-abas{display:flex;gap:.4rem;margin:1.1rem 0 .9rem;border-bottom:1px solid #e6e6ee}",
            ".ta2-aba{background:none;border:0;border-bottom:3px solid transparent;padding:.55rem .9rem;font-weight:600;color:#5b5b70;cursor:pointer;margin-bottom:-1px}",
            ".ta2-aba.ta2-on{color:#1d1934;border-bottom-color:#fec53e}",
            "#" + ID + "-inicio{color:#1d1934}",
            "#" + ID + "-inicio .ta2-busca{width:100%;max-width:520px;padding:.7rem 1rem;border:1px solid #e6e6ee;border-radius:12px;font-size:.95rem;background:#fff;margin-bottom:1rem}",
            "#" + ID + "-inicio .ta2-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:.75rem;margin-bottom:1rem}",
            "#" + ID + "-inicio .ta2-num{background:#fff;border:1px solid #e6e6ee;border-radius:16px;padding:.9rem 1.1rem;text-decoration:none;color:inherit;display:block}",
            "#" + ID + "-inicio a.ta2-num:hover{border-color:#fec53e;box-shadow:0 6px 18px rgba(30,30,60,.08);color:inherit}",
            "#" + ID + "-inicio .ta2-num.ta2-dest{border-color:#fec53e;box-shadow:0 0 0 1px #fec53e inset}",
            "#" + ID + "-inicio .ta2-num small{display:block;color:#5b5b70;font-size:.82rem}",
            "#" + ID + "-inicio .ta2-num b{display:block;font-size:2rem;line-height:1.15;margin:.15rem 0}",
            "#" + ID + "-inicio .ta2-num span{color:#5b5b70;font-size:.82rem}",
            "#" + ID + "-inicio .ta2-num span em{font-style:normal;color:#c0392b;font-weight:600}",
            "#" + ID + "-inicio .ta2-grade{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:.9rem}",
            "@media (max-width:1000px){#" + ID + "-inicio .ta2-grade{grid-template-columns:1fr}}",
            "#" + ID + "-inicio .ta2-box{background:#fff;border:1px solid #e6e6ee;border-radius:16px;padding:1rem 1.2rem;margin-bottom:.9rem}",
            "#" + ID + "-inicio .ta2-tit{display:flex;justify-content:space-between;align-items:center;gap:.6rem;font-size:1.05rem;font-weight:700;margin-bottom:.6rem}",
            "#" + ID + "-inicio .ta2-tit a{font-size:.85rem;font-weight:600;color:#1d1934;text-decoration:none}",
            "#" + ID + "-inicio .ta2-badge{background:#fec53e;color:#1d1934;border-radius:999px;font-size:.78rem;font-weight:700;padding:1px 9px}",
            "#" + ID + "-inicio table{width:100%;border-collapse:collapse;font-size:.88rem}",
            "#" + ID + "-inicio th{font-size:.7rem;letter-spacing:.08em;color:#5b5b70;text-align:left;padding:.4rem .5rem;border-bottom:1px solid #e6e6ee}",
            "#" + ID + "-inicio td{padding:.65rem .5rem;border-bottom:1px solid #f0f0f5;vertical-align:middle}",
            "#" + ID + "-inicio tr.ta2-lin{cursor:pointer}",
            "#" + ID + "-inicio tr.ta2-lin:hover td{background:#fafafd}",
            "#" + ID + "-inicio td small{display:block;color:#5b5b70;font-size:.76rem}",
            "#" + ID + "-inicio .ta2-barra{height:6px;background:#eceef3;border-radius:3px;overflow:hidden;margin-top:4px;min-width:90px}",
            "#" + ID + "-inicio .ta2-barra i{display:block;height:100%;background:#1d1934}",
            "#" + ID + "-inicio .ta2-barra i.ta2-ruim{background:#e0663a}",
            "#" + ID + "-inicio .ta2-st{display:inline-block;border-radius:999px;padding:2px 10px;font-size:.76rem;font-weight:600;white-space:nowrap}",
            "#" + ID + "-inicio .ta2-st-and{background:#e8e8fb;color:#3b3b9d}",
            "#" + ID + "-inicio .ta2-st-ok{background:#e1f5ea;color:#1d7a4b}",
            "#" + ID + "-inicio .ta2-st-atr{background:#fde4e4;color:#b42318}",
            "#" + ID + "-inicio .ta2-st-can{background:#eceef3;color:#55556a}",
            "#" + ID + "-inicio .ta2-pend{padding:.7rem 0;border-bottom:1px solid #f0f0f5}",
            "#" + ID + "-inicio .ta2-pend:last-child{border-bottom:0}",
            "#" + ID + "-inicio .ta2-pend b{display:block;font-size:.95rem}",
            "#" + ID + "-inicio .ta2-pend small{display:block;color:#5b5b70;font-size:.8rem;margin:.1rem 0 .5rem}",
            "#" + ID + "-inicio .ta2-pend small em{font-style:normal;color:#c0392b;font-weight:600}",
            "#" + ID + "-inicio .ta2-btn{display:block;text-align:center;background:#1d1934;color:#fff;border-radius:10px;padding:.5rem;font-weight:600;font-size:.88rem;text-decoration:none}",
            "#" + ID + "-inicio .ta2-btn:hover{background:#2e2855;color:#fff}",
            "#" + ID + "-inicio .ta2-rap{display:flex;justify-content:space-between;align-items:center;gap:.5rem;border:1px solid #e6e6ee;border-radius:12px;padding:.7rem .9rem;margin-bottom:.5rem;color:inherit;text-decoration:none;font-weight:600;font-size:.9rem}",
            "#" + ID + "-inicio .ta2-rap:hover{border-color:#fec53e;color:inherit}",
            "#" + ID + "-inicio .ta2-vazio{color:#5b5b70;font-size:.88rem;padding:.4rem 0}",
            "#" + ID + "-inicio .ta2-aviso{background:#1d1934;color:#fff;border-radius:16px;padding:1.1rem 1.3rem}",
            "#" + ID + "-inicio .ta2-aviso .ta2-rot{color:#fec53e;font-size:.72rem;font-weight:700;letter-spacing:.08em}",
            "#" + ID + "-inicio .ta2-aviso p{margin:.5rem 0;font-size:.92rem;line-height:1.5}",
            "#" + ID + "-inicio .ta2-aviso a{color:#fec53e;font-weight:600;text-decoration:none}",
            "#" + ID + "-cat{margin:1rem 0 .5rem;color:#1d1934}",
            "#" + ID + "-cat h3{font-size:1.02rem;font-weight:700;margin:1.2rem 0 .6rem}",
            "#" + ID + "-cat .ta2-atalhos{display:flex;gap:.5rem;flex-wrap:wrap}",
            "#" + ID + "-cat .ta2-atalho{display:inline-flex;align-items:center;gap:.4rem;background:#fff;border:1px solid #e6e6ee;border-radius:999px;padding:.45rem .9rem;font-size:.86rem;color:inherit;text-decoration:none;cursor:pointer}",
            "#" + ID + "-cat .ta2-atalho:hover{border-color:#fec53e;color:inherit}",
            "#" + ID + "-cat .ta2-areas{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:.6rem}",
            "#" + ID + "-cat .ta2-area{display:flex;gap:.6rem;align-items:center;background:#fff;border:2px solid transparent;box-shadow:0 0 0 1px #e6e6ee inset;border-radius:14px;padding:.6rem .7rem;text-align:left;font:inherit;color:inherit;cursor:pointer}",
            "#" + ID + "-cat .ta2-area:hover{box-shadow:0 0 0 1px #fec53e inset}",
            "#" + ID + "-cat .ta2-area.ta2-on{border-color:#fec53e;background:#fffaf0}",
            "#" + ID + "-cat .ta2-area i{font-style:normal;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;font-size:1.05rem;flex:none}",
            "#" + ID + "-cat .ta2-area span{font-size:.84rem;font-weight:600;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
            "#" + ID + "-inicio .ta2-busca{max-width:420px;padding:.5rem .85rem;font-size:.88rem;margin-bottom:.7rem}",
            "#" + ID + "-inicio .ta2-nums{grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem;margin-bottom:.7rem}",
            "@media (max-width:900px){#" + ID + "-inicio .ta2-nums{grid-template-columns:repeat(2,minmax(0,1fr))}}",
            "#" + ID + "-inicio .ta2-num{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:.7rem;align-items:center;padding:.5rem .8rem;border-radius:12px}",
            "#" + ID + "-inicio .ta2-num b{grid-row:1 / span 2;font-size:1.45rem;margin:0;min-width:2.2ch}",
            "#" + ID + "-inicio .ta2-num small{font-size:.8rem;font-weight:600;color:#1d1934}",
            "#" + ID + "-inicio .ta2-num span{font-size:.74rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            "#" + ID + "-inicio .ta2-grade{gap:.7rem}",
            "#" + ID + "-inicio .ta2-box{padding:.75rem 1rem;margin-bottom:.7rem;border-radius:14px}",
            "#" + ID + "-inicio .ta2-tit{font-size:.92rem;margin-bottom:.35rem}",
            "#" + ID + "-inicio .ta2-tit a{font-size:.8rem;display:inline-flex;align-items:center;gap:.35rem}",
            "#" + ID + "-inicio table{font-size:.82rem}",
            "#" + ID + "-inicio th{font-size:.66rem;padding:.3rem .4rem}",
            "#" + ID + "-inicio td{padding:.4rem .4rem}",
            "#" + ID + "-inicio td small{font-size:.72rem}",
            "#" + ID + "-inicio .ta2-barra{height:3px;margin-top:3px}",
            "#" + ID + "-inicio .ta2-st{font-size:.7rem;padding:1px 8px}",
            "#" + ID + "-inicio .ta2-pend{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.45rem 0;color:inherit;text-decoration:none}",
            "#" + ID + "-inicio .ta2-pend:hover b{text-decoration:underline}",
            "#" + ID + "-inicio .ta2-pend b{font-size:.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            "#" + ID + "-inicio .ta2-pend>span:first-child{min-width:0}",
            "#" + ID + "-inicio .ta2-pend small{font-size:.74rem;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            "#" + ID + "-inicio .ta2-ir{font-size:.78rem;font-weight:600;white-space:nowrap;color:#1d1934}",
            "#" + ID + "-inicio .ta2-rap{display:inline-block;margin:0 .35rem .35rem 0;padding:.35rem .75rem;border-radius:999px;font-size:.8rem;font-weight:500}",
            "#" + ID + "-inicio .ta2-aviso{padding:.8rem 1rem;border-radius:14px}",
            "#" + ID + "-inicio .ta2-aviso p{font-size:.84rem;margin:.35rem 0}",
            ".ta2-sub{font-size:.92rem}",
            "#crudList h2.ta2-saudacao{font-size:1.6rem}",
            ".ta2-nova{padding:.55rem 1rem;font-size:.9rem}",
            ".ta2-abas{margin:.7rem 0 .7rem}"
        ].join("\n");
        document.head.appendChild(s);
    }

    function limparLegado() {
        ["tela-amigavel", "tela-amigavel-css", "painel-vitru-home", "painel-vitru-home-css"].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) {
                el.remove();
            }
        });
        document.querySelectorAll(".ta-sub").forEach(function (el) {
            el.remove();
        });
    }

    function ler(chave) {
        try {
            return JSON.parse(localStorage.getItem(chave) || "[]");
        } catch (e) {
            return [];
        }
    }

    function registrarRecente(titulo, href) {
        var lista = ler(CHAVE_RECENTES).filter(function (x) { return x.href !== href; });
        lista.unshift({ t: titulo, href: href });
        try {
            localStorage.setItem(CHAVE_RECENTES, JSON.stringify(lista.slice(0, 3)));
        } catch (e) {
            console.warn("[tela-v2] não foi possível guardar os recentes", e);
        }
    }

    function trocarAba(aba) {
        document.body.classList.toggle("ta2-inicio", aba === "inicio");
        document.body.classList.toggle("ta2-catalogo", aba === "catalogo");
        document.querySelectorAll("." + "ta2-aba").forEach(function (b) {
            b.classList.toggle("ta2-on", b.dataset.aba === aba);
        });
        if (aba === "catalogo") {
            history.replaceState(null, "", "#catalogo");
        } else {
            history.replaceState(null, "", location.pathname + location.search);
        }
    }

    function clicarPill(filtro) {
        var pill = document.querySelector('.filter-pill[data-filter="' + filtro + '"]');
        if (pill) {
            pill.click();
        }
    }

    function sincronizarAreas() {
        document.querySelectorAll("#" + ID + "-cat .ta2-area").forEach(function (t) {
            var pill = document.querySelector('.filter-pill[data-filter="' + t.dataset.filtro + '"]');
            t.classList.toggle("ta2-on", !!pill && pill.getAttribute("aria-pressed") === "true");
        });
    }

    function montarAreas(container) {
        var html = '<button type="button" class="ta2-area" data-filtro="all" title="Mostrar todos os aplicativos"><i style="background:#eceef3">🗃️</i><span>Todas as categorias</span></button>';
        document.querySelectorAll(".filter-pill").forEach(function (b) {
            var f = b.dataset.filter;
            if (f === "all" || f === "favorites") {
                return;
            }
            var nome = b.textContent.trim();
            var ic = iconeDaArea(nome);
            html += '<button type="button" class="ta2-area" data-filtro="' + esc(f) + '" title="' + esc(nome) + '"><i style="background:' + ic[2] + '">' + ic[1] + "</i><span>" + esc(nome) + "</span></button>";
        });
        container.innerHTML = html;
    }

    function textoStatus(i) {
        var pend = (i.instanceTasks || []).filter(function (t) { return t.active; })[0];
        if (i.active) {
            if (pend && pend.onTime === false) {
                return ['<span class="ta2-st ta2-st-atr">Atrasada</span>', pend];
            }
            return ['<span class="ta2-st ta2-st-and">Em andamento</span>', pend];
        }
        if (/cancel/i.test(i.flowResult || "")) {
            return ['<span class="ta2-st ta2-st-can">Cancelada</span>', null];
        }
        return ['<span class="ta2-st ta2-st-ok">Concluída</span>', null];
    }

    function linhaSolicitacao(i) {
        var r = textoStatus(i);
        var pend = r[1];
        var etapa = "Finalizada";
        var raia = "";
        var barra = '<div class="ta2-barra"><i style="width:100%"></i></div>';
        if (pend) {
            var partes = String(pend.task && pend.task.name || "").split(" - ");
            etapa = partes.length > 1 ? partes.slice(1).join(" - ") : partes[0];
            raia = partes.length > 1 ? partes[0] : "";
            var ini = new Date(pend.startDateTime).getTime();
            var fim = new Date(pend.expectedEndDateTime).getTime();
            var pct = fim > ini ? Math.max(3, Math.min(100, Math.round((Date.now() - ini) / (fim - ini) * 100))) : 5;
            barra = '<div class="ta2-barra" title="Uso do prazo da etapa"><i class="' + (pct > 85 ? "ta2-ruim" : "") + '" style="width:' + pct + '%"></i></div>';
        } else if (i.active) {
            etapa = "Em andamento";
            barra = "";
        }
        var idade = diasDesde(i.startDateTime);
        var aberta = idade < 1 ? "aberta hoje" : "aberta há " + idade + " " + plural(idade, "dia", "dias");
        return '<tr class="ta2-lin" data-href="' + esc(i.reportLink) + '"><td><b>#' + esc(i.id) + "</b></td>" +
            "<td><b>" + esc(nomeApp(i.requestName)) + "</b><small>" + aberta + "</small></td>" +
            "<td>" + esc(etapa) + (raia ? "<small>" + esc(raia) + "</small>" : "") + barra + "</td>" +
            "<td>" + r[0] + "</td></tr>";
    }

    function textoPrazo(t) {
        if (!t.expirationDateTime) {
            return "sem prazo definido";
        }
        var d = diasAte(t.expirationDateTime);
        if (t.late || d < 0) {
            var atraso = Math.max(1, diasDesde(t.expirationDateTime));
            return "<em>atrasada há " + atraso + " " + plural(atraso, "dia", "dias") + "</em>";
        }
        if (d <= 0) {
            return "<em>vence hoje</em>";
        }
        if (d === 1) {
            return "vence amanhã";
        }
        return "vence em " + d + " dias";
    }

    function montarInicio(dados) {
        var tarefas = dados.tarefas;
        var minhas = dados.minhas;
        var ativas = minhas.filter(function (i) { return i.active && !i.simulation; });
        var limite30 = Date.now() - 30 * 86400000;
        var concl = minhas.filter(function (i) { return !i.active && i.endDateTime && new Date(i.endDateTime).getTime() >= limite30; }).length;
        var atrasadas = tarefas.filter(function (t) { return t.late; }).length;
        var fim = limiteUteis(3).getTime();
        var vencendo = tarefas.filter(function (t) {
            return !t.late && t.expirationDateTime && new Date(t.expirationDateTime).getTime() <= fim;
        }).length;

        var nums =
            '<a class="ta2-num" href="/report/my"><small>Em andamento</small><b>' + ativas.length + "</b><span>" + plural(ativas.length, "solicitação aberta", "solicitações abertas") + " por você</span></a>" +
            '<a class="ta2-num ta2-dest" href="/my/tasks"><small>Aguardando você</small><b>' + tarefas.length + "</b><span>" + plural(tarefas.length, "tarefa", "tarefas") + (atrasadas ? " · <em>" + atrasadas + " " + plural(atrasadas, "atrasada", "atrasadas") + "</em>" : "") + "</span></a>" +
            '<a class="ta2-num" href="/report/my"><small>Concluídas em 30 dias</small><b>' + concl + "</b><span>solicitações encerradas</span></a>" +
            '<a class="ta2-num" href="/my/tasks"><small>Com prazo vencendo</small><b>' + vencendo + "</b><span>em até 3 dias úteis</span></a>";

        var linhas = dados.recentes.map(linhaSolicitacao).join("");
        var tabela = linhas
            ? '<table><thead><tr><th>PROTOCOLO</th><th>SERVIÇO</th><th>ETAPA ATUAL</th><th>STATUS</th></tr></thead><tbody>' + linhas + "</tbody></table>"
            : '<div class="ta2-vazio">Você ainda não abriu solicitações nos últimos meses.</div>';

        var ordem = tarefas.slice().sort(function (a, b) {
            var x = a.expirationDateTime ? new Date(a.expirationDateTime).getTime() : 9e15;
            var y = b.expirationDateTime ? new Date(b.expirationDateTime).getTime() : 9e15;
            return x - y;
        }).slice(0, 3);
        var pend = ordem.map(function (t) {
            var nome = String(t.taskName || "").split(" - ").slice(-1)[0];
            return '<a class="ta2-pend" href="' + esc(t.taskLink) + '"><span><b>' + esc(nome) + "</b><small>#" + esc(t.instance && t.instance.id) + " · " + esc(nomeApp(t.requestName)) + " · " + textoPrazo(t) + '</small></span><span class="ta2-ir">Abrir →</span></a>';
        }).join("") || '<div class="ta2-vazio">Nenhuma tarefa esperando você. 🎉</div>';

        var rec = ler(CHAVE_RECENTES).map(function (x) {
            return '<a class="ta2-rap" href="' + esc(x.href) + '">' + esc(nomeApp(x.t)) + "</a>";
        }).join("") || '<div class="ta2-vazio">Os aplicativos que você abrir pelo Catálogo aparecem aqui.</div>';

        return '<input class="ta2-busca" id="' + ID + '-busca" type="search" placeholder="Buscar serviço ou protocolo (digite o número)" autocomplete="off">' +
            '<div class="ta2-nums">' + nums + "</div>" +
            '<div class="ta2-grade"><div>' +
            '<div class="ta2-box"><div class="ta2-tit"><span>Minhas solicitações recentes</span><a href="/report/my">Ver todas →</a></div>' + tabela + "</div></div><div>" +
            '<div class="ta2-box"><div class="ta2-tit"><span>Pendências para você</span>' + (tarefas.length ? '<a href="/my/tasks"><span class="ta2-badge">' + tarefas.length + "</span> Ver todas →</a>" : "") + "</div>" + pend +
            (false ? '<div class="ta2-pend"><a class="ta2-btn" href="/my/tasks" style="background:#fff;color:#1d1934;border:1px solid #1d1934">Ver todas as tarefas</a></div>' : "") + "</div>" +
            '<div class="ta2-box"><div class="ta2-tit"><span>Abrir rapidamente</span></div>' + rec + "</div>" +
            '<div id="' + ID + '-aviso"></div></div></div>';
    }

    function montarAviso(a) {
        if (!a || !a.ativo) {
            return "";
        }
        var link = a.link && a.link.url ? '<a href="' + esc(a.link.url) + '">' + esc(a.link.texto || "Saiba mais") + " →</a>" : "";
        return '<div class="ta2-aviso"><div class="ta2-rot">' + esc(a.rotulo || "AVISO") + (a.titulo ? " · " + esc(String(a.titulo).toUpperCase()) : "") + "</div><p>" + esc(a.texto) + "</p>" + link + "</div>";
    }

    function irParaProtocolo(numero) {
        buscar("/api/2/instances/report", {
            method: "POST",
            body: JSON.stringify({ instanceId: Number(numero), recordsPerPage: 1, pageNumber: 1, useCache: false })
        }).then(function (r) {
            if (Array.isArray(r) && r[0] && r[0].reportLink) {
                location.href = r[0].reportLink;
            } else {
                window.alert("Não encontrei o protocolo " + numero + ".");
            }
        }).catch(function () {
            window.alert("Não consegui consultar o protocolo agora.");
        });
    }

    function pesquisar(texto) {
        var t = String(texto || "").trim().replace(/^#/, "");
        if (!t) {
            return;
        }
        if (/^\d+$/.test(t)) {
            irParaProtocolo(t);
            return;
        }
        trocarAba("catalogo");
        var campo = document.getElementById("appSearchInput");
        if (campo) {
            campo.value = t;
            campo.dispatchEvent(new Event("input", { bubbles: true }));
            campo.focus();
        }
    }

    function resumoSubtitulo(tarefas) {
        var fim = limiteUteis(5).getTime();
        var semana = tarefas.filter(function (t) {
            return !t.late && t.expirationDateTime && new Date(t.expirationDateTime).getTime() <= fim;
        }).length;
        var atrasadas = tarefas.filter(function (t) { return t.late; }).length;
        var txt = "Você tem " + tarefas.length + " " + plural(tarefas.length, "tarefa aguardando", "tarefas aguardando") + " você";
        var extras = [];
        if (atrasadas) {
            extras.push(atrasadas + " " + plural(atrasadas, "atrasada", "atrasadas"));
        }
        if (semana) {
            extras.push(semana + " com prazo nesta semana");
        }
        if (extras.length) {
            txt += ", sendo " + extras.join(" e ");
        }
        return txt + ".";
    }

    function carregar(inicio, sub) {
        var tarefasP = buscarTudo("/api/2/assignments");
        var minhasP = buscarTudo("/api/2/instances");
        var recentesP = minhasP.then(function (minhas) {
            var usuario = minhas[0] && minhas[0].requester && minhas[0].requester.username;
            if (!usuario) {
                return [];
            }
            var ini = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 19);
            var fim = new Date().toISOString().slice(0, 19);
            return buscar("/api/2/instances/report", {
                method: "POST",
                body: JSON.stringify({
                    requesterUsername: usuario,
                    startDateIntervalBegin: ini,
                    startDateIntervalEnd: fim,
                    simulation: false,
                    showPendingInstanceTasks: true,
                    recordsPerPage: 100,
                    pageNumber: 1,
                    useCache: false
                })
            }).then(function (lista) {
                return (Array.isArray(lista) ? lista : []).sort(function (a, b) {
                    return new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime();
                }).slice(0, 4);
            }).catch(function (e) {
                console.warn("[tela-v2] solicitações recentes indisponíveis", e);
                return [];
            });
        });
        var avisoP = fetch(BASE + "avisos.json", { cache: "no-store" }).then(function (r) { return r.json(); }).catch(function () { return null; });

        Promise.all([tarefasP, minhasP, recentesP, avisoP]).then(function (r) {
            inicio.innerHTML = montarInicio({ tarefas: r[0], minhas: r[1], recentes: r[2] });
            sub.textContent = resumoSubtitulo(r[0]);
            var areaAviso = document.getElementById(ID + "-aviso");
            if (areaAviso) {
                areaAviso.innerHTML = montarAviso(r[3]);
            }
            var busca = document.getElementById(ID + "-busca");
            if (busca) {
                busca.addEventListener("keydown", function (e) {
                    if (e.key === "Enter") {
                        pesquisar(busca.value);
                    }
                });
            }
        }).catch(function (e) {
            console.warn("[tela-v2] painel indisponível", e);
            inicio.innerHTML = '<div class="ta2-vazio">Não consegui carregar seu painel agora. Use o Catálogo de serviços.</div>';
        });
    }

    function montar() {
        var container = document.querySelector("#crudList .container-xxl");
        var h2 = document.querySelector("#crudList h2");
        var busca = document.querySelector(".search-sticky-container");
        if (!container || !h2 || !busca || !document.querySelector(".filter-pill")) {
            return false;
        }
        if (document.getElementById(ID + "-inicio")) {
            return true;
        }
        injetarCss();
        limparLegado();
        var contaLimpeza = 0;
        var limpeza = setInterval(function () {
            limparLegado();
            contaLimpeza++;
            if (contaLimpeza > 20) {
                clearInterval(limpeza);
            }
        }, 500);

        var nome = (h2.textContent.match(/(?:Ol[aá]|Bom dia|Boa tarde|Boa noite),\s*(.+)$/i) || [])[1] || "";
        var hora = new Date().getHours();
        var cumprimento = hora < 12 ? "Bom dia" : (hora < 18 ? "Boa tarde" : "Boa noite");
        h2.textContent = cumprimento + (nome ? ", " + nome.trim() : "");
        h2.classList.add("ta2-saudacao");

        var primeiraLinha = h2.closest(".row") || h2.parentNode;
        var topo = document.createElement("div");
        topo.className = "ta2-topo";
        var esquerda = document.createElement("div");
        var eyebrow = document.createElement("div");
        eyebrow.className = "ta2-eyebrow";
        eyebrow.textContent = "SEU PAINEL";
        var sub = document.createElement("p");
        sub.className = "ta2-sub";
        sub.textContent = "O que você precisa resolver hoje?";
        var nova = document.createElement("button");
        nova.type = "button";
        nova.className = "ta2-nova";
        nova.textContent = "+ Nova solicitação";
        h2.parentNode.insertBefore(topo, h2);
        esquerda.appendChild(eyebrow);
        esquerda.appendChild(h2);
        esquerda.appendChild(sub);
        topo.appendChild(esquerda);
        topo.appendChild(nova);

        var abas = document.createElement("div");
        abas.className = "ta2-abas";
        abas.innerHTML = '<button type="button" class="ta2-aba" data-aba="inicio">Início</button><button type="button" class="ta2-aba" data-aba="catalogo">Catálogo de serviços</button>';
        var inicio = document.createElement("div");
        inicio.id = ID + "-inicio";
        inicio.innerHTML = '<div class="ta2-vazio">Carregando seu painel...</div>';
        primeiraLinha.parentNode.insertBefore(abas, primeiraLinha.nextSibling);
        abas.parentNode.insertBefore(inicio, abas.nextSibling);

        Array.prototype.forEach.call(container.children, function (el) {
            if (el !== primeiraLinha && el !== abas && el !== inicio) {
                el.classList.add("ta2-cat");
            }
        });

        var cat = document.createElement("div");
        cat.id = ID + "-cat";
        cat.className = "ta2-cat";
        cat.innerHTML = '<h3>Seus atalhos</h3><div class="ta2-atalhos"><a class="ta2-atalho" data-filtro="favorites">⭐ Meus favoritos</a><a class="ta2-atalho" href="/my/tasks">📋 Executar tarefas</a><a class="ta2-atalho" href="/report/my">🔍 Acompanhar solicitações</a></div><h3>Escolha por área</h3><div class="ta2-areas" id="' + ID + '-areas"></div>';
        busca.parentNode.insertBefore(cat, busca.nextSibling);
        montarAreas(document.getElementById(ID + "-areas"));
        sincronizarAreas();

        var campo = document.getElementById("appSearchInput");
        if (campo) {
            campo.placeholder = "Busque por assunto: acesso, estágio, certificado, nota fiscal...";
        }

        abas.addEventListener("click", function (e) {
            var b = e.target.closest(".ta2-aba");
            if (b) {
                trocarAba(b.dataset.aba);
            }
        });
        nova.addEventListener("click", function () {
            trocarAba("catalogo");
            if (campo) {
                campo.focus();
            }
        });
        cat.addEventListener("click", function (e) {
            var area = e.target.closest(".ta2-area");
            var atalho = e.target.closest(".ta2-atalho[data-filtro]");
            if (area) {
                var ativa = area.classList.contains("ta2-on");
                clicarPill(ativa || area.dataset.filtro === "all" ? "all" : area.dataset.filtro);
                setTimeout(sincronizarAreas, 50);
            } else if (atalho) {
                clicarPill(atalho.dataset.filtro);
                setTimeout(sincronizarAreas, 50);
            }
        });
        inicio.addEventListener("click", function (e) {
            var lin = e.target.closest("tr.ta2-lin");
            if (lin && lin.dataset.href && !e.target.closest("a")) {
                location.href = lin.dataset.href;
            }
        });
        document.addEventListener("click", function (e) {
            var b = e.target.closest && e.target.closest(".btn-open-request");
            if (b && b.dataset.href) {
                registrarRecente(b.dataset.title || "", b.dataset.href);
            }
        }, true);

        var nav = document.getElementById("teamFiltersDesktop");
        if (nav) {
            new MutationObserver(sincronizarAreas).observe(nav, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
        }

        trocarAba(location.hash === "#catalogo" ? "catalogo" : "inicio");
        carregar(inicio, sub);
        return true;
    }

    var tentativas = 0;
    var timer = setInterval(function () {
        tentativas++;
        if (montar() || tentativas > 60) {
            clearInterval(timer);
        }
    }, 250);
})();
