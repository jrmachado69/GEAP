// ============================================================================
// GEAP - MÓDULO 2: DASHBOARD OPERACIONAL, MONTAGEM DE HORÁRIO, BUSCA E VISÕES
// ============================================================================
let diaHorarioSelecionado = 'SEGUNDA';
let prontuarioFiltroTexto = '';
let prontuarioFiltroCurso = 'TODOS';
let prontuarioTurmaSelecionada = '';
let prontuarioModoLista = true;

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const colors = {
    success: 'bg-emerald-900 text-emerald-50 border-emerald-700',
    error: 'bg-rose-900 text-rose-50 border-rose-700',
    info: 'bg-slate-900 text-slate-50 border-slate-700'
  };
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-xs font-medium ${colors[type] || colors.info}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function openModal(title, bodyHtml) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  const backdrop = document.getElementById('modal-backdrop');
  backdrop.classList.remove('hidden');
  backdrop.classList.add('flex');
}

function closeModal() {
  const backdrop = document.getElementById('modal-backdrop');
  backdrop.classList.add('hidden');
  backdrop.classList.remove('flex');
}

function marcarEditandoPendente() {
  if (isEditing) {
    updateSaveIndicator('Editando (não salvo)');
  }
}

function openPhotoZoom(stuId) {
  let stu = (appState.students || []).find(s => s.id === stuId);
  if (!stu && consolidadoAnualCache?.estudantes) {
    stu = consolidadoAnualCache.estudantes.find(s => s.id === stuId);
  }
  if (!stu) return;

  const largeUrl = resolvePhotoUrl(stu, 'w800');
  if (!largeUrl) {
    showToast('Este estudante ainda não possui foto cadastrada.', 'info');
    return;
  }

  const anoExibido = appState?.config?.anoLetivo || getSelectedAno();
  const turmaExibida = appState?.config?.turma || '';
  const periodoExibido = appState?.config?.periodo || '';
  const nomeMae = stu.basicos?.nomeMae || stu.responsavel || '';
  const contato1 = stu.basicos?.contato1 || stu.contato || '';

  openModal('Identificação do Estudante — Plantão Pedagógico', `
    <div class="flex flex-col items-center text-center space-y-4">
      <div class="w-64 h-72 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-lg bg-slate-100">
        <img src="${largeUrl}" alt="${stu.nome}" class="w-full h-full object-cover" />
      </div>
      <div class="space-y-1">
        <div class="text-base font-extrabold text-slate-900">${stu.nome}</div>
        <div class="text-xs text-slate-500">
          Ano <strong>${anoExibido}</strong> • Turma <strong>${turmaExibida}</strong>${periodoExibido ? ` • ${periodoExibido}` : ''}
        </div>
        ${nomeMae ? `<div class="text-xs text-slate-600">Mãe/Resp.: <strong>${nomeMae}</strong></div>` : ''}
        ${contato1 ? `<div class="text-xs text-blue-700 font-bold">Contato: ${contato1}</div>` : ''}
      </div>
      <button onclick="closeModal()" class="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
        Fechar
      </button>
    </div>
  `);
}

function sugerirProximaTurma(turmaAtual) {
  const t = String(turmaAtual || '').toUpperCase().trim();
  if (t.startsWith('10')) return '200 - INT';
  if (t === '200 - INT') return '300 - INT';
  if (t === '200 - LOG') return '300 - LOG';
  if (t === '200 - MSI') return '300 - MSI';
  return t;
}

function openPromoverAlunosModalEncoded(encodedList) {
  let nomesLista = [];
  try {
    nomesLista = JSON.parse(decodeURIComponent(encodedList));
  } catch (e) {
    nomesLista = [];
  }
  openPromoverAlunosModal(nomesLista);
}

function openPromoverAlunosModal(nomesLista) {
  if (!nomesLista || !nomesLista.length) {
    showToast('Nenhum estudante aprovado disponível para matrícula no próximo ano.', 'info');
    return;
  }
  const anoAtual = parseInt(getSelectedAno(), 10) || 2026;
  const proximoAno = String(anoAtual + 1);
  const turmaSugerida = sugerirProximaTurma(appState.config.turma);
  const opcoesTurmas = [
    '100', '101', '102', '103',
    '200 - INT', '200 - LOG', '200 - MSI',
    '300 - MSI', '300 - LOG', '300 - INT'
  ];

  window._nomesParaPromover = nomesLista;

  openModal('Matricular Estudante(s) no Ano Subsequente', `
    <form onsubmit="executarPromocaoAlunos(event)" class="space-y-4 text-xs">
      <div class="bg-blue-50 border border-blue-200 rounded-xl p-3 text-blue-900">
        <strong>${nomesLista.length} estudante(s)</strong> selecionado(s) da Turma <strong>${appState.config.turma} (${anoAtual})</strong>.<br/>
        Serão matriculados no <strong>1º Período</strong> do ano subsequente mantendo foto, prontuário completo e histórico escolar.
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-bold text-slate-700 mb-1">Ano Letivo Subsequente *</label>
          <input type="number" id="promo-ano-dest" value="${proximoAno}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold" />
        </div>
        <div>
          <label class="block font-bold text-slate-700 mb-1">Turma de Destino *</label>
          <select id="promo-turma-dest" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
            ${opcoesTurmas.map(t => `<option value="${t}" ${t === turmaSugerida ? 'selected' : ''}>Turma ${t}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-2.5 bg-slate-50 space-y-1">
        ${nomesLista.map(n => `<div class="font-semibold text-slate-700">• ${n}</div>`).join('')}
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100">Cancelar</button>
        <button type="submit" class="px-5 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer">Confirmar Matrícula</button>
      </div>
    </form>
  `);
}

async function executarPromocaoAlunos(e) {
  e.preventDefault();
  const anoDestino = document.getElementById('promo-ano-dest').value.trim();
  const turmaDestino = document.getElementById('promo-turma-dest').value.trim();

  try {
    const res = await fetch('/api/promover-alunos/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrfToken() },
      body: JSON.stringify({
        ano_origem: getSelectedAno(),
        turma_origem: appState.config.turma,
        ano_destino: anoDestino,
        turma_destino: turmaDestino,
        nomes: window._nomesParaPromover || []
      })
    });
    const json = await res.json();
    if (res.ok && json.status === 'ok') {
      closeModal();
      showToast(`${json.matriculados} estudante(s) matriculado(s) na Turma ${json.turma_destino} (${json.ano_destino})!`);

      const selAno = document.getElementById('select-ano');
      if (selAno) {
        const anosSet = new Set(Array.from(selAno.options).map(o => o.value));
        anosSet.add(anoDestino);
        const ordenados = Array.from(anosSet).sort((a, b) => String(b).localeCompare(String(a)));
        selAno.innerHTML = ordenados.map(a => `<option value="${a}">Ano ${a}</option>`).join('');
        selAno.value = anoDestino;
      }

      const selTurma = document.getElementById('select-turma');
      if (selTurma) selTurma.value = turmaDestino;

      const selPer = document.getElementById('select-periodo');
      if (selPer) selPer.value = '1º PERÍODO';

      consolidadoAnualCache = null;
      dashboardOperacionalCache = null;
      appState.ui.activeTab = 'dashboard';
      await loadStateFromServer(turmaDestino, '1º PERÍODO', anoDestino);
    } else {
      showToast(json.mensagem || 'Erro ao matricular estudantes.', 'error');
    }
  } catch (err) {
    showToast('Falha de comunicação ao matricular estudantes.', 'error');
  }
}

function openNewStudentModal() {
  openModal('Matricular Novo Estudante — Turma ' + appState.config.turma, `
    <form onsubmit="handleCreateStudent(event)" class="space-y-4">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Nome Completo *</label>
        <input type="text" id="new-stu-name" required class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Matrícula SIAEP</label>
          <input type="text" id="new-stu-siaep" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">CPF</label>
          <input type="text" id="new-stu-cpf" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Data Nascimento</label>
          <input type="date" id="new-stu-nasc" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Sexo</label>
          <select id="new-stu-sexo" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
            <option value="---">---</option>
            <option value="FEMININO">FEMININO</option>
            <option value="MASCULINO">MASCULINO</option>
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Nome da Mãe</label>
        <input type="text" id="new-stu-mae" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Telefone</label>
        <input type="text" id="new-stu-contato" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancelar</button>
        <button type="submit" class="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white">Matricular</button>
      </div>
    </form>
  `);
}

function handleCreateStudent(e) {
  e.preventDefault();
  const name = document.getElementById('new-stu-name').value.trim().toUpperCase();
  if (!name) return;
  const stu = createEmptyStudent(name);
  const siaep = document.getElementById('new-stu-siaep').value.trim();
  stu.basicos.matriculaSiaep = siaep;
  stu.matriculas.matriculaSiaep = siaep;
  stu.basicos.cpf = document.getElementById('new-stu-cpf').value.trim();
  stu.basicos.dataNascimento = document.getElementById('new-stu-nasc').value;
  stu.basicos.sexo = document.getElementById('new-stu-sexo').value;
  stu.basicos.nomeMae = document.getElementById('new-stu-mae').value.trim().toUpperCase();
  stu.basicos.contato1 = document.getElementById('new-stu-contato').value.trim();
  appState.students.push(stu);
  appState.students.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  appState.ui.selectedStudentId = stu.id;
  saveState(true);
  closeModal();
  renderCurrentTab();
  showToast(`Estudante ${name} matriculado(a)!`);
}

function confirmDeleteStudent(id) {
  const stu = appState.students.find(s => s.id === id);
  if (!stu) return;
  openModal('Remover Estudante', `
    <p class="text-sm text-slate-600 mb-5">Deseja remover <strong>${stu.nome}</strong>?</p>
    <div class="flex justify-end gap-2">
      <button onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600">Cancelar</button>
      <button onclick="deleteStudent('${id}')" class="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white">Remover</button>
    </div>
  `);
}

function deleteStudent(id) {
  appState.students = appState.students.filter(s => s.id !== id);
  if (appState.ui.selectedStudentId === id) appState.ui.selectedStudentId = appState.students[0]?.id || null;
  saveState(true);
  closeModal();
  renderCurrentTab();
}

function syncContextSelectors() {
  const selA = document.getElementById('select-ano');
  const selP = document.getElementById('select-periodo');
  const selT = document.getElementById('select-turma');
  if (selA && appState.config?.anoLetivo) selA.value = appState.config.anoLetivo;
  if (selP && appState.config?.periodo) selP.value = appState.config.periodo;
  if (selT && appState.config?.turma) selT.value = appState.config.turma;
}

async function updateContextConfig() {
  const ano = getSelectedAno();
  const periodo = document.getElementById('select-periodo')?.value || '1º PERÍODO';
  const turma = document.getElementById('select-turma')?.value || '100';
  consolidadoAnualCache = null;
  dashboardOperacionalCache = null;
  await loadStateFromServer(turma, periodo, ano);
  showToast(`Carregado: Ano ${ano} • ${periodo} — Turma ${turma}`, 'info');
}

function switchTab(tabId) {
  appState.ui.activeTab = tabId;
  renderCurrentTab();
}

function selectStudentAndOpen(studentId, targetTab) {
  appState.ui.selectedStudentId = studentId;
  appState.ui.activeTab = targetTab;
  if (targetTab === 'cadastro') {
    prontuarioTurmaSelecionada = appState.config?.turma || '100';
    prontuarioModoLista = false;
  }
  renderCurrentTab();
}

function getSelectedStudent() {
  if (!appState.students || !appState.students.length) return null;
  let stu = appState.students.find(s => s.id === appState.ui.selectedStudentId);
  if (!stu) {
    stu = appState.students[0];
    appState.ui.selectedStudentId = stu.id;
  }
  return stu;
}

function isStudentTutorando(stu) {
  const perms = getPerms();
  if (!stu || !perms.eh_tutor) return false;
  if (perms.acesso_total) return true;
  return (perms.tutorandos_norm || []).includes(normStr(stu.nome));
}

function renderStudentSelectorBar(extraRightHtml = '') {
  const current = getSelectedStudent();
  const perms = getPerms();
  const anoAtual = appState.config?.anoLetivo || getSelectedAno();
  if (!current) {
    return `<div class="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-800 mb-4">Nenhum dado disponível para <strong>Ano ${anoAtual} • ${appState.config.periodo} — Turma ${appState.config.turma}</strong>.</div>`;
  }
  if (perms.eh_aluno) {
    return `
      <div class="bg-white border border-slate-200 rounded-2xl p-3.5 mb-5 shadow-xs flex items-center justify-between gap-3 no-print">
        <div class="flex items-center gap-3">
          ${renderStudentAvatar(current, 'w-11 h-11 text-sm')}
          <div>
            <div class="text-[10px] font-bold uppercase text-blue-600">Portal Individual do Estudante</div>
            <div class="font-extrabold text-sm text-slate-900">${current.nome}</div>
          </div>
        </div>
        <div>${extraRightHtml}</div>
      </div>
    `;
  }

  const idx = appState.students.findIndex(s => s.id === current.id);
  const prevId = idx > 0 ? appState.students[idx - 1].id : appState.students[appState.students.length - 1].id;
  const nextId = idx < appState.students.length - 1 ? appState.students[idx + 1].id : appState.students[0].id;

  return `
    <div class="bg-white border border-slate-200 rounded-2xl p-3.5 mb-5 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
      <div class="flex items-center gap-3 flex-1 min-w-[280px]">
        <button onclick="selectStudentAndOpen('${prevId}', '${appState.ui.activeTab}')" class="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer">
          <i data-lucide="chevron-left" class="w-4 h-4"></i>
        </button>
        ${renderStudentAvatar(current, 'w-10 h-10 text-xs')}
        <div class="flex-1">
          <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Estudante (${idx + 1} de ${appState.students.length})</label>
          <select onchange="selectStudentAndOpen(this.value, '${appState.ui.activeTab}')" class="w-full font-bold text-sm text-slate-900 bg-transparent outline-none cursor-pointer">
            ${appState.students.map((s, i) => `<option value="${s.id}" ${s.id === current.id ? 'selected' : ''}>${String(i + 1).padStart(2, '0')} - ${s.nome}</option>`).join('')}
          </select>
        </div>
        <button onclick="selectStudentAndOpen('${nextId}', '${appState.ui.activeTab}')" class="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer">
          <i data-lucide="chevron-right" class="w-4 h-4"></i>
        </button>
      </div>
      <div class="flex items-center gap-2">${extraRightHtml}</div>
    </div>
  `;
}

function renderCurrentTab() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isActive = btn.dataset.tab === appState.ui.activeTab;
    btn.className = btn.dataset.tab === 'relatorio'
      ? (isActive ? 'nav-btn flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-emerald-600 text-white' : 'nav-btn flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap bg-emerald-950/50 text-emerald-300 border border-emerald-700/40')
      : (isActive ? 'nav-btn flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-blue-600 text-white' : 'nav-btn flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap text-slate-300 hover:text-white hover:bg-slate-800');
  });

  const container = document.getElementById('view-container');
  if (!container) return;

  if (appState.ui.activeTab === 'dashboard' && !dashboardOperacionalCache) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-8 border text-center text-sm text-slate-500">Carregando painel operacional da escola...</div>`;
    fetchDashboardOperacional(getSelectedAno(), appState.config.periodo, gradeHorarioState.semana).then(() => renderCurrentTab());
    return;
  }

  if (appState.ui.activeTab === 'horario' && !gradeHorarioState.grade?.celulas) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-8 border text-center text-sm text-slate-500">Carregando grade horária semanal...</div>`;
    fetchGradeHorario(getSelectedAno(), gradeHorarioState.semana).then(() => renderCurrentTab());
    return;
  }

  if (appState.ui.activeTab === 'consolidado_anual' && !consolidadoAnualCache) {
    const anoAtual = getSelectedAno();
    container.innerHTML = `<div class="bg-white rounded-2xl p-8 border text-center text-sm text-slate-500">Consolidando médias do ano ${anoAtual} — Turma ${appState.config.turma}...</div>`;
    fetchConsolidadoAnual(appState.config.turma, anoAtual).then(() => renderCurrentTab());
    return;
  }

  const views = {
    dashboard: renderDashboardOperacionalView,
    notas: renderNotasView,
    faltas: renderFaltasView,
    conselho: renderConselhoView,
    protagonismo: renderProtagonismoView,
    tutorandos: renderTutorandosView,
    horario: renderMontagemHorarioView,
    consolidado_anual: renderConsolidadoAnualView,
    diagnostica: renderDiagnosticaView,
    saidas_visitas: renderSaidasVisitasView,
    cadastro: renderCadastroView,
    relatorio: renderRelatorioView,
  };
  container.innerHTML = (views[appState.ui.activeTab] || renderDashboardOperacionalView)();
  applyEditLock();
  if (window.lucide) lucide.createIcons();
}

function renderDashboardOperacionalView() {
  const op = dashboardOperacionalCache || {
    horaAtual: '--:--',
    dataHoje: '--/--/----',
    diaSemana: 'Dia Letivo',
    statusMomento: 'Carregando...',
    tipoMomento: 'AULA',
    totalMatriculados: 0,
    totalFaltasPeriodo: 0,
    saidasCount: 0,
    visitasCount: 0,
    salasAgora: [],
    saidasRecentes: [],
    visitasRecentes: [],
  };

  const badgeMomento =
    op.tipoMomento === 'INTERVALO' ? 'bg-amber-100 text-amber-900 border-amber-300'
    : op.tipoMomento === 'ALMOCO' ? 'bg-orange-100 text-orange-900 border-orange-300'
    : op.tipoMomento === 'AULA' ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
    : 'bg-slate-200 text-slate-800 border-slate-300';

  const presentesEstimados = Math.max(0, (op.totalMatriculados || 0) - (op.totalFaltasPeriodo || 0));

  return `
    <div class="space-y-6">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            ${op.diaSemana} • ${op.dataHoje} • Hora: <strong class="text-slate-800">${op.horaAtual}</strong>
          </div>
          <h2 class="text-lg font-extrabold text-slate-900">Agora na Escola — Centro Educa Mais</h2>
          <p class="text-xs text-slate-500">Turno Integral (07:30 às 17:00) • Notas e médias ficam na aba <strong>Notas (19 Disc.)</strong>.</p>
        </div>
        <div class="flex items-center gap-3">
          <span class="px-4 py-2 rounded-xl border text-xs font-extrabold ${badgeMomento}">
            ${op.statusMomento}
          </span>
          <button onclick="dashboardOperacionalCache = null; renderCurrentTab();" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
            Atualizar Agora
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div class="text-slate-500 text-xs font-semibold mb-1">MATRICULADOS (ANO ${getSelectedAno()})</div>
          <div class="text-2xl font-extrabold text-slate-900">${op.totalMatriculados}</div>
          <div class="text-xs text-slate-500 mt-1">Somatório nas turmas cadastradas</div>
        </div>
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div class="text-slate-500 text-xs font-semibold mb-1">ESTIMATIVA DE PRESENTES</div>
          <div class="text-2xl font-extrabold text-emerald-600">${presentesEstimados}</div>
          <div class="text-xs text-slate-500 mt-1">${op.totalFaltasPeriodo} falta(s) lançada(s) no período</div>
        </div>
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div class="text-slate-500 text-xs font-semibold mb-1">SAÍDAS ANTECIPADAS</div>
          <div class="text-2xl font-extrabold text-amber-600">${op.saidasCount}</div>
          <div class="text-xs text-slate-500 mt-1">Registros lançados na secretaria</div>
        </div>
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div class="text-slate-500 text-xs font-semibold mb-1">VISITAS DE FAMÍLIA</div>
          <div class="text-2xl font-extrabold text-indigo-600">${op.visitasCount}</div>
          <div class="text-xs text-slate-500 mt-1">Atendimentos a responsáveis</div>
        </div>
      </div>

      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-base font-bold text-slate-900">Situação por Turma no Momento</h3>
            <p class="text-xs text-slate-500">
              ${op.tipoMomento === 'INTERVALO'
                ? 'Estudantes em Intervalo / Lanche (09:10–09:30 ou 15:00–15:20).'
                : op.tipoMomento === 'ALMOCO'
                ? 'Estudantes em Horário de Almoço (12:00–13:20).'
                : 'Professor e componente previstos para o horário atual.'}
            </p>
          </div>
          <button onclick="switchTab('horario')" class="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold cursor-pointer">
            Editar Grade de Horários
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          ${(op.salasAgora || []).map(sala => {
            const ocupada = Boolean(sala.professor || sala.disciplina);
            return `
              <div class="p-3.5 rounded-xl border ${ocupada ? 'border-slate-200 bg-slate-50/60' : 'border-dashed border-slate-300 bg-white'} space-y-1.5 text-xs">
                <div class="flex items-center justify-between">
                  <span class="font-extrabold text-slate-900">Turma ${sala.turma}</span>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">${sala.qtdAlunos} alunos</span>
                </div>
                ${op.tipoMomento === 'INTERVALO' ? `
                  <div class="text-amber-800 font-bold">Em Intervalo / Lanche</div>
                ` : op.tipoMomento === 'ALMOCO' ? `
                  <div class="text-orange-800 font-bold">Em Horário de Almoço</div>
                ` : ocupada ? `
                  <div class="font-bold text-blue-800 truncate">${sala.professor || 'Professor não informado'}</div>
                  <div class="text-[11px] text-slate-600 truncate">${sala.disciplina || 'Aula / Atividade'}</div>
                  ${sala.conjunta ? '<span class="inline-block text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">Aula Conjunta</span>' : ''}
                ` : `
                  <div class="text-slate-400 italic">Sem aula lançada neste horário</div>
                `}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
          <h3 class="text-sm font-bold text-slate-900 border-b pb-2">Saídas Antecipadas Registradas</h3>
          ${(op.saidasRecentes || []).length === 0
            ? '<div class="text-slate-400 italic">Nenhuma saída antecipada registrada.</div>'
            : op.saidasRecentes.map(s => `
              <div class="flex items-center justify-between py-1.5 border-b border-slate-100">
                <div><strong>${s.aluno}</strong> <span class="text-slate-500">(Turma ${s.turma})</span><div class="text-[11px] text-slate-500">${s.motivo || 'Sem motivo informado'}</div></div>
                <div class="text-right text-[11px] text-slate-600">${s.data} ${s.horario}</div>
              </div>
            `).join('')}
        </div>

        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
          <h3 class="text-sm font-bold text-slate-900 border-b pb-2">Visitas de Família</h3>
          ${(op.visitasRecentes || []).length === 0
            ? '<div class="text-slate-400 italic">Nenhuma visita de responsável registrada.</div>'
            : op.visitasRecentes.map(v => `
              <div class="flex items-center justify-between py-1.5 border-b border-slate-100">
                <div><strong>${v.aluno}</strong> <span class="text-slate-500">(Turma ${v.turma})</span><div class="text-[11px] text-slate-500">Resp.: ${v.responsavel} — ${v.motivo || ''}</div></div>
                <div class="text-right text-[11px] text-slate-600">${v.data}</div>
              </div>
            `).join('')}
        </div>
      </div>
    </div>
  `;
}

function recomputarChoquesLocal() {
  const celulas = gradeHorarioState.grade?.celulas || {};
  const choques = [];
  const aulasCodes = FAIXAS_GRADE.filter(f => f.tipo === 'AULA').map(f => f.code);

  for (const diaObj of DIAS_HORARIO) {
    for (const aulaCode of aulasCodes) {
      const porProf = {};
      for (const turma of TURMAS_HORARIO) {
        const chave = `${diaObj.code}__${aulaCode}__${turma}`;
        const cel = celulas[chave] || {};
        const profNorm = normStr(cel.professor || '');
        if (!profNorm) continue;
        if (!porProf[profNorm]) porProf[profNorm] = [];
        porProf[profNorm].push({
          turma,
          professor: (cel.professor || '').trim(),
          disciplina: (cel.disciplina || '').trim(),
          conjunta: Boolean(cel.conjunta)
        });
      }

      for (const profNorm of Object.keys(porProf)) {
        const alocacoes = porProf[profNorm];
        if (alocacoes.length > 1 && !alocacoes.every(a => a.conjunta)) {
          const faixa = FAIXAS_GRADE.find(f => f.code === aulaCode) || {};
          choques.push({
            dia: diaObj.code,
            diaLabel: diaObj.label,
            aulaCode,
            aulaLabel: faixa.label || aulaCode,
            horario: faixa.horario || '',
            professor: alocacoes[0].professor,
            turmas: alocacoes.map(a => a.turma)
          });
        }
      }
    }
  }
  gradeHorarioState.choques = choques;
}

function atualizarCelulaHorario(diaCode, aulaCode, turma, campo, valor) {
  if (!gradeHorarioState.grade) gradeHorarioState.grade = { celulas: {} };
  if (!gradeHorarioState.grade.celulas) gradeHorarioState.grade.celulas = {};
  const chave = `${diaCode}__${aulaCode}__${turma}`;
  if (!gradeHorarioState.grade.celulas[chave]) {
    gradeHorarioState.grade.celulas[chave] = { professor: '', disciplina: '', conjunta: false };
  }
  if (campo === 'conjunta') {
    gradeHorarioState.grade.celulas[chave].conjunta = Boolean(valor);
  } else {
    gradeHorarioState.grade.celulas[chave][campo] = valor;
  }
  recomputarChoquesLocal();
  renderCurrentTab();
  marcarEditandoPendente();
}

function renderMontagemHorarioView() {
  const perms = getPerms();
  const podeEditarGrade = isEditing && (perms.acesso_total || perms.pode_editar_horario);
  const celulas = gradeHorarioState.grade?.celulas || {};
  const choques = gradeHorarioState.choques || [];

  const celulasEmChoque = new Set();
  choques.forEach(ch => {
    (ch.turmas || []).forEach(t => {
      celulasEmChoque.add(`${ch.dia}__${ch.aulaCode}__${t}`);
    });
  });

  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-bold text-slate-900">Montagem de Horário Semanal — Ano ${getSelectedAno()}</h2>
          <p class="text-xs text-slate-500">
            Configure aulas de Segunda a Sexta (07:30 às 17:00). O sistema destaca automaticamente qualquer <strong>choque de professor</strong> no mesmo horário.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <select onchange="gradeHorarioState.semana = this.value; gradeHorarioState.grade = null; renderCurrentTab();"
            class="px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white">
            <option value="GRADE PADRÃO" ${gradeHorarioState.semana === 'GRADE PADRÃO' ? 'selected' : ''}>Grade Padrão</option>
            <option value="AVALIAÇÃO DIAGNÓSTICA / SEAMA" ${gradeHorarioState.semana === 'AVALIAÇÃO DIAGNÓSTICA / SEAMA' ? 'selected' : ''}>Semana de Avaliação / SEAMA</option>
          </select>
          <span class="px-3 py-2 rounded-xl font-extrabold ${choques.length > 0 ? 'bg-rose-100 text-rose-800 border border-rose-300' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'}">
            ${choques.length > 0 ? `${choques.length} Choque(s) Detectado(s)` : 'Sem Choques de Horário'}
          </span>
        </div>
      </div>

      ${choques.length > 0 ? `
        <div class="bg-rose-50 border-2 border-rose-300 rounded-2xl p-4 space-y-2 text-xs">
          <div class="font-extrabold text-rose-900 flex items-center gap-1.5">
            <i data-lucide="alert-triangle" class="w-4 h-4 text-rose-600"></i>
            Conflitos de Horário Identificados (mesmo professor em turmas diferentes no mesmo horário):
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
            ${choques.map(ch => `
              <div class="bg-white border border-rose-200 rounded-xl p-2.5 text-rose-900">
                <strong>${ch.professor}</strong> — ${ch.diaLabel} • ${ch.aulaLabel} (${ch.horario})<br/>
                Turmas em conflito: <strong>${(ch.turmas || []).join(' e ')}</strong>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="flex flex-wrap items-center gap-2 no-print">
        ${DIAS_HORARIO.map(d => {
          const ativo = diaHorarioSelecionado === d.code;
          const choquesDia = choques.filter(c => c.dia === d.code).length;
          return `
            <button onclick="diaHorarioSelecionado='${d.code}'; renderCurrentTab();"
              class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer border ${ativo ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
              ${d.label}
              ${choquesDia > 0 ? `<span class="ml-1.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">${choquesDia}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="overflow-x-auto max-h-[70vh]">
          <table class="border-collapse text-[11px] w-max">
            <thead>
              <tr class="bg-slate-900 text-white">
                <th class="sticky-corner bg-slate-900 px-3 py-2.5 text-left min-w-[150px] border-r border-slate-700">Horário / Aula</th>
                ${TURMAS_HORARIO.map(t => `<th class="px-2 py-2.5 text-center min-w-[165px] border-r border-slate-700 font-bold">Turma ${t}</th>`).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${FAIXAS_GRADE.map(faixa => {
                if (faixa.tipo !== 'AULA') {
                  const bgFaixa = faixa.tipo === 'ALMOCO' ? 'bg-orange-50 text-orange-900' : 'bg-amber-50 text-amber-900';
                  return `
                    <tr class="${bgFaixa} font-bold">
                      <td class="sticky-col ${bgFaixa} px-3 py-2 border-r border-slate-200">${faixa.horario}</td>
                      <td colspan="${TURMAS_HORARIO.length}" class="px-4 py-2 text-center uppercase tracking-wider">${faixa.label} (${faixa.horario})</td>
                    </tr>
                  `;
                }

                return `
                  <tr>
                    <td class="sticky-col bg-slate-50 px-3 py-2 border-r border-slate-200 font-bold text-slate-800">
                      <div>${faixa.label}</div>
                      <div class="text-[10px] text-slate-500">${faixa.horario}</div>
                    </td>
                    ${TURMAS_HORARIO.map(turma => {
                      const chave = `${diaHorarioSelecionado}__${faixa.code}__${turma}`;
                      const cel = celulas[chave] || { professor: '', disciplina: '', conjunta: false };
                      const emChoque = celulasEmChoque.has(chave);
                      return `
                        <td class="p-1.5 border-r border-slate-200 align-top ${emChoque ? 'bg-rose-100 ring-2 ring-inset ring-rose-500' : ''}">
                          <div class="space-y-1">
                            <input type="text" placeholder="Professor(a)" value="${cel.professor || ''}"
                              ${podeEditarGrade ? '' : 'disabled'}
                              onchange="atualizarCelulaHorario('${diaHorarioSelecionado}', '${faixa.code}', '${turma}', 'professor', this.value)"
                              class="w-full px-2 py-1 rounded border text-[11px] font-bold ${emChoque ? 'border-rose-500 bg-white text-rose-900' : 'border-slate-200 bg-white'}" />
                            <input type="text" placeholder="Disciplina / Ativ." value="${cel.disciplina || ''}"
                              ${podeEditarGrade ? '' : 'disabled'}
                              onchange="atualizarCelulaHorario('${diaHorarioSelecionado}', '${faixa.code}', '${turma}', 'disciplina', this.value)"
                              class="w-full px-2 py-1 rounded border text-[11px] ${emChoque ? 'border-rose-400 bg-white' : 'border-slate-200 bg-white'}" />
                            <label class="flex items-center gap-1 text-[10px] text-slate-600 cursor-pointer select-none">
                              <input type="checkbox" ${cel.conjunta ? 'checked' : ''}
                                ${podeEditarGrade ? '' : 'disabled'}
                                onchange="atualizarCelulaHorario('${diaHorarioSelecionado}', '${faixa.code}', '${turma}', 'conjunta', this.checked)" />
                              Aula conjunta
                            </label>
                          </div>
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function updateNotaField(stuId, subKey, field, val) {
  const stu = appState.students.find(s => s.id === stuId);
  if (!stu) return;
  ensureStudentSchema(stu);
  stu.notas[subKey][field] = Math.max(0, Math.min(10, parseFloat(val) || 0));
  renderCurrentTab();
  marcarEditandoPendente();
}

function renderNotasView() {
  const perms = getPerms();
  const editaveis = new Set(perms.disciplinas_editaveis || []);
  const students = appState.students || [];
  const total = students.length;
  const computed = students.map(s => ({ stu: s, stats: computeStudentStats(s) }));
  const aprovados = computed.filter(c => c.stats.statusNotas === 'APROVADO').length;
  const reprovados = total - aprovados;
  const taxaAprovacao = total ? ((aprovados / total) * 100).toFixed(1) : '0.0';
  const freqMedia = total ? (computed.reduce((acc, c) => acc + c.stats.freqPct, 0) / total).toFixed(1) : '100.0';

  return `
    <div class="space-y-5">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div class="text-slate-500 text-xs font-semibold mb-1">TAXA DE APROVAÇÃO (${appState.config.periodo})</div>
          <div class="text-2xl font-extrabold text-emerald-600">${taxaAprovacao}%</div>
          <div class="text-xs text-slate-500 mt-1">${aprovados} de ${total} estudantes</div>
        </div>
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div class="text-slate-500 text-xs font-semibold mb-1">EM RISCO ACADÊMICO</div>
          <div class="text-2xl font-extrabold text-rose-600">${reprovados}</div>
          <div class="text-xs text-slate-500 mt-1">Média &lt; 6,0 ou ≥ 5 disciplinas &lt; 6,0</div>
        </div>
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div class="text-slate-500 text-xs font-semibold mb-1">FREQUÊNCIA MÉDIA DA TURMA</div>
          <div class="text-2xl font-extrabold text-indigo-600">${freqMedia}%</div>
          <div class="text-xs text-slate-500 mt-1">Turma ${appState.config.turma} • Ano ${getSelectedAno()}</div>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold text-slate-900">Mapa Geral de Notas — 19 Disciplinas (${appState.config.periodo})</h2>
            <p class="text-xs text-slate-500">
              ${perms.acesso_total ? 'Acesso total às 19 disciplinas.' : editaveis.size > 0 ? 'Colunas destacadas em azul indicam as disciplinas vinculadas ao seu perfil.' : 'Modo somente leitura para notas.'}
            </p>
          </div>
        </div>
        <div class="overflow-x-auto max-h-[68vh]">
          <table class="border-collapse text-[11px] w-max">
            <thead>
              <tr class="bg-slate-900 text-white">
                <th rowspan="2" class="sticky-corner bg-slate-900 px-3 py-2 text-left min-w-[250px] border-r border-slate-700">Estudante</th>
                ${ALL_SUBJECTS.map(sub => {
                  const mine = editaveis.has(sub.key) && !perms.acesso_total;
                  return `<th colspan="${sub.evals * 2 + 1}" class="px-2 py-1.5 text-center border-r border-slate-700 font-bold ${mine ? 'bg-blue-800 text-blue-100' : 'bg-slate-800'}">${sub.short}</th>`;
                }).join('')}
                <th rowspan="2" class="px-3 py-2 text-center bg-blue-950 font-bold">MÉDIA GERAL</th>
                <th rowspan="2" class="px-3 py-2 text-center bg-blue-950 font-bold">STATUS</th>
              </tr>
              <tr class="bg-slate-800 text-slate-300 text-[10px]">
                ${ALL_SUBJECTS.map(sub => sub.evals === 3
                  ? `<th class="px-1 py-1">AV1</th><th class="px-1 py-1 text-amber-300">REC.P</th><th class="px-1 py-1">AV2</th><th class="px-1 py-1 text-amber-300">REC.P</th><th class="px-1 py-1">AV3</th><th class="px-1 py-1 text-amber-300">REC.P</th><th class="px-1.5 py-1 bg-slate-700 text-white border-r border-slate-600">MÉD</th>`
                  : `<th class="px-1 py-1">AV1</th><th class="px-1 py-1 text-amber-300">REC.P</th><th class="px-1 py-1">AV2</th><th class="px-1 py-1 text-amber-300">REC.P</th><th class="px-1.5 py-1 bg-slate-700 text-white border-r border-slate-600">MÉD</th>`
                ).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${computed.map(({ stu, stats }, idx) => {
                return `
                  <tr class="hover:bg-blue-50/40">
                    <td class="sticky-col bg-white px-3 py-2 font-bold text-slate-800 border-r border-slate-200 whitespace-nowrap">
                      <div class="flex items-center gap-2">
                        ${renderStudentAvatar(stu, 'w-7 h-7 text-[10px]')}
                        <span>${String(idx + 1).padStart(2, '0')}. ${stu.nome}</span>
                      </div>
                    </td>
                    ${ALL_SUBJECTS.map(sub => {
                      const n = stu.notas[sub.key];
                      const med = stats.mediasMap[sub.key];
                      const medColor = med >= 6 ? 'text-emerald-700 bg-emerald-50/70' : 'text-rose-700 bg-rose-50 font-extrabold';
                      const inputs = sub.evals === 3 ? ['av1', 'rec', 'av2', 'rec2', 'av3', 'rec3'] : ['av1', 'rec', 'av2', 'rec2'];
                      return `
                        ${inputs.map(f => `<td class="p-0.5 text-center"><input type="number" step="0.1" min="0" max="10" data-subject="${sub.key}" value="${n[f] ?? 0}" onchange="updateNotaField('${stu.id}', '${sub.key}', '${f}', this.value)" class="w-10 text-center py-1 rounded border ${f.startsWith('rec') ? 'border-amber-200 bg-amber-50/30' : 'border-slate-200'}" /></td>`).join('')}
                        <td class="px-1.5 py-1 text-center font-bold border-r border-slate-200 ${medColor}">${med.toFixed(1)}</td>
                      `;
                    }).join('')}
                    <td class="px-3 py-1 text-center font-extrabold ${stats.mediaGeral >= 6 ? 'text-emerald-700' : 'text-rose-700'}">${stats.mediaGeral.toFixed(2)}</td>
                    <td class="px-3 py-1 text-center font-bold ${stats.statusNotas === 'APROVADO' ? 'text-emerald-700' : 'text-rose-700'}">${stats.statusNotas}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function toggleFaltaDia(stuId, dayIdx) {
  const stu = appState.students.find(s => s.id === stuId);
  if (!stu) return;
  stu.faltas.dias[dayIdx] = stu.faltas.dias[dayIdx] ? 0 : 1;
  renderCurrentTab();
  marcarEditandoPendente();
}

function renderFaltasView() {
  const stu = getSelectedStudent();
  if (!stu) return renderStudentSelectorBar();
  const stats = computeStudentStats(stu);
  return `
    ${renderStudentSelectorBar()}
    <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-bold text-slate-900">Frequência Diária (49 Dias Letivos)</h2>
          <p class="text-xs text-slate-500">Habilite a edição (Gestão ou Secretaria) para alternar Presente (P) / Falta (F).</p>
        </div>
        <div class="flex items-center gap-4 bg-slate-50 px-4 py-2 rounded-xl border text-xs">
          <div>Faltas: <strong class="text-rose-600">${stats.somaPeriodo}</strong></div>
          <div>Frequência: <strong class="${stats.freqPct >= 80 ? 'text-emerald-600' : 'text-rose-600'}">${stats.freqPct}%</strong></div>
          <span class="px-2.5 py-0.5 rounded-full font-bold ${stats.statusFaltas === 'FREQUENTE' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${stats.statusFaltas}</span>
        </div>
      </div>
      <div class="grid grid-cols-7 sm:grid-cols-10 md:grid-cols-14 gap-2">
        ${(stu.faltas?.dias || Array(49).fill(0)).map((val, i) => `
          <button onclick="toggleFaltaDia('${stu.id}', ${i})" class="p-2 rounded-xl border text-center cursor-pointer ${val ? 'bg-rose-600 text-white border-rose-700 font-extrabold' : 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold'}">
            <div class="text-[10px] opacity-75">Dia ${String(i + 1).padStart(2, '0')}</div>
            <div class="text-xs mt-0.5">${val ? 'F' : 'P'}</div>
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

function renderConselhoView() {
  return `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div class="p-4 border-b border-slate-200">
        <h2 class="text-base font-bold text-slate-900">Conselho de Classe — ${appState.config.periodo}</h2>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-xs border-collapse">
          <thead>
            <tr class="bg-slate-100 text-slate-700 border-b">
              <th class="py-3 px-4 text-left font-bold">Estudante</th>
              <th class="py-3 px-2 text-center font-bold">Média</th>
              <th class="py-3 px-2 text-center font-bold">Disc. &lt; 6</th>
              <th class="py-3 px-2 text-center font-bold">Freq.</th>
              <th class="py-3 px-3 text-center font-bold">Deliberação</th>
              <th class="py-3 px-4 text-left font-bold">Anotações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            ${(appState.students || []).map((stu, idx) => {
              const stats = computeStudentStats(stu);
              return `
                <tr>
                  <td class="py-2.5 px-4 font-bold">${idx + 1}. ${stu.nome}</td>
                  <td class="py-2.5 px-2 text-center font-bold">${stats.mediaGeral.toFixed(2)}</td>
                  <td class="py-2.5 px-2 text-center">${stats.abaixoDe6}</td>
                  <td class="py-2.5 px-2 text-center">${stats.freqPct}%</td>
                  <td class="py-2.5 px-3 text-center">
                    <select data-domain="conselho" onchange="appState.students[${idx}].conselho.status=this.value; renderCurrentTab(); marcarEditandoPendente();" class="px-2 py-1 rounded border">
                      <option value="" ${!stu.conselho.status ? 'selected' : ''}>Automático (${stats.statusNotas})</option>
                      <option value="AC" ${stu.conselho.status === 'AC' ? 'selected' : ''}>AC - Aprovado Conselho</option>
                    </select>
                  </td>
                  <td class="py-2.5 px-4"><input data-domain="conselho" type="text" value="${stu.conselho.anotacoes || ''}" onchange="appState.students[${idx}].conselho.anotacoes=this.value; marcarEditandoPendente();" class="w-full px-3 py-1 rounded border" /></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderProtagonismoView() {
  const stu = getSelectedStudent();
  if (!stu) return renderStudentSelectorBar();
  const isTutorDoAluno = isStudentTutorando(stu);
  return `
    ${renderStudentSelectorBar()}
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
      <div class="bg-white rounded-2xl p-5 border space-y-3">
        <h3 class="text-sm font-bold border-b pb-2">Protagonismo &amp; Convivência</h3>
        <div class="grid grid-cols-3 gap-2">
          <div><label class="block font-bold mb-1">Participação</label><input data-domain="gestao" type="text" value="${stu.protagonismo.participacao}" onchange="getSelectedStudent().protagonismo.participacao=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
          <div><label class="block font-bold mb-1">Comportamento</label><input data-domain="gestao" type="text" value="${stu.protagonismo.comportamento}" onchange="getSelectedStudent().protagonismo.comportamento=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
          <div><label class="block font-bold mb-1">Devolutiva</label><input data-domain="gestao" type="text" value="${stu.protagonismo.devolutiva}" onchange="getSelectedStudent().protagonismo.devolutiva=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        </div>
        <div><label class="block font-bold mb-1">Observações</label><input data-domain="gestao" type="text" value="${stu.protagonismo.observacoes || ''}" onchange="getSelectedStudent().protagonismo.observacoes=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
      </div>

      <div class="bg-white rounded-2xl p-5 border ${isTutorDoAluno ? 'ring-2 ring-blue-500/40' : ''} space-y-3">
        <div class="flex items-center justify-between border-b pb-2">
          <h3 class="text-sm font-bold">Tutoria &amp; Projeto de Vida</h3>
          ${isTutorDoAluno ? '<span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">Seu Tutorando</span>' : ''}
        </div>
        <div><label class="block font-bold mb-1">Tutor(a)</label><input data-domain="tutoria" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" value="${stu.tutoria.tutor || ''}" onchange="getSelectedStudent().tutoria.tutor=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Sonho / Projeto de Vida</label><input data-domain="tutoria" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" value="${stu.tutoria.sonho || ''}" onchange="getSelectedStudent().tutoria.sonho=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div class="space-y-2 pt-1">
          <label class="block font-bold">Atendimentos de Tutoria</label>
          ${(stu.tutoria.registros || []).slice(0, 3).map((r, i) => `
            <div class="grid grid-cols-3 gap-1.5">
              <input data-domain="tutoria" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" placeholder="Data" value="${r.data || ''}" onchange="getSelectedStudent().tutoria.registros[${i}].data=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
              <input data-domain="tutoria" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" placeholder="Tipo" value="${r.tipo || ''}" onchange="getSelectedStudent().tutoria.registros[${i}].tipo=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
              <input data-domain="tutoria" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" placeholder="Registro" value="${r.registro || ''}" onchange="getSelectedStudent().tutoria.registros[${i}].registro=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
            </div>
          `).join('')}
        </div>
      </div>

      <div class="bg-white rounded-2xl p-5 border space-y-3">
        <h3 class="text-sm font-bold border-b pb-2">Base Diversificada</h3>
        <div><label class="block font-bold mb-1">Estudo Orientado</label><input data-domain="gestao" type="text" value="${stu.diversificadas.estudoOrientado || ''}" onchange="getSelectedStudent().diversificadas.estudoOrientado=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Projeto de Vida</label><input data-domain="gestao" type="text" value="${stu.diversificadas.projetoVida || ''}" onchange="getSelectedStudent().diversificadas.projetoVida=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Eletiva Multisseriada</label><input data-domain="gestao" type="text" value="${stu.diversificadas.eletivaMultisseriada || ''}" onchange="getSelectedStudent().diversificadas.eletivaMultisseriada=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
      </div>
    </div>
  `;
}

function renderTutorandosView() {
  const perms = getPerms();
  const listaNorm = new Set(perms.tutorandos_norm || []);
  const meus = perms.acesso_total
    ? (appState.students || [])
    : (appState.students || []).filter(s => listaNorm.has(normStr(s.nome)));

  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-bold text-slate-900">Meus Tutorandos — Turma ${appState.config.turma} (${appState.config.periodo})</h2>
          <p class="text-xs text-slate-500">Visualização completa do desempenho dos seus tutorandos. Edição liberada para Tutoria/Projeto de Vida e Visitas/Plantão.</p>
        </div>
        <span class="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">${meus.length} tutorando(s) nesta turma</span>
      </div>

      ${meus.length === 0 ? `
        <div class="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm text-amber-800">
          Nenhum tutorando vinculado encontrado na <strong>Turma ${appState.config.turma}</strong>. Verifique os nomes cadastrados no seu perfil ou troque a turma no topo.
        </div>
      ` : `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${meus.map(stu => {
            const st = computeStudentStats(stu);
            return `
              <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3 text-xs">
                <div class="flex items-center gap-3">
                  ${renderStudentAvatar(stu, 'w-12 h-12 text-sm')}
                  <div class="min-w-0">
                    <div class="font-extrabold text-slate-900 truncate">${stu.nome}</div>
                    <div class="text-slate-500">Média: <strong class="${st.mediaGeral >= 6 ? 'text-emerald-600' : 'text-rose-600'}">${st.mediaGeral.toFixed(2)}</strong> • Freq.: <strong>${st.freqPct}%</strong></div>
                  </div>
                </div>
                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1">
                  <div><strong>Sonho:</strong> ${stu.tutoria?.sonho || 'Não registrado'}</div>
                  <div><strong>Situação:</strong> ${st.statusNotas} (${st.abaixoDe6} disc. &lt; 6)</div>
                </div>
                <div class="flex gap-2 pt-1">
                  <button onclick="selectStudentAndOpen('${stu.id}', 'protagonismo')" class="flex-1 py-1.5 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">Editar Tutoria</button>
                  <button onclick="selectStudentAndOpen('${stu.id}', 'saidas_visitas')" class="flex-1 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">Visitas/Plantão</button>
                  <button onclick="selectStudentAndOpen('${stu.id}', 'relatorio')" class="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold cursor-pointer">Boletim</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

function renderConsolidadoAnualView() {
  const perms = getPerms();
  const anoAtual = getSelectedAno();
  const c = consolidadoAnualCache || {
    turma: appState.config.turma,
    ehBaseTecnicaElegivel: false,
    periodosCarregados: [],
    totalEstudantes: 0,
    aprovadosAnual: 0,
    reprovadosAnual: 0,
    taxaAprovacaoAnual: 0,
    estudantes: [],
  };

  const podePromover = !perms.eh_aluno && (perms.acesso_total || perms.pode_editar_secretaria);
  const nomesAprovados = (c.estudantes || []).filter(a => a.aprovadoAnual).map(a => a.nome);
  const encodedTodosAprovados = encodeURIComponent(JSON.stringify(nomesAprovados));

  return `
    <div class="space-y-6">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-bold text-slate-900">Consolidado Anual (${anoAtual}) — Turma ${c.turma}</h2>
          <p class="text-xs text-slate-500">
            Períodos carregados no banco: <strong>${(c.periodosCarregados || []).join(', ') || 'Nenhum'}</strong> •
            ${c.ehBaseTecnicaElegivel
              ? '<span class="text-blue-700 font-semibold">2º/3º Ano: Base Técnica semestral (1º/2º Per. ou 3º/4º Per.) + Base Comum anual (4 Per.)</span>'
              : '<span class="text-slate-700 font-semibold">1º Ano: Média anual consolidada nos 4 períodos</span>'}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5 text-xs no-print">
          <div class="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
            Aprovados: ${c.aprovadosAnual} / ${c.totalEstudantes} (${c.taxaAprovacaoAnual}%)
          </div>
          ${podePromover && nomesAprovados.length > 0 ? `
            <button onclick="openPromoverAlunosModalEncoded('${encodedTodosAprovados}')"
              class="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-2 rounded-xl cursor-pointer shadow-xs">
              <i data-lucide="graduation-cap" class="w-4 h-4"></i> Matricular Aprovados (${nomesAprovados.length})
            </button>
          ` : ''}
          <button onclick="window.print()" class="bg-slate-900 text-white font-bold px-4 py-2 rounded-xl cursor-pointer">
            Imprimir Quadro
          </button>
        </div>
      </div>

      ${c.estudantes.length === 0 ? `
        <div class="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center text-sm text-amber-800">
          Importe as planilhas dos períodos do ano <strong>${anoAtual}</strong> — Turma <strong>${c.turma}</strong> para visualizar o fechamento anual.
        </div>
      ` : `
        <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="bg-slate-900 text-white text-[11px] uppercase">
                  <th class="py-3 px-4 font-bold">Estudante</th>
                  <th class="py-3 px-2 text-center font-bold">1º P</th>
                  <th class="py-3 px-2 text-center font-bold">2º P</th>
                  <th class="py-3 px-2 text-center font-bold">3º P</th>
                  <th class="py-3 px-2 text-center font-bold">4º P</th>
                  <th class="py-3 px-3 text-center font-bold">Média Final</th>
                  <th class="py-3 px-3 text-center font-bold">Faltas Ano</th>
                  <th class="py-3 px-3 text-center font-bold">Freq. Anual</th>
                  <th class="py-3 px-4 text-center font-bold">Resultado Final</th>
                  ${podePromover ? '<th class="py-3 px-4 text-right font-bold no-print">Próximo Ano</th>' : ''}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${c.estudantes.map((stu, idx) => {
                  const fpp = stu.faltasPorPeriodo || {};
                  const p1Med = stu.disciplinas?.length ? (stu.disciplinas.reduce((a, b) => a + b.p1, 0) / stu.disciplinas.length).toFixed(1) : '—';
                  const p2Med = stu.disciplinas?.length ? (stu.disciplinas.reduce((a, b) => a + b.p2, 0) / stu.disciplinas.length).toFixed(1) : '—';
                  const p3Med = stu.disciplinas?.length ? (stu.disciplinas.reduce((a, b) => a + b.p3, 0) / stu.disciplinas.length).toFixed(1) : '—';
                  const p4Med = stu.disciplinas?.length ? (stu.disciplinas.reduce((a, b) => a + b.p4, 0) / stu.disciplinas.length).toFixed(1) : '—';
                  const encodedIndividual = encodeURIComponent(JSON.stringify([stu.nome]));
                  return `
                    <tr class="hover:bg-blue-50/40">
                      <td class="py-2.5 px-4">
                        <div class="flex items-center gap-2.5">
                          ${renderStudentAvatar(stu, 'w-8 h-8 text-[10px]')}
                          <span class="font-bold text-slate-900">${String(idx + 1).padStart(2, '0')}. ${stu.nome}</span>
                        </div>
                      </td>
                      <td class="py-2.5 px-2 text-center text-slate-600">${p1Med} <span class="text-[10px] text-slate-400">(${fpp['1º PERÍODO'] || 0}f)</span></td>
                      <td class="py-2.5 px-2 text-center text-slate-600">${p2Med} <span class="text-[10px] text-slate-400">(${fpp['2º PERÍODO'] || 0}f)</span></td>
                      <td class="py-2.5 px-2 text-center text-slate-600">${p3Med} <span class="text-[10px] text-slate-400">(${fpp['3º PERÍODO'] || 0}f)</span></td>
                      <td class="py-2.5 px-2 text-center text-slate-600">${p4Med} <span class="text-[10px] text-slate-400">(${fpp['4º PERÍODO'] || 0}f)</span></td>
                      <td class="py-2.5 px-3 text-center font-extrabold ${stu.mediaGeralAnual >= 6 ? 'text-emerald-700' : 'text-rose-700'}">${stu.mediaGeralAnual.toFixed(2)}</td>
                      <td class="py-2.5 px-3 text-center font-bold">${stu.totalFaltasAno}</td>
                      <td class="py-2.5 px-3 text-center font-bold ${stu.freqAnualPct >= 75 ? 'text-slate-700' : 'text-rose-700'}">${stu.freqAnualPct}%</td>
                      <td class="py-2.5 px-4 text-center">
                        <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold ${stu.aprovadoAnual ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">
                          ${stu.situacaoAnual}
                        </span>
                      </td>
                      ${podePromover ? `
                        <td class="py-2.5 px-4 text-right no-print">
                          ${stu.aprovadoAnual
                            ? `<button onclick="openPromoverAlunosModalEncoded('${encodedIndividual}')" class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold cursor-pointer">Matricular</button>`
                            : '<span class="text-[10px] text-slate-400">—</span>'}
                        </td>
                      ` : ''}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}
    </div>
  `;
}

function renderDiagnosticaView() {
  return `
    <div class="bg-white rounded-2xl border overflow-hidden">
      <div class="p-4 border-b"><h2 class="text-base font-bold">Avaliações Diagnósticas e SEAMA</h2></div>
      <div class="overflow-x-auto">
        <table class="w-full text-xs border-collapse">
          <thead>
            <tr class="bg-slate-100 border-b">
              <th class="py-3 px-4 text-left">Estudante</th>
              <th class="py-3 px-2 text-center">Entrada</th>
              <th class="py-3 px-2 text-center">Diag. Port</th>
              <th class="py-3 px-2 text-center">Diag. Mat</th>
              <th class="py-3 px-2 text-center">SEAMA 1</th>
              <th class="py-3 px-2 text-center">Saída</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            ${(appState.students || []).map((stu, idx) => `
              <tr>
                <td class="py-2 px-4 font-bold">${idx + 1}. ${stu.nome}</td>
                <td class="py-2 px-2 text-center">${stu.avDiagnostica?.entrada?.entrada || '—'}</td>
                <td class="py-2 px-2 text-center">${stu.avDiagnostica?.entrada?.port || 0}</td>
                <td class="py-2 px-2 text-center">${stu.avDiagnostica?.entrada?.mat || 0}</td>
                <td class="py-2 px-2 text-center font-bold text-blue-700">${stu.avDiagnostica?.seama1?.nota || 0}</td>
                <td class="py-2 px-2 text-center">${stu.avDiagnostica?.saida?.saida || '—'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderSaidasVisitasView() {
  const stu = getSelectedStudent();
  if (!stu) return renderStudentSelectorBar();
  const isTutorDoAluno = isStudentTutorando(stu);
  return `
    ${renderStudentSelectorBar()}
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
      <div class="bg-white rounded-2xl p-5 border space-y-2">
        <h3 class="text-sm font-bold border-b pb-2">Saídas Antecipadas</h3>
        ${(stu.saidas?.registros || []).map((s, i) => `
          <div class="grid grid-cols-4 gap-2">
            <input data-domain="secretaria" type="text" placeholder="Data" value="${s.data}" onchange="getSelectedStudent().saidas.registros[${i}].data=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
            <input data-domain="secretaria" type="text" placeholder="Horário" value="${s.horario}" onchange="getSelectedStudent().saidas.registros[${i}].horario=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
            <input data-domain="secretaria" type="text" placeholder="Motivo" value="${s.motivo}" onchange="getSelectedStudent().saidas.registros[${i}].motivo=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
            <input data-domain="secretaria" type="text" placeholder="Liberado por" value="${s.liberadoPor}" onchange="getSelectedStudent().saidas.registros[${i}].liberadoPor=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
          </div>
        `).join('')}
      </div>
      <div class="bg-white rounded-2xl p-5 border space-y-2">
        <h3 class="text-sm font-bold border-b pb-2">Visitas da Família &amp; Plantão Pedagógico</h3>
        ${(stu.visitas?.registros || []).map((v, i) => `
          <div class="grid grid-cols-4 gap-2">
            <input data-domain="visitas" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" placeholder="Data" value="${v.data}" onchange="getSelectedStudent().visitas.registros[${i}].data=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
            <input data-domain="visitas" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" placeholder="Responsável" value="${v.nome}" onchange="getSelectedStudent().visitas.registros[${i}].nome=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
            <input data-domain="visitas" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" placeholder="Parentesco" value="${v.parentesco}" onchange="getSelectedStudent().visitas.registros[${i}].parentesco=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
            <input data-domain="visitas" data-tutorando="${isTutorDoAluno ? '1' : '0'}" type="text" placeholder="Motivo" value="${v.motivo}" onchange="getSelectedStudent().visitas.registros[${i}].motivo=this.value; marcarEditandoPendente();" class="p-1.5 rounded border" />
          </div>
        `).join('')}
        <div class="pt-2">
          <label class="block font-bold mb-1">Plantão Pedagógico</label>
          <textarea data-domain="visitas" data-tutorando="${isTutorDoAluno ? '1' : '0'}" rows="2" onchange="getSelectedStudent().visitas.plantaoPedagogico=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border">${stu.visitas?.plantaoPedagogico || ''}</textarea>
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// CENTRAL DE BUSCA & PRONTUÁRIO (NOME, CPF, MATRÍCULA SIAEP, CURSO E TURMAS)
// ============================================================================
function extrairCursoDaTurma(turmaStr) {
  const t = String(turmaStr || '').toUpperCase();
  if (t.includes('INT')) return 'INT';
  if (t.includes('LOG')) return 'LOG';
  if (t.includes('MSI')) return 'MSI';
  return 'GERAL';
}

function getTurmasDisponiveisPorCurso(curso) {
  if (!curso || curso === 'TODOS') return TURMAS_HORARIO;
  return TURMAS_HORARIO.filter(t => extrairCursoDaTurma(t) === curso);
}

function navegarTurmaRelativa(delta) {
  const lista = getTurmasDisponiveisPorCurso(prontuarioFiltroCurso);
  if (!lista.length) return;
  const atual = prontuarioTurmaSelecionada || lista[0];
  let idx = lista.indexOf(atual);
  if (idx === -1) idx = 0;
  const novoIdx = (idx + delta + lista.length) % lista.length;
  const novaTurma = lista[novoIdx];
  prontuarioTurmaSelecionada = novaTurma;
  const selT = document.getElementById('select-turma');
  if (selT) selT.value = novaTurma;
  prontuarioModoLista = true;
  loadStateFromServer(novaTurma, appState.config?.periodo || '1º PERÍODO', getSelectedAno());
}

function renderCadastroView() {
  const perms = getPerms();
  const anoAtual = appState.config?.anoLetivo || getSelectedAno();
  const periodoAtual = appState.config?.periodo || '1º PERÍODO';
  const semestreLabel = (periodoAtual.startsWith('1º') || periodoAtual.startsWith('2º')) ? '1º Semestre' : '2º Semestre';
  const turmasDoCurso = getTurmasDisponiveisPorCurso(prontuarioFiltroCurso);

  if (prontuarioTurmaSelecionada && !turmasDoCurso.includes(prontuarioTurmaSelecionada)) {
    prontuarioTurmaSelecionada = '';
  }

  const termoLimpo = (prontuarioFiltroTexto || '').trim().toLowerCase();
  const termoDigitos = termoLimpo.replace(/\D/g, '');
  const temTurmaSelecionada = Boolean(prontuarioTurmaSelecionada);

  const alunosFiltrados = temTurmaSelecionada
    ? (appState.students || []).filter(stu => {
        if (!termoLimpo) return true;
        const nomeMatch = (stu.nome || '').toLowerCase().includes(termoLimpo);
        const cpfDigitos = String(stu.basicos?.cpf || '').replace(/\D/g, '');
        const matSiaep = String(stu.matriculas?.matriculaSiaep || stu.basicos?.matriculaSiaep || '').toLowerCase();
        const cpfMatch = termoDigitos.length >= 3 && cpfDigitos.includes(termoDigitos);
        const matMatch = matSiaep && matSiaep.includes(termoLimpo);
        return nomeMatch || cpfMatch || matMatch;
      })
    : [];

  const barraBusca = perms.eh_aluno ? '' : `
    <div class="bg-white border border-slate-200 rounded-2xl p-4 mb-5 shadow-xs space-y-3 text-xs no-print">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-extrabold text-slate-900">Busca &amp; Prontuário Escolar</h2>
          <p class="text-[11px] text-slate-500">
            Ano <strong>${anoAtual}</strong> • <strong>${periodoAtual} (${semestreLabel})</strong>
            ${temTurmaSelecionada ? ` • Turma <strong>${prontuarioTurmaSelecionada}</strong>` : ' • <strong>Nenhuma turma selecionada</strong>'}
          </p>
        </div>
        ${temTurmaSelecionada ? `
          <div class="flex items-center gap-2">
            <button onclick="prontuarioModoLista = true; renderCurrentTab();"
              class="px-3 py-1.5 rounded-xl font-bold cursor-pointer ${prontuarioModoLista ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
              Ver Turma (${alunosFiltrados.length})
            </button>
            <button onclick="prontuarioModoLista = false; renderCurrentTab();"
              class="px-3 py-1.5 rounded-xl font-bold cursor-pointer ${!prontuarioModoLista ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
              Ficha Individual
            </button>
          </div>
        ` : ''}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div class="md:col-span-2">
          <label class="block text-[10px] font-bold uppercase text-slate-400 mb-1">Nome, CPF ou Matrícula (SIAEP)</label>
          <input type="text" placeholder="Selecione uma turma e digite nome, CPF ou matrícula SIAEP..." value="${prontuarioFiltroTexto}"
            oninput="prontuarioFiltroTexto = this.value; renderCurrentTab();"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-blue-500" />
        </div>

        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-400 mb-1">Curso</label>
          <select onchange="prontuarioFiltroCurso = this.value; prontuarioTurmaSelecionada = ''; renderCurrentTab();"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white">
            <option value="TODOS" ${prontuarioFiltroCurso === 'TODOS' ? 'selected' : ''}>Todos os Cursos / Séries</option>
            <option value="INT" ${prontuarioFiltroCurso === 'INT' ? 'selected' : ''}>Informática para Internet (INT)</option>
            <option value="LOG" ${prontuarioFiltroCurso === 'LOG' ? 'selected' : ''}>Logística (LOG)</option>
            <option value="MSI" ${prontuarioFiltroCurso === 'MSI' ? 'selected' : ''}>Manutenção e Suporte (MSI)</option>
          </select>
        </div>

        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-400 mb-1">Turma</label>
          <div class="flex items-center gap-1">
            <button onclick="navegarTurmaRelativa(-1)" ${temTurmaSelecionada ? '' : 'disabled'} title="Turma anterior"
              class="p-2 rounded-xl border border-slate-300 hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
              <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
            </button>
            <select onchange="
                prontuarioTurmaSelecionada = this.value;
                prontuarioModoLista = true;
                if (this.value) {
                  const selT = document.getElementById('select-turma');
                  if (selT) selT.value = this.value;
                  loadStateFromServer(this.value, '${periodoAtual}', '${anoAtual}');
                } else {
                  renderCurrentTab();
                }
              "
              class="flex-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white">
              <option value="" ${!temTurmaSelecionada ? 'selected' : ''}>Selecione uma turma...</option>
              ${turmasDoCurso.map(t => `<option value="${t}" ${t === prontuarioTurmaSelecionada ? 'selected' : ''}>Turma ${t}</option>`).join('')}
            </select>
            <button onclick="navegarTurmaRelativa(1)" ${temTurmaSelecionada ? '' : 'disabled'} title="Próxima turma"
              class="p-2 rounded-xl border border-slate-300 hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
              <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  if (!perms.eh_aluno && !temTurmaSelecionada) {
    return barraBusca + `
      <div class="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-2 text-xs text-slate-500">
        <div class="text-sm font-bold text-slate-700">Selecione um Curso ou uma Turma acima para listar os estudantes</div>
        <p>Após escolher a turma, você poderá filtrar por <strong>Nome</strong>, <strong>CPF</strong> ou <strong>Matrícula SIAEP</strong> e abrir o prontuário individual.</p>
      </div>
    `;
  }

  if (prontuarioModoLista && !perms.eh_aluno) {
    if (!alunosFiltrados.length) {
      return barraBusca + `
        <div class="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center text-xs text-amber-800">
          Nenhum estudante encontrado com o filtro atual na Turma <strong>${prontuarioTurmaSelecionada}</strong> (${anoAtual} • ${periodoAtual}).
        </div>
      `;
    }

    return barraBusca + `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-xs">
          <span class="font-bold text-slate-800">Estudantes da Turma ${prontuarioTurmaSelecionada} (${alunosFiltrados.length})</span>
          <span class="text-slate-500">Clique em "Abrir Prontuário" para consultar ou editar matrícula, eletiva e documentos</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 text-slate-600 uppercase text-[11px] border-b border-slate-200">
                <th class="py-2.5 px-4 font-bold">Estudante</th>
                <th class="py-2.5 px-3 font-bold">Matrícula SIAEP</th>
                <th class="py-2.5 px-3 font-bold">CPF</th>
                <th class="py-2.5 px-3 font-bold">Eletiva</th>
                <th class="py-2.5 px-4 text-right font-bold">Ações</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${alunosFiltrados.map((stu, idx) => {
                const matVal = stu.matriculas?.matriculaSiaep || stu.basicos?.matriculaSiaep || '—';
                const eletivaVal = stu.eletivaMulti?.nome || stu.diversificadas?.eletivaMultisseriada || '—';
                return `
                  <tr class="hover:bg-blue-50/40">
                    <td class="py-2.5 px-4">
                      <div class="flex items-center gap-2.5">
                        ${renderStudentAvatar(stu, 'w-8 h-8 text-[10px]')}
                        <span class="font-bold text-slate-900">${String(idx + 1).padStart(2, '0')}. ${stu.nome}</span>
                      </div>
                    </td>
                    <td class="py-2.5 px-3 font-semibold text-slate-700">${matVal}</td>
                    <td class="py-2.5 px-3 text-slate-600">${stu.basicos?.cpf || '—'}</td>
                    <td class="py-2.5 px-3 text-slate-600">${eletivaVal}</td>
                    <td class="py-2.5 px-4 text-right whitespace-nowrap space-x-1.5">
                      <button onclick="appState.ui.selectedStudentId = '${stu.id}'; prontuarioModoLista = false; renderCurrentTab();"
                        class="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer">
                        Abrir Prontuário
                      </button>
                      <button onclick="selectStudentAndOpen('${stu.id}', 'relatorio')"
                        class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold cursor-pointer">
                        Boletim
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  const stu = getSelectedStudent();
  if (!stu) return barraBusca + renderStudentSelectorBar();
  const podeFoto = isEditing && (perms.acesso_total || perms.pode_editar_secretaria);
  const matAtual = stu.matriculas?.matriculaSiaep || stu.basicos?.matriculaSiaep || '';
  const eletivaAtual = stu.eletivaMulti?.nome || stu.diversificadas?.eletivaMultisseriada || '';

  return barraBusca + `
    ${renderStudentSelectorBar(perms.eh_aluno ? '' : `
      <button onclick="prontuarioModoLista = true; renderCurrentTab();" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
        ← Voltar à Turma
      </button>
    `)}
    <div class="bg-white rounded-2xl p-6 border space-y-6 text-xs">
      <div class="flex flex-wrap items-center gap-4 pb-5 border-b border-slate-200">
        ${renderStudentAvatar(stu, 'w-20 h-20 text-xl')}
        <div class="space-y-2 flex-1 min-w-[240px]">
          <div class="font-bold text-sm text-slate-900">Foto 3x4 do Estudante</div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="px-3 py-1.5 rounded-xl font-bold text-xs ${podeFoto ? 'bg-blue-600 text-white cursor-pointer hover:bg-blue-700' : 'bg-slate-200 text-slate-500 cursor-not-allowed'}">
              Enviar Foto do Computador
              <input type="file" accept="image/*" ${podeFoto ? '' : 'disabled'} onchange="handleUploadStudentPhoto(event, '${stu.id}')" class="hidden" />
            </label>
            <input data-domain="secretaria" type="text" placeholder="Ou cole o link do Google Drive / URL da foto..."
              value="${stu.foto?.linkImagem || stu.foto?.linkOriginalDrive || ''}"
              onchange="getSelectedStudent().foto.linkImagem=this.value; renderCurrentTab(); marcarEditandoPendente();"
              class="flex-1 min-w-[240px] px-3 py-1.5 rounded-xl border border-slate-300" />
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div><label class="block font-bold mb-1">Nome Completo</label><input data-domain="secretaria" type="text" value="${stu.nome}" onchange="getSelectedStudent().nome=this.value.toUpperCase(); marcarEditandoPendente();" class="w-full p-2 rounded border font-bold" /></div>
        <div><label class="block font-bold mb-1">Matrícula (SIAEP)</label><input data-domain="secretaria" type="text" value="${matAtual}" onchange="if(!getSelectedStudent().matriculas) getSelectedStudent().matriculas={historico:[{}]}; getSelectedStudent().matriculas.matriculaSiaep=this.value.trim(); getSelectedStudent().basicos.matriculaSiaep=this.value.trim(); marcarEditandoPendente();" class="w-full p-2 rounded border font-semibold" /></div>
        <div><label class="block font-bold mb-1">CPF</label><input data-domain="secretaria" type="text" value="${stu.basicos?.cpf || ''}" onchange="getSelectedStudent().basicos.cpf=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Data de Nascimento</label><input data-domain="secretaria" type="text" value="${stu.basicos?.dataNascimento || ''}" onchange="getSelectedStudent().basicos.dataNascimento=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Nome da Mãe</label><input data-domain="secretaria" type="text" value="${stu.basicos?.nomeMae || ''}" onchange="getSelectedStudent().basicos.nomeMae=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Nome do Pai</label><input data-domain="secretaria" type="text" value="${stu.basicos?.nomePai || ''}" onchange="getSelectedStudent().basicos.nomePai=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Telefone Principal</label><input data-domain="secretaria" type="text" value="${stu.basicos?.contato1 || ''}" onchange="getSelectedStudent().basicos.contato1=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">RG / Órgão Emissor</label><input data-domain="secretaria" type="text" value="${stu.documentos?.rg || ''}" onchange="getSelectedStudent().documentos.rg=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Cartão SUS / NIS</label><input data-domain="secretaria" type="text" value="${stu.documentos?.cartaoSus || ''}" onchange="getSelectedStudent().documentos.cartaoSus=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Bairro / Endereço</label><input data-domain="secretaria" type="text" value="${stu.endereco?.bairro || ''}" onchange="getSelectedStudent().endereco.bairro=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Turma de Matrícula</label><input data-domain="secretaria" type="text" value="${stu.matriculas?.historico?.[0]?.turma || appState.config.turma}" onchange="if(!getSelectedStudent().matriculas) getSelectedStudent().matriculas={historico:[{}]}; if(!getSelectedStudent().matriculas.historico?.[0]) getSelectedStudent().matriculas.historico=[{}]; getSelectedStudent().matriculas.historico[0].turma=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div><label class="block font-bold mb-1">Eletiva Matriculada</label><input data-domain="secretaria" type="text" value="${eletivaAtual}" onchange="if(!getSelectedStudent().eletivaMulti) getSelectedStudent().eletivaMulti={nota:0,nome:''}; getSelectedStudent().eletivaMulti.nome=this.value; if(!getSelectedStudent().diversificadas) getSelectedStudent().diversificadas={}; getSelectedStudent().diversificadas.eletivaMultisseriada=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
        <div class="md:col-span-3"><label class="block font-bold mb-1">Saúde / AEE / Observações</label><input data-domain="secretaria" type="text" value="${stu.saude?.outrasInformacoes || ''}" onchange="getSelectedStudent().saude.outrasInformacoes=this.value; marcarEditandoPendente();" class="w-full p-2 rounded border" /></div>
      </div>
    </div>
  `;
}

function renderRelatorioView() {
  const stu = getSelectedStudent();
  if (!stu) return renderStudentSelectorBar();
  const stats = computeStudentStats(stu);
  return `
    ${renderStudentSelectorBar(`<button onclick="window.print()" class="bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer">Imprimir / PDF</button>`)}
    <div id="printable-relatorio" class="bg-white rounded-2xl p-8 border max-w-4xl mx-auto space-y-5 text-xs">
      <div class="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          ${renderStudentAvatar(stu, 'w-16 h-16 text-lg')}
          <div>
            <div class="text-[11px] font-bold uppercase text-slate-500">GOVERNO DO ESTADO DO MARANHÃO • SEDUC-MA</div>
            <h2 class="text-base font-extrabold">${appState.config.escola}</h2>
            <p>GEAP — Boletim Individual de Rendimento</p>
          </div>
        </div>
        <div class="text-right">
          <div class="font-extrabold text-sm text-blue-900">${appState.config.periodo} / ${appState.config.anoLetivo}</div>
          <div class="font-bold">Turma: ${appState.config.turma}</div>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border">
        <div class="col-span-2"><strong>Estudante:</strong> ${stu.nome}</div>
        <div><strong>Situação:</strong> <span class="font-extrabold ${stats.statusNotas === 'APROVADO' ? 'text-emerald-700' : 'text-rose-700'}">${stats.statusNotas}</span></div>
        <div><strong>Média Geral:</strong> ${stats.mediaGeral.toFixed(2)}</div>
        <div><strong>Frequência:</strong> ${stats.freqPct}% (${stats.somaPeriodo} faltas)</div>
        <div><strong>Tutor(a):</strong> ${stu.tutoria?.tutor || '—'}</div>
      </div>
      <table class="w-full border-collapse border border-slate-300 text-xs">
        <thead>
          <tr class="bg-slate-100">
            <th class="border border-slate-300 py-1.5 px-3 text-left">Disciplina</th>
            <th class="border border-slate-300 py-1.5 px-2 text-center">AV1</th>
            <th class="border border-slate-300 py-1.5 px-2 text-center">REC.P</th>
            <th class="border border-slate-300 py-1.5 px-2 text-center">AV2</th>
            <th class="border border-slate-300 py-1.5 px-2 text-center">REC.P</th>
            <th class="border border-slate-300 py-1.5 px-2 text-center">AV3</th>
            <th class="border border-slate-300 py-1.5 px-2 text-center">REC.P</th>
            <th class="border border-slate-300 py-1.5 px-2 text-center font-bold">Média</th>
          </tr>
        </thead>
        <tbody>
          ${ALL_SUBJECTS.map(sub => {
            const n = stu.notas[sub.key];
            const m = stats.mediasMap[sub.key];
            return `
              <tr>
                <td class="border border-slate-300 py-1 px-3">${sub.label}</td>
                <td class="border border-slate-300 py-1 px-2 text-center">${n.av1 ?? 0}</td>
                <td class="border border-slate-300 py-1 px-2 text-center">${n.rec ?? 0}</td>
                <td class="border border-slate-300 py-1 px-2 text-center">${n.av2 ?? 0}</td>
                <td class="border border-slate-300 py-1 px-2 text-center">${n.rec2 ?? 0}</td>
                <td class="border border-slate-300 py-1 px-2 text-center">${sub.evals === 3 ? (n.av3 ?? 0) : '—'}</td>
                <td class="border border-slate-300 py-1 px-2 text-center">${sub.evals === 3 ? (n.rec3 ?? 0) : '—'}</td>
                <td class="border border-slate-300 py-1 px-2 text-center font-bold ${m >= 6 ? 'text-emerald-700' : 'text-rose-700'}">${m.toFixed(2)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function applyEditLock() {
  const container = document.getElementById('view-container');
  if (!container) return;

  const perms = getPerms();
  const discPermitidas = new Set(perms.disciplinas_editaveis || []);

  container.querySelectorAll('input, select, textarea').forEach(el => {
    const isFilterOrSelector = el.closest('.no-print') || el.placeholder?.includes('Buscar') || el.id === 'status-filter';
    if (isFilterOrSelector) return;

    let podeEditar = false;
    if (isEditing && !perms.eh_aluno) {
      if (perms.acesso_total) {
        podeEditar = true;
      } else {
        const subKey = el.dataset.subject;
        const domain = el.dataset.domain;
        const isTutorando = el.dataset.tutorando === '1';

        if (subKey && discPermitidas.has(subKey)) podeEditar = true;
        if ((domain === 'secretaria' || domain === 'visitas') && perms.pode_editar_secretaria) podeEditar = true;
        if ((domain === 'tutoria' || domain === 'visitas') && perms.eh_tutor && isTutorando) podeEditar = true;
      }
    }

    el.disabled = !podeEditar;
    el.classList.toggle('bg-slate-100', !podeEditar);
    el.classList.toggle('text-slate-500', !podeEditar);
    el.classList.toggle('cursor-not-allowed', !podeEditar);
  });

  container.querySelectorAll('button[onclick^="toggleFaltaDia"]').forEach(btn => {
    const pode = isEditing && (perms.acesso_total || perms.pode_editar_secretaria);
    btn.disabled = !pode;
    btn.classList.toggle('opacity-80', !pode);
    btn.classList.toggle('cursor-not-allowed', !pode);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderEditControls();
  const anoInicial = typeof getSelectedAno === 'function' ? getSelectedAno() : '2026';
  const turmaInicial = document.getElementById('select-turma')?.value || '100';
  const periodoInicial = document.getElementById('select-periodo')?.value || '1º PERÍODO';
  loadStateFromServer(turmaInicial, periodoInicial, anoInicial);
});
