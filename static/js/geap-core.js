// ============================================================================
// GEAP - MÓDULO 1: CONSTANTES, CÁLCULOS, PERMISSÕES E SINCRONIZAÇÃO DJANGO
// ============================================================================
const ALL_SUBJECTS = [
  { key: 'PORTUGUES', label: 'PORTUGUÊS', short: 'PORT', evals: 3 },
  { key: 'MATEMATICA', label: 'MATEMÁTICA', short: 'MAT', evals: 3 },
  { key: 'ARTE', label: 'ARTE', short: 'ARTE', evals: 2 },
  { key: 'INGLES', label: 'INGLÊS', short: 'ING', evals: 2 },
  { key: 'ESPANHOL', label: 'ESPANHOL', short: 'ESP', evals: 2 },
  { key: 'ED_FISICA', label: 'EDUCAÇÃO FÍSICA', short: 'ED.FÍS', evals: 2 },
  { key: 'FISICA', label: 'FÍSICA', short: 'FÍS', evals: 2 },
  { key: 'QUIMICA', label: 'QUÍMICA', short: 'QUÍ', evals: 2 },
  { key: 'BIOLOGIA', label: 'BIOLOGIA', short: 'BIO', evals: 2 },
  { key: 'GEOGRAFIA', label: 'GEOGRAFIA', short: 'GEO', evals: 2 },
  { key: 'HISTORIA', label: 'HISTÓRIA', short: 'HIST', evals: 2 },
  { key: 'SOCIOLOGIA', label: 'SOCIOLOGIA', short: 'SOC', evals: 2 },
  { key: 'FILOSOFIA', label: 'FILOSOFIA', short: 'FIL', evals: 2 },
  { key: 'LET_PORT', label: 'LETRAMENTO EM PORTUGUÊS', short: 'LET.PORT', evals: 2 },
  { key: 'LET_MAT', label: 'LETRAMENTO EM MATEMÁTICA', short: 'LET.MAT', evals: 2 },
  { key: 'ED_DIGITAL', label: 'EDUCAÇÃO DIGITAL', short: 'ED.DIG', evals: 2 },
  { key: 'ED_FINANCEIRA', label: 'EDUCAÇÃO FINANCEIRA', short: 'ED.FIN', evals: 2 },
  { key: 'EMPREENDEDORISMO', label: 'EMPREENDEDORISMO', short: 'EMPR', evals: 2 },
  { key: 'CRIATIVIDADE', label: 'CRIATIVIDADE E INOVAÇÃO', short: 'CRIAT', evals: 2 }
];

const TURMAS_HORARIO = [
  '100', '101', '102', '103',
  '200 - INT', '200 - LOG', '200 - MSI',
  '300 - MSI', '300 - LOG', '300 - INT'
];

const DIAS_HORARIO = [
  { code: 'SEGUNDA', label: 'Segunda-feira' },
  { code: 'TERCA', label: 'Terça-feira' },
  { code: 'QUARTA', label: 'Quarta-feira' },
  { code: 'QUINTA', label: 'Quinta-feira' },
  { code: 'SEXTA', label: 'Sexta-feira' }
];

const FAIXAS_GRADE = [
  { code: 'AULA_1', tipo: 'AULA', label: '1ª Aula', horario: '07:30–08:20' },
  { code: 'AULA_2', tipo: 'AULA', label: '2ª Aula', horario: '08:20–09:10' },
  { code: 'INT_1',  tipo: 'INTERVALO', label: 'Intervalo / Lanche', horario: '09:10–09:30' },
  { code: 'AULA_3', tipo: 'AULA', label: '3ª Aula', horario: '09:30–10:20' },
  { code: 'AULA_4', tipo: 'AULA', label: '4ª Aula', horario: '10:20–11:10' },
  { code: 'AULA_5', tipo: 'AULA', label: '5ª Aula', horario: '11:10–12:00' },
  { code: 'ALMOCO', tipo: 'ALMOCO', label: 'Almoço', horario: '12:00–13:20' },
  { code: 'AULA_6', tipo: 'AULA', label: '6ª Aula', horario: '13:20–14:10' },
  { code: 'AULA_7', tipo: 'AULA', label: '7ª Aula', horario: '14:10–15:00' },
  { code: 'INT_2',  tipo: 'INTERVALO', label: 'Intervalo / Lanche', horario: '15:00–15:20' },
  { code: 'AULA_8', tipo: 'AULA', label: '8ª Aula', horario: '15:20–16:10' },
  { code: 'AULA_9', tipo: 'AULA', label: '9ª Aula', horario: '16:10–17:00' }
];

let appState = buildEmptyState('100', '1º PERÍODO', '2026');
let consolidadoAnualCache = null;
let dashboardOperacionalCache = null;
let gradeHorarioState = { ano: '2026', semana: 'GRADE PADRÃO', grade: { celulas: {} }, choques: [] };
let isEditing = false;
let backupStateJson = null;

function normStr(val) {
  if (!val) return '';
  return String(val).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
}

function getSelectedAno() {
  return document.getElementById('select-ano')?.value || appState?.config?.anoLetivo || '2026';
}

function getPerms() {
  return window.USER_PERMISSIONS || {
    papel: 'VISITANTE',
    acesso_total: false,
    pode_importar: false,
    pode_gerenciar_alunos: false,
    pode_editar_secretaria: false,
    pode_editar_conselho: false,
    pode_editar_horario: false,
    disciplinas_editaveis: [],
    eh_tutor: false,
    tutorandos_norm: [],
    eh_aluno: false
  };
}

function buildEmptyState(turma = '100', periodo = '1º PERÍODO', anoLetivo = '2026') {
  const defaultTab = getPerms().eh_aluno ? 'relatorio' : 'dashboard';
  return {
    config: {
      escola: '21016283 - CENTRO EDUCA MAIS PADRE JOSÉ BRÁULIO SOUSA AYRES',
      regional: 'SÃO LUÍS',
      cidade: 'SÃO LUÍS',
      turno: 'INTEGRAL',
      anoLetivo,
      periodo,
      turma,
      aprovacaoOutrasTurmas: {}
    },
    students: [],
    ui: { activeTab: defaultTab, selectedStudentId: null, searchQuery: '', statusFilter: 'TODOS' }
  };
}

function createEmptyStudent(name = 'NOVO ESTUDANTE') {
  const notas = {};
  ALL_SUBJECTS.forEach(sub => {
    notas[sub.key] = sub.evals === 3
      ? { av1: 0, rec: 0, av2: 0, rec2: 0, av3: 0, rec3: 0 }
      : { av1: 0, rec: 0, av2: 0, rec2: 0 };
  });
  return {
    id: 'stu_' + Math.random().toString(36).substring(2, 10),
    nome: String(name).trim().toUpperCase(),
    foto: { linkImagem: '', linkOriginalDrive: '' },
    notas,
    eletivaMulti: { nota: 0, nome: '' },
    conselho: { status: '', anotacoes: '' },
    protagonismo: {
      participacao: 'BOM', comportamento: 'BOM', devolutiva: 'BOM', observacoes: '',
      registros: Array.from({ length: 6 }, () => ({ data: '', horario: '', motivo: '', deliberacao: '' }))
    },
    tutoria: {
      observacoes: '', sonho: '', tutor: '',
      registros: Array.from({ length: 5 }, () => ({ data: '', tipo: '', registro: '' }))
    },
    diversificadas: {
      estudoOrientado: '', projetoVida: '', eletivaMultisseriada: '',
      clube: { nome: '', conceito: '', funcao: '' },
      pesquisa: { nome: '', conceito: '', linha: '' }
    },
    avDiagnostica: {
      entrada: { ano: '2026', entrada: '', port: 0, mat: 0 },
      seama1: { ano: '2026', nota: 0 },
      processual: { ano: '2026', prt1606: 0, mtm2306: 0 },
      seama2: { prt1706: 0, mtm1806: 0 },
      saida: { ano: '2026', saida: '', port: 0, mat: 0 }
    },
    faltas: {
      observacao: '', periodoAnterior: 0, dias: Array(49).fill(0),
      acompanhamento: Array.from({ length: 10 }, () => ({ data: '', justificativa: '', informadoPor: '', contatoEscola: '' }))
    },
    saidas: { registros: Array.from({ length: 6 }, () => ({ data: '', horario: '', motivo: '', liberadoPor: '', servidora: '' })) },
    visitas: {
      registros: Array.from({ length: 4 }, () => ({ mes: '', data: '', nome: '', parentesco: '', motivo: '' })),
      plantaoPedagogico: ''
    },
    basicos: { cpf: '', matriculaSiaep: '', dataNascimento: '', sexo: '', raca: '', nomeMae: '', nomePai: '', contato1: '', pertence1: '', email: '' },
    documentos: { rg: '', orgaoEmissor: '', uf: 'MA', cartaoSus: '', nisResponsavel: '' },
    endereco: { bairro: '', municipio: 'SÃO LUÍS', estado: 'MA', meioTransporte: '' },
    matriculas: {
      matriculaSiaep: '',
      historico: [{ data: '', anoLetivo: '2026', serie: '1ª SÉRIE', turma: '100', modalidade: 'INTEGRAL', responsavel: '' }]
    },
    saude: { necessidadeEspecial: 'NÃO', deficiencia: '', outrasInformacoes: '' }
  };
}

function ensureStudentSchema(stu) {
  if (!stu.foto) stu.foto = { linkImagem: '', linkOriginalDrive: '' };
  if (!stu.basicos) stu.basicos = {};
  if (!stu.matriculas) stu.matriculas = { matriculaSiaep: '', historico: [] };
  ALL_SUBJECTS.forEach(sub => {
    if (!stu.notas) stu.notas = {};
    if (!stu.notas[sub.key]) {
      stu.notas[sub.key] = sub.evals === 3
        ? { av1: 0, rec: 0, av2: 0, rec2: 0, av3: 0, rec3: 0 }
        : { av1: 0, rec: 0, av2: 0, rec2: 0 };
    } else {
      if (stu.notas[sub.key].rec2 === undefined) stu.notas[sub.key].rec2 = 0;
      if (sub.evals === 3 && stu.notas[sub.key].rec3 === undefined) stu.notas[sub.key].rec3 = 0;
    }
  });
  return stu;
}

function resolvePhotoUrl(stu, size = 'w300') {
  const direct = (stu?.foto?.linkImagem || '').trim();
  const drive = (stu?.foto?.linkOriginalDrive || '').trim();
  const raw = direct || drive;
  if (!raw) return '';
  if (raw.startsWith('/media/') || raw.startsWith('data:image')) return raw;
  const match = raw.match(/\/d\/([a-zA-Z0-9_-]+)/) || raw.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/thumbnail?id=${match[1]}&sz=${size}`;
  }
  return raw;
}

function renderStudentAvatar(stu, sizeClass = 'w-10 h-10 text-xs') {
  const url = resolvePhotoUrl(stu, 'w300');
  const initials = (stu?.nome || 'AL').split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('');
  if (url) {
    return `
      <div onclick="openPhotoZoom('${stu.id}'); event.stopPropagation();"
        title="Clique para ampliar a foto de ${stu.nome}"
        class="${sizeClass} rounded-full overflow-hidden bg-slate-200 border border-slate-300 shrink-0 flex items-center justify-center font-bold text-slate-600 cursor-zoom-in hover:ring-2 hover:ring-blue-500 transition">
        <img src="${url}" alt="${stu.nome}" class="w-full h-full object-cover"
          onerror="this.style.display='none'; this.parentElement.textContent='${initials}';" />
      </div>
    `;
  }
  return `
    <div class="${sizeClass} rounded-full bg-blue-100 text-blue-800 border border-blue-200 shrink-0 flex items-center justify-center font-extrabold">
      ${initials}
    </div>
  `;
}

function calcSubjectMedia(subKey, n) {
  if (!n) return 0;
  const b1 = Math.max(parseFloat(n.av1) || 0, parseFloat(n.rec) || 0);
  const b2 = Math.max(parseFloat(n.av2) || 0, parseFloat(n.rec2) || 0);
  if (subKey === 'PORTUGUES' || subKey === 'MATEMATICA') {
    const b3 = Math.max(parseFloat(n.av3) || 0, parseFloat(n.rec3) || 0);
    return Number(((b1 + b2 + b3) / 3).toFixed(2));
  }
  return Number(((b1 + b2) / 2).toFixed(2));
}

function computeStudentStats(stu) {
  ensureStudentSchema(stu);
  let sum = 0, abaixoDe6 = 0;
  const mediasMap = {};
  ALL_SUBJECTS.forEach(sub => {
    const m = calcSubjectMedia(sub.key, stu.notas[sub.key]);
    mediasMap[sub.key] = m;
    sum += m;
    if (m < 6) abaixoDe6++;
  });
  const mediaGeral = Number((sum / ALL_SUBJECTS.length).toFixed(2));
  const isAC = (stu.conselho?.status || '').trim().toUpperCase() === 'AC';
  const statusNotas = ((mediaGeral >= 6 && abaixoDe6 < 5) || isAC) ? 'APROVADO' : 'REPROVADO';

  const somaPeriodo = (stu.faltas?.dias || []).reduce((acc, v) => acc + (Number(v) ? 1 : 0), 0);
  const freqPct = Number((((49 - somaPeriodo) / 49) * 100).toFixed(1));
  const statusFaltas = freqPct < 75 ? 'FALTOSO' : freqPct < 80 ? 'INFREQUENTE' : 'FREQUENTE';
  const totalOcorrencias = (stu.protagonismo?.registros || []).filter(r => r.data || r.motivo).length;

  return { mediasMap, mediaGeral, abaixoDe6, statusNotas, somaPeriodo, freqPct, statusFaltas, totalOcorrencias };
}

function getCsrfToken() {
  return document.getElementById('csrf-token-value')?.value || '';
}

function updateSaveIndicator(texto) {
  const ind = document.getElementById('autosave-indicator');
  if (ind) {
    ind.innerHTML = `<i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i> ${texto}`;
    if (window.lucide) lucide.createIcons();
  }
}

function renderEditControls() {
  const box = document.getElementById('edit-controls');
  if (!box) return;
  const perms = getPerms();
  const podeAlgo = perms.acesso_total || perms.pode_editar_secretaria || perms.pode_editar_horario || (perms.disciplinas_editaveis?.length > 0) || perms.eh_tutor;

  if (!podeAlgo || perms.eh_aluno) {
    box.innerHTML = `<span class="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-[11px] font-semibold border border-slate-700">Somente Leitura</span>`;
    return;
  }

  if (!isEditing) {
    box.innerHTML = `
      <button onclick="enableEditMode()" class="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-xs cursor-pointer">
        <i data-lucide="lock-open" class="w-3.5 h-3.5"></i> Habilitar Edição
      </button>
    `;
  } else {
    box.innerHTML = `
      <button onclick="commitEditChanges()" class="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-xs cursor-pointer">
        <i data-lucide="save" class="w-3.5 h-3.5"></i> Salvar Alterações
      </button>
      <button onclick="cancelEditMode()" class="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer">
        Cancelar
      </button>
    `;
  }
  if (window.lucide) lucide.createIcons();
}

function enableEditMode() {
  backupStateJson = JSON.stringify(appState);
  isEditing = true;
  renderEditControls();
  renderCurrentTab();
  updateSaveIndicator('Editando (não salvo)');
  showToast('Modo de edição liberado conforme seu perfil.', 'info');
}

function cancelEditMode() {
  if (backupStateJson) {
    const activeTab = appState.ui.activeTab;
    const selectedId = appState.ui.selectedStudentId;
    appState = JSON.parse(backupStateJson);
    appState.ui.activeTab = activeTab;
    appState.ui.selectedStudentId = selectedId;
  }
  isEditing = false;
  backupStateJson = null;
  renderEditControls();
  renderCurrentTab();
  updateSaveIndicator('Modo Leitura');
  showToast('Alterações descartadas.', 'info');
}

async function commitEditChanges() {
  if (appState.ui.activeTab === 'horario') {
    await salvarGradeHorario();
    return;
  }

  updateSaveIndicator('Salvando no banco...');
  try {
    const res = await fetch('/api/estado/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrfToken() },
      body: JSON.stringify(appState)
    });
    const data = await res.json();
    if (res.ok && data.status === 'ok') {
      if (data.dados) {
        const uiBackup = { ...appState.ui };
        appState = data.dados;
        appState.ui = uiBackup;
      }
      isEditing = false;
      backupStateJson = null;
      consolidadoAnualCache = null;
      dashboardOperacionalCache = null;
      renderEditControls();
      renderCurrentTab();
      updateSaveIndicator(`Salvo (${data.atualizado_em})`);
      showToast('Alterações salvas com sucesso!');
    } else {
      showToast(data.mensagem || 'Erro ao salvar alterações.', 'error');
    }
  } catch (e) {
    showToast('Falha de conexão ao salvar.', 'error');
  }
}

function saveState(forceImmediate = false) {
  if (forceImmediate) commitEditChanges();
}

async function loadStateFromServer(turma = '100', periodo = '1º PERÍODO', ano = getSelectedAno()) {
  const perms = getPerms();
  const defaultTab = perms.eh_aluno ? 'relatorio' : 'dashboard';
  const currentUi = appState && appState.ui
    ? { ...appState.ui }
    : { activeTab: defaultTab, selectedStudentId: null, searchQuery: '', statusFilter: 'TODOS' };

  if (perms.eh_aluno && ['dashboard', 'notas', 'conselho', 'diagnostica', 'saidas_visitas', 'tutorandos', 'horario'].includes(currentUi.activeTab)) {
    currentUi.activeTab = 'relatorio';
  }

  try {
    const url = `/api/estado/?turma=${encodeURIComponent(turma)}&periodo=${encodeURIComponent(periodo)}&ano=${encodeURIComponent(ano)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (json.encontrado && json.dados && Array.isArray(json.dados.students)) {
        appState = json.dados;
        if (!appState.config) appState.config = {};
        appState.students.forEach(ensureStudentSchema);
        appState.config.turma = turma;
        appState.config.periodo = periodo;
        appState.config.anoLetivo = ano;
        appState.ui = {
          activeTab: defaultTab,
          selectedStudentId: null,
          searchQuery: '',
          statusFilter: 'TODOS',
          ...(appState.ui || {}),
          ...currentUi
        };
        if (!appState.students.find(s => s.id === appState.ui.selectedStudentId)) {
          appState.ui.selectedStudentId = appState.students[0]?.id || null;
        }
        isEditing = false;
        backupStateJson = null;
        renderEditControls();
        syncContextSelectors();
        renderCurrentTab();
        updateSaveIndicator(`Modo Leitura (${json.atualizado_em})`);
        return;
      }
    }
  } catch (e) {
    console.warn('Falha ao buscar estado no servidor:', e);
  }

  appState = buildEmptyState(turma, periodo, ano);
  appState.ui = { ...appState.ui, ...currentUi };
  isEditing = false;
  backupStateJson = null;
  renderEditControls();
  syncContextSelectors();
  renderCurrentTab();
  updateSaveIndicator('Sem registro no banco');
}

async function fetchDashboardOperacional(ano = getSelectedAno(), periodo = appState.config.periodo, semana = gradeHorarioState.semana || 'GRADE PADRÃO') {
  try {
    const url = `/api/dashboard-operacional/?ano=${encodeURIComponent(ano)}&periodo=${encodeURIComponent(periodo)}&semana=${encodeURIComponent(semana)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (json.status === 'ok') {
        dashboardOperacionalCache = json;
        return json;
      }
    }
  } catch (e) {
    console.warn('Erro ao buscar dashboard operacional:', e);
  }
  return null;
}

async function fetchGradeHorario(ano = getSelectedAno(), semana = gradeHorarioState.semana || 'GRADE PADRÃO') {
  try {
    const url = `/api/horario/?ano=${encodeURIComponent(ano)}&semana=${encodeURIComponent(semana)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (json.status === 'ok') {
        gradeHorarioState = {
          ano: json.ano,
          semana: json.semana,
          grade: json.grade || { celulas: {} },
          choques: json.choques || [],
        };
        return gradeHorarioState;
      }
    }
  } catch (e) {
    console.warn('Erro ao buscar grade de horário:', e);
  }
  return gradeHorarioState;
}

async function salvarGradeHorario() {
  const ano = getSelectedAno();
  const semana = gradeHorarioState.semana || 'GRADE PADRÃO';
  updateSaveIndicator('Salvando grade de horários...');
  try {
    const res = await fetch('/api/horario/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrfToken() },
      body: JSON.stringify({
        ano,
        semana,
        grade: gradeHorarioState.grade,
      })
    });
    const json = await res.json();
    if (res.ok && json.status === 'ok') {
      gradeHorarioState.choques = json.choques || [];
      dashboardOperacionalCache = null;
      isEditing = false;
      renderEditControls();
      renderCurrentTab();
      updateSaveIndicator(`Grade salva (${json.atualizado_em})`);
      if (gradeHorarioState.choques.length > 0) {
        showToast(`Grade salva com ${gradeHorarioState.choques.length} choque(s) de horário sinalizado(s).`, 'error');
      } else {
        showToast('Grade de horários salva sem choques!');
      }
    } else {
      showToast(json.mensagem || 'Erro ao salvar grade.', 'error');
    }
  } catch (e) {
    showToast('Falha de conexão ao salvar grade.', 'error');
  }
}

async function fetchConsolidadoAnual(turma, ano = getSelectedAno()) {
  try {
    const res = await fetch(`/api/consolidado-anual/?turma=${encodeURIComponent(turma)}&ano=${encodeURIComponent(ano)}`);
    if (res.ok) {
      const json = await res.json();
      if (json.status === 'ok') {
        consolidadoAnualCache = json.consolidado;
        return consolidadoAnualCache;
      }
    }
  } catch (e) {
    console.warn('Erro ao buscar consolidado anual:', e);
  }
  return null;
}

async function handleImportXLSX(event) {
  const file = event.target.files[0];
  if (!file) return;

  const currentUi = { ...appState.ui };
  const anoAtual = getSelectedAno();
  const turmaAtual = document.getElementById('select-turma')?.value || appState.config.turma;
  const periodoAtual = document.getElementById('select-periodo')?.value || appState.config.periodo;

  const formData = new FormData();
  formData.append('arquivo', file);
  formData.append('ano', anoAtual);
  formData.append('turma', turmaAtual);
  formData.append('periodo', periodoAtual);

  updateSaveIndicator('Importando planilha via Python...');
  try {
    const res = await fetch('/api/importar-xlsx/', {
      method: 'POST',
      headers: { 'X-CSRFToken': getCsrfToken() },
      body: formData
    });
    const json = await res.json();
    if (!res.ok || json.status !== 'ok') {
      showToast(json.mensagem || 'Erro ao importar planilha.', 'error');
      return;
    }
    appState = json.dados;
    appState.students.forEach(ensureStudentSchema);
    appState.ui = { ...appState.ui, ...currentUi };
    if (!appState.students.find(s => s.id === appState.ui.selectedStudentId)) {
      appState.ui.selectedStudentId = appState.students[0]?.id || null;
    }
    isEditing = false;
    consolidadoAnualCache = null;
    dashboardOperacionalCache = null;
    renderEditControls();
    syncContextSelectors();
    renderCurrentTab();
    updateSaveIndicator(`Importado (${json.atualizado_em})`);
    showToast(`${json.total_estudantes} estudantes importados para ${json.periodo} — Turma ${json.turma} (${json.ano})!`);
  } catch (err) {
    showToast('Falha de comunicação ao importar XLSX.', 'error');
  } finally {
    event.target.value = '';
  }
}

async function handleUploadStudentPhoto(event, stuId) {
  const file = event.target.files[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('foto', file);

  try {
    const res = await fetch('/api/upload-foto/', {
      method: 'POST',
      headers: { 'X-CSRFToken': getCsrfToken() },
      body: formData
    });
    const json = await res.json();
    if (res.ok && json.status === 'ok') {
      const stu = appState.students.find(s => s.id === stuId);
      if (stu) {
        stu.foto.linkImagem = json.url;
        renderCurrentTab();
        showToast('Foto carregada! Clique em "Salvar Alterações" no topo para confirmar.', 'info');
      }
    } else {
      showToast(json.mensagem || 'Erro ao enviar foto.', 'error');
    }
  } catch (e) {
    showToast('Erro de conexão ao enviar foto.', 'error');
  }
}

function exportToXLSX() {
  if (typeof XLSX === 'undefined') return showToast('Biblioteca XLSX indisponível.', 'error');
  const wb = XLSX.utils.book_new();
  const notasHeader = [
    'ESTUDANTE',
    ...ALL_SUBJECTS.flatMap(s => s.evals === 3
      ? [`${s.short}_AV1`, `${s.short}_REC1`, `${s.short}_AV2`, `${s.short}_REC2`, `${s.short}_AV3`, `${s.short}_REC3`, `${s.short}_MED`]
      : [`${s.short}_AV1`, `${s.short}_REC1`, `${s.short}_AV2`, `${s.short}_REC2`, `${s.short}_MED`]),
    'MEDIA_GERAL', 'SITUACAO'
  ];
  const notasRows = appState.students.map(stu => {
    const st = computeStudentStats(stu);
    return [
      stu.nome,
      ...ALL_SUBJECTS.flatMap(s => {
        const n = stu.notas[s.key];
        return s.evals === 3
          ? [n.av1, n.rec, n.av2, n.rec2 ?? 0, n.av3, n.rec3 ?? 0, st.mediasMap[s.key]]
          : [n.av1, n.rec, n.av2, n.rec2 ?? 0, st.mediasMap[s.key]];
      }),
      st.mediaGeral, st.statusNotas
    ];
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([notasHeader, ...notasRows]), 'NOTAS');
  XLSX.writeFile(wb, `GEAP_Turma_${appState.config.turma}_${appState.config.periodo.replace(/\s+/g, '_')}.xlsx`);
  showToast('Planilha exportada com sucesso!');
}
