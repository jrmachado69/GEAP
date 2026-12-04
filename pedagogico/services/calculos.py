import unicodedata

TURMAS_OFICIAIS = [
    '100', '101', '102', '103',
    '200 - INT', '200 - LOG', '200 - MSI',
    '300 - MSI', '300 - LOG', '300 - INT',
]

DIAS_SEMANA = ['SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA']
DIAS_SEMANA_LABELS = {
    'SEGUNDA': 'Segunda-feira',
    'TERCA': 'Terça-feira',
    'QUARTA': 'Quarta-feira',
    'QUINTA': 'Quinta-feira',
    'SEXTA': 'Sexta-feira',
}

FAIXAS_HORARIO = [
    {'code': 'AULA_1', 'tipo': 'AULA', 'label': '1ª Aula', 'inicio': '07:30', 'fim': '08:20'},
    {'code': 'AULA_2', 'tipo': 'AULA', 'label': '2ª Aula', 'inicio': '08:20', 'fim': '09:10'},
    {'code': 'INT_1',  'tipo': 'INTERVALO', 'label': 'Intervalo / Lanche', 'inicio': '09:10', 'fim': '09:30'},
    {'code': 'AULA_3', 'tipo': 'AULA', 'label': '3ª Aula', 'inicio': '09:30', 'fim': '10:20'},
    {'code': 'AULA_4', 'tipo': 'AULA', 'label': '4ª Aula', 'inicio': '10:20', 'fim': '11:10'},
    {'code': 'AULA_5', 'tipo': 'AULA', 'label': '5ª Aula', 'inicio': '11:10', 'fim': '12:00'},
    {'code': 'ALMOCO', 'tipo': 'ALMOCO', 'label': 'Almoço', 'inicio': '12:00', 'fim': '13:20'},
    {'code': 'AULA_6', 'tipo': 'AULA', 'label': '6ª Aula', 'inicio': '13:20', 'fim': '14:10'},
    {'code': 'AULA_7', 'tipo': 'AULA', 'label': '7ª Aula', 'inicio': '14:10', 'fim': '15:00'},
    {'code': 'INT_2',  'tipo': 'INTERVALO', 'label': 'Intervalo / Lanche', 'inicio': '15:00', 'fim': '15:20'},
    {'code': 'AULA_8', 'tipo': 'AULA', 'label': '8ª Aula', 'inicio': '15:20', 'fim': '16:10'},
    {'code': 'AULA_9', 'tipo': 'AULA', 'label': '9ª Aula', 'inicio': '16:10', 'fim': '17:00'},
]

SUBJECTS_3_EVAL = [
    {'key': 'PORTUGUES', 'label': 'PORTUGUÊS', 'short': 'PORT', 'evals': 3, 'area': 'LINGUAGENS'},
    {'key': 'MATEMATICA', 'label': 'MATEMÁTICA', 'short': 'MAT', 'evals': 3, 'area': 'MATEMATICA'},
]

SUBJECTS_2_EVAL = [
    {'key': 'ARTE', 'label': 'ARTE', 'short': 'ARTE', 'evals': 2, 'area': 'LINGUAGENS'},
    {'key': 'INGLES', 'label': 'INGLÊS', 'short': 'ING', 'evals': 2, 'area': 'LINGUAGENS'},
    {'key': 'ESPANHOL', 'label': 'ESPANHOL', 'short': 'ESP', 'evals': 2, 'area': 'LINGUAGENS'},
    {'key': 'ED_FISICA', 'label': 'EDUCAÇÃO FÍSICA', 'short': 'ED.FÍS', 'evals': 2, 'area': 'LINGUAGENS'},
    {'key': 'FISICA', 'label': 'FÍSICA', 'short': 'FÍS', 'evals': 2, 'area': 'NATUREZA'},
    {'key': 'QUIMICA', 'label': 'QUÍMICA', 'short': 'QUÍ', 'evals': 2, 'area': 'NATUREZA'},
    {'key': 'BIOLOGIA', 'label': 'BIOLOGIA', 'short': 'BIO', 'evals': 2, 'area': 'NATUREZA'},
    {'key': 'GEOGRAFIA', 'label': 'GEOGRAFIA', 'short': 'GEO', 'evals': 2, 'area': 'HUMANAS'},
    {'key': 'HISTORIA', 'label': 'HISTÓRIA', 'short': 'HIST', 'evals': 2, 'area': 'HUMANAS'},
    {'key': 'SOCIOLOGIA', 'label': 'SOCIOLOGIA', 'short': 'SOC', 'evals': 2, 'area': 'HUMANAS'},
    {'key': 'FILOSOFIA', 'label': 'FILOSOFIA', 'short': 'FIL', 'evals': 2, 'area': 'HUMANAS'},
    {'key': 'LET_PORT', 'label': 'LETRAMENTO EM PORTUGUÊS', 'short': 'LET.PORT', 'evals': 2, 'area': 'LINGUAGENS'},
    {'key': 'LET_MAT', 'label': 'LETRAMENTO EM MATEMÁTICA', 'short': 'LET.MAT', 'evals': 2, 'area': 'MATEMATICA'},
    {'key': 'ED_DIGITAL', 'label': 'EDUCAÇÃO DIGITAL', 'short': 'ED.DIG', 'evals': 2, 'area': 'TECNICA'},
    {'key': 'ED_FINANCEIRA', 'label': 'EDUCAÇÃO FINANCEIRA', 'short': 'ED.FIN', 'evals': 2, 'area': 'TECNICA'},
    {'key': 'EMPREENDEDORISMO', 'label': 'EMPREENDEDORISMO', 'short': 'EMPR', 'evals': 2, 'area': 'TECNICA'},
    {'key': 'CRIATIVIDADE', 'label': 'CRIATIVIDADE E INOVAÇÃO', 'short': 'CRIAT', 'evals': 2, 'area': 'TECNICA'},
]

ALL_SUBJECTS = SUBJECTS_3_EVAL + SUBJECTS_2_EVAL

AREA_SUBJECTS_MAP = {
    'LINGUAGENS': ['PORTUGUES', 'ARTE', 'INGLES', 'ESPANHOL', 'ED_FISICA', 'LET_PORT'],
    'MATEMATICA': ['MATEMATICA', 'LET_MAT'],
    'NATUREZA': ['FISICA', 'QUIMICA', 'BIOLOGIA'],
    'HUMANAS': ['GEOGRAFIA', 'HISTORIA', 'SOCIOLOGIA', 'FILOSOFIA'],
    'TECNICA': ['ED_DIGITAL', 'ED_FINANCEIRA', 'EMPREENDEDORISMO', 'CRIATIVIDADE'],
}


def _norm_key(val: str) -> str:
    if not val:
        return ''
    s = unicodedata.normalize('NFD', str(val))
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return ' '.join(s.strip().upper().split())


def detectar_choques_horario(grade_json: dict) -> list:
    choques = []
    celulas = (grade_json or {}).get('celulas') or {}
    aulas_codes = [f['code'] for f in FAIXAS_HORARIO if f['tipo'] == 'AULA']

    for dia in DIAS_SEMANA:
        for aula_code in aulas_codes:
            por_prof = {}
            for turma in TURMAS_OFICIAIS:
                chave = f"{dia}__{aula_code}__{turma}"
                cel = celulas.get(chave) or {}
                prof_norm = _norm_key(cel.get('professor', ''))
                if not prof_norm:
                    continue
                por_prof.setdefault(prof_norm, []).append({
                    'turma': turma,
                    'disciplina': (cel.get('disciplina') or '').strip(),
                    'professor': (cel.get('professor') or '').strip(),
                    'conjunta': bool(cel.get('conjunta')),
                })

            for prof_norm, alocacoes in por_prof.items():
                if len(alocacoes) <= 1:
                    continue
                if all(a['conjunta'] for a in alocacoes):
                    continue
                faixa = next((f for f in FAIXAS_HORARIO if f['code'] == aula_code), {})
                choques.append({
                    'dia': dia,
                    'diaLabel': DIAS_SEMANA_LABELS.get(dia, dia),
                    'aulaCode': aula_code,
                    'aulaLabel': faixa.get('label', aula_code),
                    'horario': f"{faixa.get('inicio', '')}-{faixa.get('fim', '')}",
                    'professor': alocacoes[0]['professor'],
                    'turmas': [a['turma'] for a in alocacoes],
                    'detalhes': alocacoes,
                })

    return choques


def identificar_faixa_atual(hora_hhmm: str):
    for f in FAIXAS_HORARIO:
        if f['inicio'] <= hora_hhmm < f['fim']:
            return f
    return None


def calcular_media_disciplina(sub_key: str, nota_obj: dict) -> float:
    if not nota_obj:
        return 0.0
    av1 = float(nota_obj.get('av1') or 0)
    rec1 = float(nota_obj.get('rec') or 0)
    av2 = float(nota_obj.get('av2') or 0)
    rec2 = float(nota_obj.get('rec2') or 0)

    best_av1 = max(av1, rec1)
    best_av2 = max(av2, rec2)

    if sub_key in ('PORTUGUES', 'MATEMATICA'):
        av3 = float(nota_obj.get('av3') or 0)
        rec3 = float(nota_obj.get('rec3') or 0)
        best_av3 = max(av3, rec3)
        return round((best_av1 + best_av2 + best_av3) / 3.0, 2)

    return round((best_av1 + best_av2) / 2.0, 2)


def calcular_estatisticas_estudante(stu: dict) -> dict:
    notas = stu.get('notas', {})
    medias_map = {}
    soma_medias = 0.0
    abaixo_de_6 = 0

    for sub in ALL_SUBJECTS:
        key = sub['key']
        med = calcular_media_disciplina(key, notas.get(key, {}))
        medias_map[key] = med
        soma_medias += med
        if med < 6.0:
            abaixo_de_6 += 1

    media_geral = round(soma_medias / len(ALL_SUBJECTS), 2)
    aprovado_regular = media_geral >= 6.0 and abaixo_de_6 < 5
    conselho_status = (stu.get('conselho', {}).get('status') or '').strip().upper()
    aprovado_conselho = conselho_status == 'AC'
    status_notas = 'APROVADO' if (aprovado_regular or aprovado_conselho) else 'REPROVADO'

    dias = stu.get('faltas', {}).get('dias') or [0] * 49
    soma_periodo = sum(1 for v in dias if v)
    periodo_anterior = int(stu.get('faltas', {}).get('periodoAnterior') or 0)
    total_anual = periodo_anterior + soma_periodo
    total_aulas = 49
    freq_pct = round(((total_aulas - soma_periodo) / total_aulas) * 100.0, 1)

    if freq_pct < 75.0:
        status_faltas = 'FALTOSO'
        recomendacao_faltas = 'ALERTA CRÍTICO (<75%): Acionar Busca Ativa, família e Conselho Tutelar.'
    elif freq_pct < 80.0:
        status_faltas = 'INFREQUENTE'
        recomendacao_faltas = 'ATENÇÃO (<80%): Realizar contato preventivo com os responsáveis.'
    else:
        status_faltas = 'FREQUENTE'
        recomendacao_faltas = 'Frequência regular dentro dos parâmetros legais.'

    ocorrencias = [
        r for r in (stu.get('protagonismo', {}).get('registros') or [])
        if r.get('data') or r.get('motivo')
    ]
    total_ocorrencias = len(ocorrencias)

    return {
        'mediasMap': medias_map,
        'mediaGeral': media_geral,
        'abaixoDe6': abaixo_de_6,
        'statusNotas': status_notas,
        'somaPeriodo': soma_periodo,
        'totalAnual': total_anual,
        'freqPct': freq_pct,
        'statusFaltas': status_faltas,
        'recomendacaoFaltas': recomendacao_faltas,
        'totalOcorrencias': total_ocorrencias,
    }


def resumir_turma(students: list) -> dict:
    total = len(students)
    if total == 0:
        return {
            'total': 0,
            'aprovados': 0,
            'reprovados': 0,
            'taxaAprovacao': 0.0,
            'freqMedia': 100.0,
            'faltosos': 0,
            'totalOcorrencias': 0,
        }

    stats_list = [calcular_estatisticas_estudante(s) for s in students]
    aprovados = sum(1 for st in stats_list if st['statusNotas'] == 'APROVADO')
    reprovados = total - aprovados
    taxa_aprovacao = round((aprovados / total) * 100.0, 1)
    freq_media = round(sum(st['freqPct'] for st in stats_list) / total, 1)
    faltosos = sum(1 for st in stats_list if st['statusFaltas'] != 'FREQUENTE')
    total_ocorrencias = sum(st['totalOcorrencias'] for st in stats_list)

    return {
        'total': total,
        'aprovados': aprovados,
        'reprovados': reprovados,
        'taxaAprovacao': taxa_aprovacao,
        'freqMedia': freq_media,
        'faltosos': faltosos,
        'totalOcorrencias': total_ocorrencias,
    }


def _eh_turma_segundo_ou_terceiro_ano(turma: str) -> bool:
    t = _norm_key(turma)
    return (
        t.startswith('200')
        or t.startswith('201')
        or t.startswith('202')
        or t.startswith('300')
        or t.startswith('301')
        or t.startswith('302')
    )


def consolidar_ano_letivo(turma: str, periodos_dados: dict) -> dict:
    periodos_ordem = ['1º PERÍODO', '2º PERÍODO', '3º PERÍODO', '4º PERÍODO']
    eh_base_tecnica_elegivel = _eh_turma_segundo_ou_terceiro_ano(turma)

    estudantes_index = {}
    periodos_presentes = []

    for p_label in periodos_ordem:
        dados_p = periodos_dados.get(p_label)
        if not dados_p or not isinstance(dados_p.get('students'), list):
            continue
        periodos_presentes.append(p_label)
        for stu in dados_p['students']:
            nome_raw = (stu.get('nome') or '').strip().upper()
            chave = _norm_key(nome_raw)
            if not chave:
                continue
            if chave not in estudantes_index:
                estudantes_index[chave] = {
                    'id': stu.get('id') or f"stu_{chave[:8]}",
                    'nome': nome_raw,
                    'foto': stu.get('foto') or {'linkImagem': '', 'linkOriginalDrive': ''},
                    'tutor': (stu.get('tutoria') or {}).get('tutor') or '',
                    'sonho': (stu.get('tutoria') or {}).get('sonho') or '',
                    'responsavel': (stu.get('basicos') or {}).get('nomeMae') or '',
                    'contato': (stu.get('basicos') or {}).get('contato1') or '',
                    'conselho_final': (stu.get('conselho') or {}).get('status') or '',
                    'anotacoes_final': (stu.get('conselho') or {}).get('anotacoes') or '',
                    'faltas_por_periodo': {p: 0 for p in periodos_ordem},
                    'notas_por_periodo': {p: {} for p in periodos_ordem},
                }

            entry = estudantes_index[chave]
            if stu.get('foto') and (stu['foto'].get('linkImagem') or stu['foto'].get('linkOriginalDrive')):
                entry['foto'] = stu['foto']
            if (stu.get('tutoria') or {}).get('tutor'):
                entry['tutor'] = stu['tutoria']['tutor']
            if (stu.get('tutoria') or {}).get('sonho'):
                entry['sonho'] = stu['tutoria']['sonho']
            if (stu.get('basicos') or {}).get('nomeMae'):
                entry['responsavel'] = stu['basicos']['nomeMae']
            if (stu.get('basicos') or {}).get('contato1'):
                entry['contato'] = stu['basicos']['contato1']
            if (stu.get('conselho') or {}).get('status'):
                entry['conselho_final'] = stu['conselho']['status']
            if (stu.get('conselho') or {}).get('anotacoes'):
                entry['anotacoes_final'] = stu['conselho']['anotacoes']

            dias = (stu.get('faltas') or {}).get('dias') or [0] * 49
            entry['faltas_por_periodo'][p_label] = sum(1 for d in dias if d)

            notas_stu = stu.get('notas') or {}
            for sub in ALL_SUBJECTS:
                sk = sub['key']
                entry['notas_por_periodo'][p_label][sk] = calcular_media_disciplina(sk, notas_stu.get(sk, {}))

    resultado_alunos = []
    for chave in sorted(estudantes_index.keys()):
        entry = estudantes_index[chave]
        disciplinas_consolidadas = []
        soma_medias_finais = 0.0
        abaixo_de_6 = 0

        for sub in ALL_SUBJECTS:
            sk = sub['key']
            m1 = entry['notas_por_periodo']['1º PERÍODO'].get(sk, 0.0)
            m2 = entry['notas_por_periodo']['2º PERÍODO'].get(sk, 0.0)
            m3 = entry['notas_por_periodo']['3º PERÍODO'].get(sk, 0.0)
            m4 = entry['notas_por_periodo']['4º PERÍODO'].get(sk, 0.0)

            vals_4p = [m1, m2, m3, m4]
            sem1_ativo = (m1 > 0 or m2 > 0)
            sem2_ativo = (m3 > 0 or m4 > 0)

            regime = 'ANUAL (4P)'
            if eh_base_tecnica_elegivel and sub['area'] == 'TECNICA':
                if sem1_ativo and not sem2_ativo:
                    regime = 'BASE TÉCNICA — 1º SEMESTRE (1ºP + 2ºP)'
                    media_final = round((m1 + m2) / 2.0, 2)
                elif sem2_ativo and not sem1_ativo:
                    regime = 'BASE TÉCNICA — 2º SEMESTRE (3ºP + 4ºP)'
                    media_final = round((m3 + m4) / 2.0, 2)
                else:
                    ativos = [v for v in vals_4p if v > 0]
                    media_final = round(sum(ativos) / len(ativos), 2) if ativos else 0.0
                    regime = 'BASE TÉCNICA — ANUAL'
            else:
                ativos = [v for v in vals_4p if v > 0]
                divisor = len(periodos_presentes) if periodos_presentes else 4
                media_final = round(sum(vals_4p) / divisor, 2) if ativos else 0.0

            soma_medias_finais += media_final
            if media_final < 6.0:
                abaixo_de_6 += 1

            disciplinas_consolidadas.append({
                'key': sk,
                'label': sub['label'],
                'short': sub['short'],
                'area': sub['area'],
                'regime': regime,
                'p1': m1,
                'p2': m2,
                'p3': m3,
                'p4': m4,
                'mediaFinal': media_final,
                'aprovado': media_final >= 6.0,
            })

        media_geral_anual = round(soma_medias_finais / len(ALL_SUBJECTS), 2)
        total_faltas_ano = sum(entry['faltas_por_periodo'].values())
        total_aulas_ano = 49 * max(len(periodos_presentes), 1)
        freq_anual_pct = round(((total_aulas_ano - total_faltas_ano) / total_aulas_ano) * 100.0, 1)

        is_ac = (entry['conselho_final'] or '').strip().upper() == 'AC'
        aprovado_notas = (media_geral_anual >= 6.0 and abaixo_de_6 < 5) or is_ac
        aprovado_freq = freq_anual_pct >= 75.0 or is_ac

        if aprovado_notas and aprovado_freq:
            situacao_anual = 'APROVADO (AC)' if is_ac else 'APROVADO'
        elif not aprovado_freq:
            situacao_anual = 'REPROVADO POR FALTA'
        else:
            situacao_anual = 'REPROVADO / RECUPERAÇÃO'

        resultado_alunos.append({
            'id': entry['id'],
            'nome': entry['nome'],
            'foto': entry['foto'],
            'tutor': entry['tutor'],
            'sonho': entry['sonho'],
            'responsavel': entry['responsavel'],
            'contato': entry['contato'],
            'faltasPorPeriodo': entry['faltas_por_periodo'],
            'totalFaltasAno': total_faltas_ano,
            'freqAnualPct': freq_anual_pct,
            'mediaGeralAnual': media_geral_anual,
            'abaixoDe6': abaixo_de_6,
            'situacaoAnual': situacao_anual,
            'aprovadoAnual': aprovado_notas and aprovado_freq,
            'disciplinas': disciplinas_consolidadas,
        })

    total_alunos = len(resultado_alunos)
    aprovados_ano = sum(1 for a in resultado_alunos if a['aprovadoAnual'])
    taxa_aprovacao_anual = round((aprovados_ano / total_alunos) * 100.0, 1) if total_alunos else 0.0

    return {
        'turma': turma,
        'ehBaseTecnicaElegivel': eh_base_tecnica_elegivel,
        'periodosCarregados': periodos_presentes,
        'totalEstudantes': total_alunos,
        'aprovadosAnual': aprovados_ano,
        'reprovadosAnual': total_alunos - aprovados_ano,
        'taxaAprovacaoAnual': taxa_aprovacao_anual,
        'estudantes': resultado_alunos,
    }
