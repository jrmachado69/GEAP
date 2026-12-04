import copy
import unicodedata
from .calculos import ALL_SUBJECTS, AREA_SUBJECTS_MAP


def norm_nome(val: str) -> str:
    if not val:
        return ''
    s = unicodedata.normalize('NFD', str(val))
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return s.strip().upper()


def obter_permissoes_usuario(user) -> dict:
    all_keys = [s['key'] for s in ALL_SUBJECTS]

    if user.is_superuser:
        return {
            'papel': 'GESTOR_GERAL',
            'papel_label': 'Gestor Geral (Superusuário)',
            'acesso_total': True,
            'pode_importar': True,
            'pode_gerenciar_alunos': True,
            'pode_editar_secretaria': True,
            'pode_editar_conselho': True,
            'pode_editar_horario': True,
            'disciplinas_editaveis': all_keys,
            'eh_tutor': True,
            'tutorandos_norm': [],
            'eh_aluno': False,
            'nome_aluno_norm': '',
            'turma_aluno': '',
        }

    perfil = getattr(user, 'perfil_geap', None)
    if not perfil:
        return {
            'papel': 'VISITANTE',
            'papel_label': 'Somente Leitura',
            'acesso_total': False,
            'pode_importar': False,
            'pode_gerenciar_alunos': False,
            'pode_editar_secretaria': False,
            'pode_editar_conselho': False,
            'pode_editar_horario': False,
            'disciplinas_editaveis': [],
            'eh_tutor': False,
            'tutorandos_norm': [],
            'eh_aluno': False,
            'nome_aluno_norm': '',
            'turma_aluno': '',
        }

    papel = perfil.papel
    is_trio_gestor = papel in ('GESTOR_GERAL', 'GESTOR_PEDAGOGICO', 'GESTOR_FINANCEIRO')

    if is_trio_gestor:
        return {
            'papel': papel,
            'papel_label': perfil.get_papel_display(),
            'acesso_total': True,
            'pode_importar': True,
            'pode_gerenciar_alunos': True,
            'pode_editar_secretaria': True,
            'pode_editar_conselho': True,
            'pode_editar_horario': True,
            'disciplinas_editaveis': all_keys,
            'eh_tutor': perfil.eh_tutor,
            'tutorandos_norm': [norm_nome(x) for x in (perfil.nomes_tutorandos or '').splitlines() if norm_nome(x)],
            'eh_aluno': False,
            'nome_aluno_norm': '',
            'turma_aluno': '',
        }

    if papel == 'SECRETARIA':
        return {
            'papel': 'SECRETARIA',
            'papel_label': 'Secretaria Escolar',
            'acesso_total': False,
            'pode_importar': False,
            'pode_gerenciar_alunos': True,
            'pode_editar_secretaria': True,
            'pode_editar_conselho': False,
            'pode_editar_horario': False,
            'disciplinas_editaveis': [],
            'eh_tutor': False,
            'tutorandos_norm': [],
            'eh_aluno': False,
            'nome_aluno_norm': '',
            'turma_aluno': '',
        }

    if papel == 'ALUNO':
        return {
            'papel': 'ALUNO',
            'papel_label': 'Estudante',
            'acesso_total': False,
            'pode_importar': False,
            'pode_gerenciar_alunos': False,
            'pode_editar_secretaria': False,
            'pode_editar_conselho': False,
            'pode_editar_horario': False,
            'disciplinas_editaveis': [],
            'eh_tutor': False,
            'tutorandos_norm': [],
            'eh_aluno': True,
            'nome_aluno_norm': norm_nome(perfil.nome_estudante_vinculado or user.get_full_name() or user.username),
            'turma_aluno': (perfil.turma_estudante or '100').strip(),
        }

    disc_set = set(perfil.disciplinas_proprias or [])
    if papel == 'PCA' and perfil.area_pca in AREA_SUBJECTS_MAP:
        disc_set.update(AREA_SUBJECTS_MAP[perfil.area_pca])

    tutorandos = [norm_nome(x) for x in (perfil.nomes_tutorandos or '').splitlines() if norm_nome(x)]

    return {
        'papel': papel,
        'papel_label': perfil.get_papel_display(),
        'acesso_total': False,
        'pode_importar': False,
        'pode_gerenciar_alunos': False,
        'pode_editar_secretaria': False,
        'pode_editar_conselho': False,
        'pode_editar_horario': papel == 'PCA',
        'disciplinas_editaveis': sorted(list(disc_set)),
        'eh_tutor': bool(perfil.eh_tutor),
        'tutorandos_norm': tutorandos,
        'eh_aluno': False,
        'nome_aluno_norm': '',
        'turma_aluno': '',
    }


def filtrar_dados_para_aluno(dados_json: dict, perms: dict) -> dict:
    filtrado = copy.deepcopy(dados_json)
    alvo = perms.get('nome_aluno_norm', '')
    students = filtrado.get('students', [])
    filtrado['students'] = [s for s in students if norm_nome(s.get('nome', '')) == alvo]
    if 'config' in filtrado:
        filtrado['config']['aprovacaoOutrasTurmas'] = {}
    return filtrado


def mesclar_alteracoes_seguras(dados_antigos: dict, dados_novos: dict, perms: dict) -> dict:
    if perms.get('acesso_total'):
        return dados_novos

    seguro = copy.deepcopy(dados_antigos)
    papel = perms.get('papel')
    novos_por_id = {s.get('id'): s for s in dados_novos.get('students', [])}

    if papel == 'SECRETARIA':
        ids_antigos = {s.get('id') for s in seguro.get('students', [])}
        for s_novo in dados_novos.get('students', []):
            if s_novo.get('id') and s_novo.get('id') not in ids_antigos:
                for sub in ALL_SUBJECTS:
                    k = sub['key']
                    if k in s_novo.get('notas', {}):
                        for fld in s_novo['notas'][k]:
                            s_novo['notas'][k][fld] = 0
                seguro['students'].append(s_novo)

    for stu_old in seguro.get('students', []):
        stu_new = novos_por_id.get(stu_old.get('id'))
        if not stu_new:
            continue

        if papel == 'SECRETARIA':
            stu_old['nome'] = stu_new.get('nome', stu_old.get('nome'))
            stu_old['foto'] = stu_new.get('foto', stu_old.get('foto'))
            stu_old['basicos'] = stu_new.get('basicos', stu_old.get('basicos'))
            stu_old['documentos'] = stu_new.get('documentos', stu_old.get('documentos'))
            stu_old['endereco'] = stu_new.get('endereco', stu_old.get('endereco'))
            stu_old['matriculas'] = stu_new.get('matriculas', stu_old.get('matriculas'))
            stu_old['saude'] = stu_new.get('saude', stu_old.get('saude'))
            stu_old['faltas'] = stu_new.get('faltas', stu_old.get('faltas'))
            stu_old['saidas'] = stu_new.get('saidas', stu_old.get('saidas'))
            stu_old['visitas'] = stu_new.get('visitas', stu_old.get('visitas'))

        elif papel in ('PCA', 'PROFESSOR'):
            for sub_key in perms.get('disciplinas_editaveis', []):
                if sub_key in stu_new.get('notas', {}):
                    stu_old['notas'][sub_key] = stu_new['notas'][sub_key]

            if perms.get('eh_tutor') and norm_nome(stu_old.get('nome', '')) in perms.get('tutorandos_norm', []):
                stu_old['tutoria'] = stu_new.get('tutoria', stu_old.get('tutoria'))
                stu_old['visitas'] = stu_new.get('visitas', stu_old.get('visitas'))

    return seguro
