import json
import os
import uuid
from django.conf import settings
from django.shortcuts import render
from django.http import JsonResponse
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_http_methods
from django.utils import timezone
from .models import EstadoSistemaGEAP, GradeHorarioGEAP
from .services.excel_importer import importar_planilha_geap, criar_estudante_vazio
from .services.calculos import (
    ALL_SUBJECTS,
    TURMAS_OFICIAIS,
    DIAS_SEMANA,
    DIAS_SEMANA_LABELS,
    FAIXAS_HORARIO,
    resumir_turma,
    consolidar_ano_letivo,
    detectar_choques_horario,
    identificar_faixa_atual,
)
from .services.permissoes import (
    obter_permissoes_usuario,
    filtrar_dados_para_aluno,
    mesclar_alteracoes_seguras,
    norm_nome,
)


@login_required
def dashboard(request):
    perms = obter_permissoes_usuario(request.user)
    if perms['eh_aluno']:
        turmas = [perms['turma_aluno'] or '100']
    else:
        turmas = TURMAS_OFICIAIS
    periodos = ['1º PERÍODO', '2º PERÍODO', '3º PERÍODO', '4º PERÍODO']

    anos_banco = set(EstadoSistemaGEAP.objects.values_list('ano_letivo', flat=True))
    anos_base = {'2025', '2026', '2027'}
    anos = sorted(list(anos_banco | anos_base), reverse=True)

    return render(request, 'pedagogico/dashboard.html', {
        'anos': anos,
        'turmas': turmas,
        'periodos': periodos,
        'subjects': ALL_SUBJECTS,
        'perms': perms,
        'permissoes_json': json.dumps(perms),
    })


@login_required
@require_http_methods(["GET", "POST"])
def api_estado(request):
    perms = obter_permissoes_usuario(request.user)

    if request.method == "GET":
        turma = perms['turma_aluno'] if perms['eh_aluno'] else request.GET.get('turma', '100')
        periodo = request.GET.get('periodo', '1º PERÍODO')
        ano = request.GET.get('ano', '2026')
        registro = EstadoSistemaGEAP.objects.filter(
            turma=turma, periodo=periodo, ano_letivo=ano
        ).first()
        if registro and registro.dados_json:
            dados_resp = registro.dados_json
            if perms['eh_aluno']:
                dados_resp = filtrar_dados_para_aluno(dados_resp, perms)
            return JsonResponse({
                "status": "ok",
                "encontrado": True,
                "dados": dados_resp,
                "resumo": resumir_turma(dados_resp.get('students', [])),
                "atualizado_em": registro.atualizado_em.strftime("%d/%m/%Y %H:%M:%S"),
            })
        return JsonResponse({"status": "ok", "encontrado": False})

    if perms['eh_aluno']:
        return JsonResponse({"status": "erro", "mensagem": "Estudantes possuem acesso apenas de leitura."}, status=403)

    try:
        payload = json.loads(request.body.decode('utf-8'))
        config = payload.get('config', {})
        turma = config.get('turma') or request.GET.get('turma')
        periodo = config.get('periodo') or request.GET.get('periodo')
        ano = config.get('anoLetivo') or request.GET.get('ano') or '2026'

        if not turma or not periodo:
            return JsonResponse({"status": "erro", "mensagem": "Turma e período obrigatórios."}, status=400)

        registro_existente = EstadoSistemaGEAP.objects.filter(
            turma=turma, periodo=periodo, ano_letivo=ano
        ).first()

        if not perms['acesso_total']:
            if not registro_existente:
                return JsonResponse({"status": "erro", "mensagem": "Aguarde a gestão importar a turma primeiro."}, status=403)
            payload = mesclar_alteracoes_seguras(registro_existente.dados_json, payload, perms)

        registro, _ = EstadoSistemaGEAP.objects.update_or_create(
            turma=turma,
            periodo=periodo,
            ano_letivo=ano,
            defaults={
                'dados_json': payload,
                'atualizado_por': request.user,
            }
        )
        return JsonResponse({
            "status": "ok",
            "dados": payload,
            "atualizado_em": registro.atualizado_em.strftime("%H:%M:%S"),
        })
    except Exception as exc:
        return JsonResponse({"status": "erro", "mensagem": str(exc)}, status=400)


@login_required
def api_consolidado_anual(request):
    perms = obter_permissoes_usuario(request.user)
    turma = perms['turma_aluno'] if perms['eh_aluno'] else request.GET.get('turma', '100')
    ano = request.GET.get('ano', '2026')

    periodos_ordem = ['1º PERÍODO', '2º PERÍODO', '3º PERÍODO', '4º PERÍODO']
    registros = EstadoSistemaGEAP.objects.filter(turma=turma, ano_letivo=ano, periodo__in=periodos_ordem)
    periodos_dados = {reg.periodo: reg.dados_json for reg in registros if reg.dados_json}

    consolidado = consolidar_ano_letivo(turma, periodos_dados)
    if perms['eh_aluno']:
        alvo = perms.get('nome_aluno_norm', '')
        consolidado['estudantes'] = [
            e for e in consolidado.get('estudantes', [])
            if norm_nome(e.get('nome', '')) == alvo
        ]
        consolidado['totalEstudantes'] = len(consolidado['estudantes'])

    return JsonResponse({"status": "ok", "consolidado": consolidado})


@login_required
@require_http_methods(["POST"])
def api_promover_alunos(request):
    perms = obter_permissoes_usuario(request.user)
    if not (perms['acesso_total'] or perms['pode_editar_secretaria']):
        return JsonResponse({"status": "erro", "mensagem": "Apenas Gestão ou Secretaria podem matricular alunos no próximo ano."}, status=403)

    try:
        body = json.loads(request.body.decode('utf-8'))
        ano_origem = str(body.get('ano_origem', '2026')).strip()
        turma_origem = str(body.get('turma_origem', '100')).strip()
        ano_destino = str(body.get('ano_destino', '2027')).strip()
        turma_destino = str(body.get('turma_destino', '200 - INT')).strip()
        nomes_selecionados = {norm_nome(n) for n in body.get('nomes', []) if norm_nome(n)}

        if not nomes_selecionados:
            return JsonResponse({"status": "erro", "mensagem": "Nenhum estudante selecionado para matrícula."}, status=400)

        ficha_por_nome = {}
        for p in ['1º PERÍODO', '2º PERÍODO', '3º PERÍODO', '4º PERÍODO']:
            reg = EstadoSistemaGEAP.objects.filter(turma=turma_origem, periodo=p, ano_letivo=ano_origem).first()
            if reg and reg.dados_json:
                for stu in reg.dados_json.get('students', []):
                    k = norm_nome(stu.get('nome', ''))
                    if k in nomes_selecionados:
                        ficha_por_nome[k] = stu

        if not ficha_por_nome:
            return JsonResponse({"status": "erro", "mensagem": "Fichas dos estudantes não encontradas no ano de origem."}, status=404)

        reg_destino = EstadoSistemaGEAP.objects.filter(
            turma=turma_destino, periodo='1º PERÍODO', ano_letivo=ano_destino
        ).first()

        if reg_destino and reg_destino.dados_json:
            dados_destino = reg_destino.dados_json
        else:
            dados_destino = {
                'config': {
                    'escola': '21016283 - CENTRO EDUCA MAIS PADRE JOSÉ BRÁULIO SOUSA AYRES',
                    'regional': 'SÃO LUÍS',
                    'cidade': 'SÃO LUÍS',
                    'turno': 'INTEGRAL',
                    'anoLetivo': ano_destino,
                    'periodo': '1º PERÍODO',
                    'turma': turma_destino,
                    'aprovacaoOutrasTurmas': {},
                },
                'students': [],
                'ui': {'activeTab': 'dashboard'},
            }

        existentes_destino = {norm_nome(s.get('nome', '')) for s in dados_destino.get('students', [])}
        serie_destino = '3ª SÉRIE' if turma_destino.startswith('300') else ('2ª SÉRIE' if turma_destino.startswith('200') else '1ª SÉRIE')
        matriculados_count = 0

        for k, stu_orig in ficha_por_nome.items():
            if k in existentes_destino:
                continue
            novo_stu = criar_estudante_vazio(stu_orig.get('nome', ''))
            novo_stu['foto'] = stu_orig.get('foto') or {'linkImagem': '', 'linkOriginalDrive': ''}
            novo_stu['basicos'] = stu_orig.get('basicos') or novo_stu['basicos']
            novo_stu['documentos'] = stu_orig.get('documentos') or novo_stu['documentos']
            novo_stu['endereco'] = stu_orig.get('endereco') or novo_stu['endereco']
            novo_stu['saude'] = stu_orig.get('saude') or novo_stu['saude']
            novo_stu['tutoria']['tutor'] = (stu_orig.get('tutoria') or {}).get('tutor', '')
            novo_stu['tutoria']['sonho'] = (stu_orig.get('tutoria') or {}).get('sonho', '')

            hist_anterior = list((stu_orig.get('matriculas') or {}).get('historico') or [])
            hist_anterior.insert(0, {
                'data': '',
                'anoLetivo': ano_destino,
                'serie': serie_destino,
                'turma': turma_destino,
                'modalidade': 'INTEGRAL',
                'responsavel': request.user.username,
            })
            novo_stu['matriculas'] = {
                'matriculaSiaep': (stu_orig.get('matriculas') or {}).get('matriculaSiaep', ''),
                'historico': hist_anterior[:4],
                'pendencias': '',
            }
            dados_destino['students'].append(novo_stu)
            matriculados_count += 1

        dados_destino['students'].sort(key=lambda x: x.get('nome', ''))

        EstadoSistemaGEAP.objects.update_or_create(
            turma=turma_destino,
            periodo='1º PERÍODO',
            ano_letivo=ano_destino,
            defaults={'dados_json': dados_destino, 'atualizado_por': request.user},
        )

        return JsonResponse({
            "status": "ok",
            "matriculados": matriculados_count,
            "ano_destino": ano_destino,
            "turma_destino": turma_destino,
        })
    except Exception as exc:
        return JsonResponse({"status": "erro", "mensagem": str(exc)}, status=400)


@login_required
@require_http_methods(["GET", "POST"])
def api_horario(request):
    perms = obter_permissoes_usuario(request.user)
    ano = request.GET.get('ano', '2026')
    semana = request.GET.get('semana', 'GRADE PADRÃO')

    if request.method == "GET":
        registro = GradeHorarioGEAP.objects.filter(ano_letivo=ano, semana_label=semana).first()
        grade_json = registro.grade_json if (registro and registro.grade_json) else {'celulas': {}}
        choques = detectar_choques_horario(grade_json)
        return JsonResponse({
            "status": "ok",
            "ano": ano,
            "semana": semana,
            "grade": grade_json,
            "choques": choques,
            "turmas": TURMAS_OFICIAIS,
            "dias": DIAS_SEMANA,
            "diasLabels": DIAS_SEMANA_LABELS,
            "faixas": FAIXAS_HORARIO,
        })

    if not perms.get('pode_editar_horario') and not perms.get('acesso_total'):
        return JsonResponse({"status": "erro", "mensagem": "Sem permissão para alterar a grade de horários."}, status=403)

    try:
        payload = json.loads(request.body.decode('utf-8'))
        ano_post = str(payload.get('ano') or ano).strip()
        semana_post = str(payload.get('semana') or semana).strip()
        grade_json = payload.get('grade') or {'celulas': {}}

        choques = detectar_choques_horario(grade_json)
        registro, _ = GradeHorarioGEAP.objects.update_or_create(
            ano_letivo=ano_post,
            semana_label=semana_post,
            defaults={
                'grade_json': grade_json,
                'atualizado_por': request.user,
            }
        )
        return JsonResponse({
            "status": "ok",
            "choques": choques,
            "atualizado_em": registro.atualizado_em.strftime("%H:%M:%S"),
        })
    except Exception as exc:
        return JsonResponse({"status": "erro", "mensagem": str(exc)}, status=400)


@login_required
def api_dashboard_operacional(request):
    ano = request.GET.get('ano', '2026')
    periodo = request.GET.get('periodo', '1º PERÍODO')
    semana = request.GET.get('semana', 'GRADE PADRÃO')

    agora = timezone.localtime(timezone.now())
    hora_str = agora.strftime("%H:%M")
    weekday = agora.weekday()
    dia_code = DIAS_SEMANA[weekday] if 0 <= weekday <= 4 else 'SEGUNDA'

    faixa_atual = identificar_faixa_atual(hora_str)
    if not faixa_atual:
        if hora_str < '07:30':
            status_momento = 'AGUARDANDO INÍCIO (07:30)'
            tipo_momento = 'PRE_TURNO'
        else:
            status_momento = 'ENCERRADO APÓS SAÍDA (17:00)'
            tipo_momento = 'ENCERRADO'
    else:
        status_momento = f"{faixa_atual['label']} ({faixa_atual['inicio']}–{faixa_atual['fim']})"
        tipo_momento = faixa_atual['tipo']

    grade_reg = GradeHorarioGEAP.objects.filter(ano_letivo=ano, semana_label=semana).first()
    celulas = (grade_reg.grade_json or {}).get('celulas') or {} if grade_reg else {}
    aula_ref = faixa_atual['code'] if (faixa_atual and faixa_atual['tipo'] == 'AULA') else 'AULA_1'

    total_matriculados = 0
    total_faltas_periodo = 0
    saidas_registradas = []
    visitas_registradas = []
    salas_agora = []

    for turma in TURMAS_OFICIAIS:
        reg_t = EstadoSistemaGEAP.objects.filter(turma=turma, periodo=periodo, ano_letivo=ano).first()
        students = (reg_t.dados_json or {}).get('students', []) if (reg_t and reg_t.dados_json) else []
        qtd_alunos = len(students)
        total_matriculados += qtd_alunos

        faltas_turma = 0
        for s in students:
            dias_f = (s.get('faltas') or {}).get('dias') or []
            faltas_turma += sum(1 for d in dias_f if d)

            for r_saida in (s.get('saidas') or {}).get('registros') or []:
                if r_saida.get('data') or r_saida.get('motivo'):
                    saidas_registradas.append({
                        'turma': turma,
                        'aluno': s.get('nome', ''),
                        'data': r_saida.get('data', ''),
                        'horario': r_saida.get('horario', ''),
                        'motivo': r_saida.get('motivo', ''),
                    })

            for r_vis in (s.get('visitas') or {}).get('registros') or []:
                if r_vis.get('data') or r_vis.get('nome'):
                    visitas_registradas.append({
                        'turma': turma,
                        'aluno': s.get('nome', ''),
                        'data': r_vis.get('data', ''),
                        'responsavel': r_vis.get('nome', ''),
                        'motivo': r_vis.get('motivo', ''),
                    })

        total_faltas_periodo += faltas_turma

        cel = celulas.get(f"{dia_code}__{aula_ref}__{turma}") or {}
        salas_agora.append({
            'turma': turma,
            'qtdAlunos': qtd_alunos,
            'professor': (cel.get('professor') or '').strip(),
            'disciplina': (cel.get('disciplina') or '').strip(),
            'conjunta': bool(cel.get('conjunta')),
        })

    return JsonResponse({
        "status": "ok",
        "horaAtual": hora_str,
        "dataHoje": agora.strftime("%d/%m/%Y"),
        "diaSemana": DIAS_SEMANA_LABELS.get(dia_code, dia_code),
        "statusMomento": status_momento,
        "tipoMomento": tipo_momento,
        "aulaReferencia": aula_ref,
        "totalMatriculados": total_matriculados,
        "totalFaltasPeriodo": total_faltas_periodo,
        "saidasCount": len(saidas_registradas),
        "visitasCount": len(visitas_registradas),
        "salasAgora": salas_agora,
        "saidasRecentes": saidas_registradas[:8],
        "visitasRecentes": visitas_registradas[:8],
    })


@login_required
@require_http_methods(["POST"])
def api_importar_xlsx(request):
    perms = obter_permissoes_usuario(request.user)
    if not perms['pode_importar']:
        return JsonResponse({"status": "erro", "mensagem": "Apenas o Trio Gestor pode importar planilhas XLSX."}, status=403)

    arquivo = request.FILES.get('arquivo')
    if not arquivo:
        return JsonResponse({"status": "erro", "mensagem": "Nenhum arquivo .xlsx enviado."}, status=400)

    turma_sel = request.POST.get('turma', '100')
    periodo_sel = request.POST.get('periodo', '1º PERÍODO')
    ano_sel = request.POST.get('ano', '2026')

    try:
        dados_importados = importar_planilha_geap(
            file_obj=arquivo,
            filename=arquivo.name,
            turma_default=turma_sel,
            periodo_default=periodo_sel,
        )
        turma_final = dados_importados['config']['turma']
        periodo_final = dados_importados['config']['periodo']
        ano_final = ano_sel or dados_importados['config'].get('anoLetivo', '2026')
        dados_importados['config']['anoLetivo'] = ano_final

        registro, _ = EstadoSistemaGEAP.objects.update_or_create(
            turma=turma_final,
            periodo=periodo_final,
            ano_letivo=ano_final,
            defaults={
                'dados_json': dados_importados,
                'atualizado_por': request.user,
            }
        )
        return JsonResponse({
            "status": "ok",
            "turma": turma_final,
            "periodo": periodo_final,
            "ano": ano_final,
            "total_estudantes": len(dados_importados['students']),
            "dados": dados_importados,
            "atualizado_em": registro.atualizado_em.strftime("%d/%m/%Y %H:%M:%S"),
        })
    except Exception as exc:
        return JsonResponse({"status": "erro", "mensagem": str(exc)}, status=400)


@login_required
@require_http_methods(["POST"])
def api_upload_foto(request):
    perms = obter_permissoes_usuario(request.user)
    if not (perms['acesso_total'] or perms['pode_editar_secretaria']):
        return JsonResponse({"status": "erro", "mensagem": "Sem permissão para alterar fotos."}, status=403)

    foto = request.FILES.get('foto')
    if not foto:
        return JsonResponse({"status": "erro", "mensagem": "Nenhuma imagem enviada."}, status=400)

    ext = os.path.splitext(foto.name)[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png', '.webp'):
        return JsonResponse({"status": "erro", "mensagem": "Formato inválido. Use JPG, PNG ou WEBP."}, status=400)

    pasta_fotos = os.path.join(settings.MEDIA_ROOT, 'fotos_alunos')
    os.makedirs(pasta_fotos, exist_ok=True)
    nome_arquivo = f"{uuid.uuid4().hex}{ext}"
    caminho = os.path.join(pasta_fotos, nome_arquivo)

    with open(caminho, 'wb+') as destino:
        for chunk in foto.chunks():
            destino.write(chunk)

    url_foto = f"{settings.MEDIA_URL}fotos_alunos/{nome_arquivo}"
    return JsonResponse({"status": "ok", "url": url_foto})
