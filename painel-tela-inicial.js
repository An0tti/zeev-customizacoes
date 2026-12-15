// Painel pessoal na tela "Iniciar aplicativos" (v0.3 - textos revisados)
// Destino: Configurar > Personalização > Código customizado, dentro de <script>
// Roda em todas as páginas, por isso só age em /my/services
(function () {
    if (!/^\/my\/services/i.test(location.pathname)) {
        return;
    }
    if (window.__painelVitruIniciado) {
        return;
    }
    window.__painelVitruIniciado = true;

    var ID_PAINEL = "painel-vitru-home";
    var MAX_PAGINAS = 10;
    var TOP_APPS = 3;

    function buscar(url) {
        return fetch(url, { credentials: "include", headers: { accept: "application/json" } })
            .then(function (r) {
                if (!r.ok) {
                    throw new Error("HTTP " + r.status);
                }
                return r.json();
            });
    }

    // Lê todas as páginas de um endpoint /api/2 (100 por página)
    function buscarTudo(base) {
        var todos = [];
        function pagina(n) {
            var sep = base.indexOf("?") >= 0 ? "&" : "?";
            return buscar(base + sep + "pageNumber=" + n + "&recordsPerPage=100").then(function (lista) {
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

    function diasDesde(iso) {
        if (!iso) {
            return 0;
        }
        return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    }

    function esc(t) {
        return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function nomeApp(t) {
        var n = (t.flow && t.flow.name) || t.requestName || "Outros";
        return n.replace(/\s+v\.\s*\d+\s*$/i, "").trim();
    }

    function injetarCss() {
        if (document.getElementById(ID_PAINEL + "-css")) {
            return;
        }
        var s = document.createElement("style");
        s.id = ID_PAINEL + "-css";
        s.textContent = [
            "#" + ID_PAINEL + "{margin:0 0 1rem;font-size:.875rem;color:var(--bs-body-color,#1d1934)}",
            "#" + ID_PAINEL + " .pv-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.5rem;margin-bottom:.5rem}",
            "#" + ID_PAINEL + " .pv-card{display:block;background:var(--bs-body-bg,#fff);border:1px solid var(--bs-border-color,#e3e3e8);border-radius:10px;padding:.6rem .9rem;color:inherit;text-decoration:none;transition:box-shadow .15s,border-color .15s}",
            "#" + ID_PAINEL + " .pv-card:hover{box-shadow:0 2px 10px rgba(0,0,0,.08);border-color:#2a78c7}",
            "#" + ID_PAINEL + " .pv-rot{font-size:.85rem;font-weight:600}",
            "#" + ID_PAINEL + " .pv-num{font-size:1.6rem;font-weight:700;line-height:1.1;margin:.15rem 0}",
            "#" + ID_PAINEL + " .pv-sub{font-size:.8rem;color:#55556a}",
            "#" + ID_PAINEL + " .pv-sub b{color:#c0392b;font-weight:600}",
            "#" + ID_PAINEL + " .pv-graficos{display:grid;grid-template-columns:3fr 2fr;gap:.5rem}",
            "@media (max-width:900px){#" + ID_PAINEL + " .pv-graficos{grid-template-columns:1fr}}",
            "#" + ID_PAINEL + " .pv-box{background:var(--bs-body-bg,#fff);border:1px solid var(--bs-border-color,#e3e3e8);border-radius:10px;padding:.6rem .9rem}",
            "#" + ID_PAINEL + " .pv-tit{font-size:.85rem;font-weight:600;margin-bottom:.4rem;display:flex;justify-content:space-between;gap:.5rem}",
            "#" + ID_PAINEL + " .pv-tit a{font-weight:400;font-size:.8rem;color:#2a78c7;text-decoration:none;white-space:nowrap}",
            "#" + ID_PAINEL + " .pv-linha{margin:.35rem 0}",
            "#" + ID_PAINEL + " .pv-cab{display:flex;justify-content:space-between;gap:.75rem;font-size:.82rem;margin-bottom:.15rem}",
            "#" + ID_PAINEL + " .pv-nome{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            "#" + ID_PAINEL + " .pv-val{white-space:nowrap;font-variant-numeric:tabular-nums;color:#55556a}",
            "#" + ID_PAINEL + " .pv-val b{color:#1d1934}",
            "#" + ID_PAINEL + " .pv-trilha{display:flex;height:8px;border-radius:4px;overflow:hidden}",
            "#" + ID_PAINEL + " .pv-ok{background:#2a78c7}",
            "#" + ID_PAINEL + " .pv-atraso{background:#e0663a}",
            "#" + ID_PAINEL + " .pv-mais{font-size:.8rem;color:#55556a;margin-top:.3rem}",
            "#" + ID_PAINEL + " .pv-leg{display:flex;gap:1rem;font-size:.78rem;color:#55556a;margin-top:.4rem}",
            "#" + ID_PAINEL + " .pv-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}",
            "#" + ID_PAINEL + " .pv-col{display:flex;align-items:flex-end;gap:.5rem;height:92px}",
            "#" + ID_PAINEL + " .pv-col div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}",
            "#" + ID_PAINEL + " .pv-col span{font-size:.85rem;font-weight:600;margin-bottom:2px}",
            "#" + ID_PAINEL + " .pv-col em{display:block;width:70%;background:#2a78c7;border-radius:4px 4px 0 0;min-height:2px}",
            "#" + ID_PAINEL + " .pv-col em.pv-velha{background:#e0663a}",
            "#" + ID_PAINEL + " .pv-col small{font-size:.78rem;color:#55556a;margin-top:4px;white-space:nowrap}",
            "#" + ID_PAINEL + " .pv-carregando{color:#55556a;padding:.5rem 0}"
        ].join("\n");
        document.head.appendChild(s);
    }

    function card(rotulo, numero, sub, link) {
        return '<a class="pv-card" href="' + link + '"><div class="pv-rot">' + rotulo + '</div><div class="pv-num">' + numero + '</div><div class="pv-sub">' + sub + "</div></a>";
    }

    function montar(tarefas, minhas) {
        var atrasadas = tarefas.filter(function (t) { return t.late; }).length;
        var ativas = minhas.filter(function (i) { return i.active && !i.simulation; });
        var idsAtivas = {};
        ativas.forEach(function (i) { idsAtivas[i.id] = true; });

        // Solicitações que a pessoa abriu e que estão com ela agora (precisa responder)
        var comigo = tarefas.filter(function (t) {
            return t.instance && (idsAtivas[t.instance.id] || idsAtivas[t.instance.masterInstanceId]);
        });
        var idsComigo = {};
        comigo.forEach(function (t) { idsComigo[t.instance.id] = true; });
        var aguardando = ativas.filter(function (i) { return !idsComigo[i.id]; }).length;

        var limite30 = Date.now() - 30 * 86400000;
        var concluidas30 = minhas.filter(function (i) {
            return !i.active && i.endDateTime && new Date(i.endDateTime).getTime() >= limite30;
        }).length;

        // Tarefas por aplicativo (top 6), separando no prazo e em atraso
        var porApp = {};
        tarefas.forEach(function (t) {
            var n = nomeApp(t);
            porApp[n] = porApp[n] || { ok: 0, atraso: 0 };
            if (t.late) {
                porApp[n].atraso++;
            } else {
                porApp[n].ok++;
            }
        });
        var apps = Object.keys(porApp).map(function (n) {
            return { nome: n, ok: porApp[n].ok, atraso: porApp[n].atraso, total: porApp[n].ok + porApp[n].atraso };
        }).sort(function (a, b) { return b.total - a.total; });
        var maxApp = apps.length ? apps[0].total : 1;
        var linhas = apps.slice(0, TOP_APPS).map(function (a) {
            var detalhe = a.atraso ? " (" + a.atraso + " atrasada" + (a.atraso > 1 ? "s" : "") + ")" : "";
            return '<div class="pv-linha"><div class="pv-cab"><span class="pv-nome" title="' + esc(a.nome) + '">' + esc(a.nome) + '</span><span class="pv-val"><b>' + a.total + "</b>" + detalhe + '</span></div><div class="pv-trilha" style="width:' + Math.max(4, a.total / maxApp * 100) + '%"><div class="pv-ok" style="flex:' + a.ok + '"></div><div class="pv-atraso" style="flex:' + a.atraso + '"></div></div></div>';
        }).join("");
        if (apps.length > TOP_APPS) {
            var resto = apps.slice(TOP_APPS).reduce(function (s, a) { return s + a.total; }, 0);
            linhas += '<div class="pv-mais">Outros ' + (apps.length - TOP_APPS) + " aplicativos: " + resto + " tarefa" + (resto > 1 ? "s" : "") + "</div>";
        }

        // Idade das tarefas pendentes
        var faixas = [
            { rot: "até 2 dias", min: 0, max: 2, n: 0 },
            { rot: "3 a 7", min: 3, max: 7, n: 0 },
            { rot: "8 a 15", min: 8, max: 15, n: 0 },
            { rot: "16 a 30", min: 16, max: 30, n: 0 },
            { rot: "mais de 30", min: 31, max: 99999, n: 0 }
        ];
        tarefas.forEach(function (t) {
            var d = diasDesde(t.startDateTime);
            faixas.forEach(function (f) {
                if (d >= f.min && d <= f.max) {
                    f.n++;
                }
            });
        });
        var maxF = Math.max.apply(null, faixas.map(function (f) { return f.n; }).concat([1]));
        var colunas = faixas.map(function (f) {
            return "<div><span>" + f.n + '</span><em class="' + (f.min > 15 ? "pv-velha" : "") + '" style="height:' + (f.n / maxF * 75) + '%"></em><small>' + f.rot + "</small></div>";
        }).join("");

        return '<div class="pv-cards">' +
            card("Para eu atender", tarefas.length, atrasadas ? "<b>" + atrasadas + " atrasada" + (atrasadas > 1 ? "s" : "") + "</b>" : "nenhuma atrasada", "/my/tasks") +
            card("Aguardam minha resposta", comigo.length, "solicitações que abri", "/my/tasks") +
            card("Aguardam outras pessoas", aguardando, "solicitações que abri", "/report/my") +
            card("Concluídas em 30 dias", concluidas30, "solicitações que abri", "/report/my") +
            '</div><div class="pv-graficos">' +
            '<div class="pv-box"><div class="pv-tit"><span>Onde estão minhas tarefas</span><a href="/my/tasks">Ver todas</a></div>' + (linhas || '<div class="pv-mais">Nenhuma tarefa pendente.</div>') +
            '<div class="pv-leg"><span><i class="pv-ok"></i>No prazo</span><span><i class="pv-atraso"></i>Atrasadas</span></div></div>' +
            '<div class="pv-box"><div class="pv-tit"><span>Há quantos dias estão comigo</span></div><div class="pv-col">' + colunas + "</div></div>" +
            "</div>";
    }

    function iniciar() {
        var titulo = document.querySelector("#crudList h2");
        if (!titulo) {
            return false;
        }
        if (document.getElementById(ID_PAINEL)) {
            return true;
        }
        injetarCss();
        var painel = document.createElement("div");
        painel.id = ID_PAINEL;
        painel.innerHTML = '<div class="pv-carregando">Carregando seus indicadores...</div>';
        titulo.parentNode.insertBefore(painel, titulo.nextSibling);

        Promise.all([buscarTudo("/api/2/assignments"), buscarTudo("/api/2/instances")])
            .then(function (r) {
                painel.innerHTML = montar(r[0], r[1]);
            })
            .catch(function (e) {
                console.warn("[painel-vitru] falha ao carregar indicadores", e);
                painel.remove();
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
