import re
import unicodedata
import uuid
from datetime import datetime, date, time
import openpyxl
from .calculos import ALL_SUBJECTS


def normalize_str(val) -> str:
    if val is None:
        return ''
    s = unicodedata.normalize('NFD', str(val))
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return s.strip().upper()


def clean_text(val) -> str:
    if val is None:
        return ''
    if isinstance(val, datetime):
        return val.strftime('%Y-%m-%d')
    if isinstance(val, date):
        return val.strftime('%Y-%m-%d')
    if isinstance(val, time):
        return val.strftime('%H:%M')
    s = str(val).strip()
    if s in ('#N/A', 'NaN', 'None', 'undefined'):
        return ''
    return s


def parse_float(val) -> float:
    if val is None or val == '':
        return 0.0
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip().replace(',', '.')
    try:
        return float(s)
    except ValueError:
        return 0.0


def parse_int(val) -> int:
    return int(round(parse_float(val)))


def criar_estudante_vazio(nome: str) -> dict:
    notas = {}
    for sub in ALL_SUBJECTS:
        if sub['evals'] == 3:
            notas[sub['key']] = {'av1': 0.0, 'rec': 0.0, 'av2': 0.0, 'rec2': 0.0, 'av3': 0.0, 'rec3': 0.0}
        else:
            notas[sub['key']] = {'av1': 0.0, 'rec': 0.0, 'av2': 0.0, 'rec2': 0.0}

    return {
        'id': 'stu_' + uuid.uuid4().hex[:8],
        'nome': clean_text(nome).upper(),
        'foto': {'linkImagem': '', 'linkOriginalDrive': ''},
        'notas': notas,
        'eletivaMulti': {'nota': 0.0, 'nome': ''},
        'conselho': {'status': '', 'anotacoes': ''},
        'protagonismo': {
            'participacao': 'BOM',
            'comportamento': 'BOM',
            'devolutiva': 'BOM',
            'observacoes': '',
            'informacoes': '',
            'registros': [{'data': '', 'horario': '', 'motivo': '', 'deliberacao': ''} for _ in range(6)],
            'semanaAcolhimento': False,
            'semanasProtagonismo': [False] * 5,
        },
        'tutoria': {
            'observacoes': '',
            'sonho': '',
            'tutor': '',
            'registros': [{'data': '', 'tipo': '', 'registro': ''} for _ in range(5)],
        },
        'diversificadas': {
            'estudoOrientado': '',
            'projetoVida': '',
            'eletivaMultisseriada': '',
            'clube': {'nome': '', 'conceito': '', 'funcao': ''},
            'pesquisa': {'nome': '', 'conceito': '', 'linha': ''},
        },
        'avDiagnostica': {
            'entrada': {'ano': '2026', 'entrada': '', 'port': 0, 'mat': 0},
            'seama1': {'ano': '2026', 'nota': 0},
            'processual': {'ano': '2026', 'prt1606': 0, 'mtm2306': 0},
            'seama2': {'prt1706': 0, 'mtm1806': 0},
            'saida': {'ano': '2026', 'saida': '', 'port': 0, 'mat': 0},
        },
        'faltas': {
            'observacao': '',
            'periodoAnterior': 0,
            'dias': [0] * 49,
            'avaliacoes': {'portugues': '', 'matematica': '', 'linguagens': '', 'humanas': '', 'natureza': '', 'justificativas': ''},
            'acompanhamento': [{'data': '', 'justificativa': '', 'informadoPor': '', 'contatoEscola': ''} for _ in range(10)],
        },
        'saidas': {
            'registros': [{'data': '', 'horario': '', 'motivo': '', 'liberadoPor': '', 'servidora': ''} for _ in range(6)],
        },
        'visitas': {
            'registros': [{'mes': '', 'data': '', 'nome': '', 'parentesco': '', 'motivo': ''} for _ in range(4)],
            'plantaoPedagogico': '',
        },
        'basicos': {
            'cpf': '', 'matriculaSiaep': '', 'dataNascimento': '', 'sexo': '', 'raca': '',
            'nomeMae': '', 'profissaoMae': '', 'nomePai': '', 'profissaoPai': '',
            'outroResponsavel': '', 'parentesco': '',
            'contato1': '', 'pertence1': '', 'contato2': '', 'pertence2': '', 'contato3': '', 'pertence3': '',
            'email': '',
        },
        'documentos': {
            'rg': '', 'orgaoEmissor': '', 'uf': 'MA', 'dataEmissao': '',
            'nacionalidade': 'BRASILEIRA', 'estadoCivil': 'SOLTEIRO(A)',
            'municipioNascimento': 'SÃO LUÍS', 'ufNascimento': 'MA',
            'nisResponsavel': '', 'bolsaFamilia': 'NÃO', 'cartaoSus': '',
        },
        'endereco': {
            'moraCom': '', 'logradouro': '', 'numero': '', 'complemento': '',
            'bairro': '', 'tipoImovel': '', 'zonaResidencia': 'URBANA',
            'distanciaEscola': '', 'meioTransporte': '', 'cep': '',
            'contratoEnergia': '', 'municipio': 'SÃO LUÍS', 'estado': 'MA',
        },
        'matriculas': {
            'matriculaSiaep': '',
            'historico': [
                {'data': '', 'anoLetivo': '2026', 'serie': '1ª SÉRIE', 'turma': '100', 'modalidade': 'INTEGRAL', 'responsavel': ''},
                {'data': '', 'anoLetivo': '', 'serie': '', 'turma': '', 'modalidade': '', 'responsavel': ''},
                {'data': '', 'anoLetivo': '', 'serie': '', 'turma': '', 'modalidade': '', 'responsavel': ''},
            ],
            'pendencias': '',
        },
        'saude': {
            'necessidadeEspecial': 'NÃO', 'deficiencia': '', 'usoMedicacao': '',
            'tratamentoMedico': '', 'acompanhamentoEspecializado': '',
            'alergia': '', 'evitaAlimento': '', 'motivoAlimento': '', 'outrasInformacoes': '',
        },
    }


def _find_sheet(wb, target_names: list):
    targets = [normalize_str(n) for n in target_names]
    for name in wb.sheetnames:
        if normalize_str(name) in targets:
            return wb[name]
    return None


def _sheet_rows(ws) -> list:
    if ws is None:
        return []
    return [list(row) for row in ws.iter_rows(values_only=True)]


def _match_subject(header_norm: str):
    if not header_norm or header_norm == 'MEDIA':
        return None
    for sub in ALL_SUBJECTS:
        if normalize_str(sub['label']) == header_norm or normalize_str(sub['short']) == header_norm:
            return sub
        if sub['key'] == 'ED_FINANCEIRA' and 'FINANCEIRA' in header_norm:
            return sub
        if sub['key'] == 'LET_PORT' and 'LETRAMENTO' in header_norm and 'PORT' in header_norm:
            return sub
        if sub['key'] == 'LET_MAT' and 'LETRAMENTO' in header_norm and 'MAT' in header_norm:
            return sub
    return None


def importar_planilha_geap(file_obj, filename: str, turma_default: str = '100', periodo_default: str = '1º PERÍODO') -> dict:
    wb = openpyxl.load_workbook(file_obj, data_only=True)

    turma = turma_default
    periodo = periodo_default

    match_p = re.search(r'([1-4])\s*[º°O]?\s*P', normalize_str(filename))
    if match_p:
        periodo = f"{match_p.group(1)}º PERÍODO"

    config = {
        'escola': '21016283 - CENTRO EDUCA MAIS PADRE JOSÉ BRÁULIO SOUSA AYRES',
        'regional': 'SÃO LUÍS',
        'cidade': 'SÃO LUÍS',
        'turno': 'INTEGRAL',
        'anoLetivo': '2026',
        'periodo': periodo,
        'turma': turma,
        'aprovacaoOutrasTurmas': {},
    }

    rel_rows = _sheet_rows(_find_sheet(wb, ['RELATORIO']))
    if len(rel_rows) >= 6:
        if len(rel_rows[2]) > 2 and clean_text(rel_rows[2][2]):
            config['regional'] = clean_text(rel_rows[2][2])
        if len(rel_rows[2]) > 6 and clean_text(rel_rows[2][6]):
            config['cidade'] = clean_text(rel_rows[2][6])
        if len(rel_rows[3]) > 1 and clean_text(rel_rows[3][1]):
            config['escola'] = clean_text(rel_rows[3][1])
        if len(rel_rows[3]) > 6 and clean_text(rel_rows[3][6]):
            config['turno'] = clean_text(rel_rows[3][6])
        if len(rel_rows[4]) > 2 and clean_text(rel_rows[4][2]):
            turma_val = clean_text(rel_rows[4][2]).removesuffix('.0')
            if turma_val:
                config['turma'] = turma_val

    students_map = {}

    def get_or_create(raw_name):
        nome = clean_text(raw_name).upper()
        if not nome or nome in ('NOME', 'ESTUDANTE') or nome.replace('.', '').isdigit():
            return None
        key = normalize_str(nome)
        if key not in students_map:
            students_map[key] = criar_estudante_vazio(nome)
        return students_map[key]

    notas_rows = _sheet_rows(_find_sheet(wb, ['NOTAS']))
    if len(notas_rows) >= 3:
        r1 = notas_rows[0]
        r2 = notas_rows[1]
        subject_blocks = []
        c = 3
        while c < len(r1):
            sub = _match_subject(normalize_str(r1[c]))
            if sub:
                end_col = c + 1
                while end_col < len(r1) and normalize_str(r1[end_col]) != 'MEDIA':
                    end_col += 1
                subject_blocks.append((sub, c, end_col))
                c = end_col + 1
            else:
                c += 1

        col_eletiva_nota = next((i for i, v in enumerate(r1) if 'ELETIVA MULTI' in normalize_str(v)), -1)
        col_eletiva_nome = next((i for i, v in enumerate(r1) if 'NOME DA ELETIVA' in normalize_str(v)), -1)
        col_conselho = next((i for i, v in enumerate(r1) if normalize_str(v) == 'CONSELHO'), -1)
        col_conselho_anot = next((i for i, v in enumerate(r1) if 'ANOTACOES DO CONSELHO' in normalize_str(v)), -1)

        for row in notas_rows[2:]:
            if not row:
                continue
            stu = get_or_create(row[0])
            if not stu:
                continue
            if len(row) > 2 and clean_text(row[2]):
                stu['foto']['linkOriginalDrive'] = clean_text(row[2])

            for sub, start_col, end_col in subject_blocks:
                last_eval = 'av1'
                for col_idx in range(start_col, min(end_col, len(row))):
                    sub_hdr = normalize_str(r2[col_idx]) if col_idx < len(r2) else ''
                    val = parse_float(row[col_idx])
                    if sub_hdr == 'AV1':
                        stu['notas'][sub['key']]['av1'] = val
                        last_eval = 'av1'
                    elif sub_hdr == 'AV2':
                        stu['notas'][sub['key']]['av2'] = val
                        last_eval = 'av2'
                    elif sub_hdr == 'AV3':
                        stu['notas'][sub['key']]['av3'] = val
                        last_eval = 'av3'
                    elif sub_hdr.startswith('REC'):
                        if last_eval == 'av1':
                            stu['notas'][sub['key']]['rec'] = val
                        elif last_eval == 'av2':
                            stu['notas'][sub['key']]['rec2'] = val
                        elif last_eval == 'av3':
                            stu['notas'][sub['key']]['rec3'] = val

            if col_eletiva_nota > -1 and col_eletiva_nota < len(row):
                stu['eletivaMulti']['nota'] = parse_float(row[col_eletiva_nota])
            if col_eletiva_nome > -1 and col_eletiva_nome < len(row) and clean_text(row[col_eletiva_nome]):
                stu['eletivaMulti']['nome'] = clean_text(row[col_eletiva_nome])
                stu['diversificadas']['eletivaMultisseriada'] = stu['eletivaMulti']['nome']
            if col_conselho > -1 and col_conselho < len(row) and clean_text(row[col_conselho]):
                stu['conselho']['status'] = clean_text(row[col_conselho]).upper()
            if col_conselho_anot > -1 and col_conselho_anot < len(row) and clean_text(row[col_conselho_anot]):
                stu['conselho']['anotacoes'] = clean_text(row[col_conselho_anot])

    for row in _sheet_rows(_find_sheet(wb, ['FOTOS']))[1:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        if len(row) > 1 and clean_text(row[1]):
            stu['foto']['linkImagem'] = clean_text(row[1])
        if len(row) > 2 and clean_text(row[2]):
            stu['foto']['linkOriginalDrive'] = clean_text(row[2])

    for row in _sheet_rows(_find_sheet(wb, ['FALTAS']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        if len(row) > 3 and clean_text(row[3]):
            stu['faltas']['observacao'] = clean_text(row[3])
        if len(row) > 5:
            stu['faltas']['periodoAnterior'] = parse_int(row[5])
        for d in range(49):
            if 6 + d < len(row):
                stu['faltas']['dias'][d] = 1 if parse_float(row[6 + d]) > 0 else 0

    for row in _sheet_rows(_find_sheet(wb, ['conselho de classe', 'CONSELHO']))[5:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        if len(row) > 20 and clean_text(row[20]):
            stu['conselho']['status'] = clean_text(row[20]).upper()
        if len(row) > 21 and clean_text(row[21]):
            stu['conselho']['anotacoes'] = clean_text(row[21])

    for row in _sheet_rows(_find_sheet(wb, ['PROTAGONISMO']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        if len(row) > 4 and clean_text(row[4]):
            stu['protagonismo']['participacao'] = clean_text(row[4]).upper()
        if len(row) > 5 and clean_text(row[5]):
            stu['protagonismo']['comportamento'] = clean_text(row[5]).upper()
        if len(row) > 6 and clean_text(row[6]):
            stu['protagonismo']['devolutiva'] = clean_text(row[6]).upper()
        if len(row) > 7 and clean_text(row[7]):
            stu['protagonismo']['observacoes'] = clean_text(row[7])
        for k in range(6):
            base = 9 + k * 4
            if base + 3 < len(row):
                stu['protagonismo']['registros'][k] = {
                    'data': clean_text(row[base]),
                    'horario': clean_text(row[base + 1]),
                    'motivo': clean_text(row[base + 2]),
                    'deliberacao': clean_text(row[base + 3]),
                }

    for row in _sheet_rows(_find_sheet(wb, ['TUTORIA']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        if len(row) > 1 and clean_text(row[1]):
            stu['tutoria']['observacoes'] = clean_text(row[1])
        if len(row) > 2 and clean_text(row[2]):
            stu['tutoria']['sonho'] = clean_text(row[2])
        if len(row) > 3 and clean_text(row[3]):
            stu['tutoria']['tutor'] = clean_text(row[3])
        for k in range(5):
            base = 4 + k * 3
            if base + 2 < len(row):
                stu['tutoria']['registros'][k] = {
                    'data': clean_text(row[base]),
                    'tipo': clean_text(row[base + 1]),
                    'registro': clean_text(row[base + 2]),
                }

    for row in _sheet_rows(_find_sheet(wb, ['DIVERSIFICADAS']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        if len(row) > 1 and clean_text(row[1]):
            stu['diversificadas']['estudoOrientado'] = clean_text(row[1])
        if len(row) > 2 and clean_text(row[2]):
            stu['diversificadas']['projetoVida'] = clean_text(row[2])
        if len(row) > 3 and clean_text(row[3]):
            stu['diversificadas']['eletivaMultisseriada'] = clean_text(row[3])
            stu['eletivaMulti']['nome'] = clean_text(row[3])
        if len(row) > 6:
            stu['diversificadas']['clube'] = {
                'nome': clean_text(row[4]),
                'conceito': clean_text(row[5]),
                'funcao': clean_text(row[6]),
            }
        if len(row) > 9:
            stu['diversificadas']['pesquisa'] = {
                'nome': clean_text(row[7]),
                'conceito': clean_text(row[8]),
                'linha': clean_text(row[9]),
            }

    for row in _sheet_rows(_find_sheet(wb, ['AVDIAGNOSTICA']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        if len(row) > 4:
            stu['avDiagnostica']['entrada'] = {
                'ano': clean_text(row[1]) or '2026',
                'entrada': clean_text(row[2]),
                'port': parse_int(row[3]),
                'mat': parse_int(row[4]),
            }
        if len(row) > 7:
            stu['avDiagnostica']['seama1'] = {'ano': clean_text(row[6]) or '2026', 'nota': parse_int(row[7])}
        if len(row) > 10:
            stu['avDiagnostica']['processual'] = {
                'ano': clean_text(row[8]) or '2026',
                'prt1606': parse_int(row[9]),
                'mtm2306': parse_int(row[10]),
            }
        if len(row) > 12:
            stu['avDiagnostica']['seama2'] = {'prt1706': parse_int(row[11]), 'mtm1806': parse_int(row[12])}
        if len(row) > 19:
            stu['avDiagnostica']['saida'] = {
                'ano': clean_text(row[16]) or '2026',
                'saida': clean_text(row[17]),
                'port': parse_int(row[18]),
                'mat': parse_int(row[19]),
            }

    for row in _sheet_rows(_find_sheet(wb, ['SAIDAS']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        for k in range(6):
            base = 3 + k * 5
            if base + 4 < len(row):
                stu['saidas']['registros'][k] = {
                    'data': clean_text(row[base]),
                    'horario': clean_text(row[base + 1]),
                    'motivo': clean_text(row[base + 2]),
                    'liberadoPor': clean_text(row[base + 3]),
                    'servidora': clean_text(row[base + 4]),
                }

    for row in _sheet_rows(_find_sheet(wb, ['VISITAS']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu:
            continue
        for k in range(4):
            base = 3 + k * 5
            if base + 4 < len(row):
                stu['visitas']['registros'][k] = {
                    'mes': clean_text(row[base]),
                    'data': clean_text(row[base + 1]),
                    'nome': clean_text(row[base + 2]),
                    'parentesco': clean_text(row[base + 3]),
                    'motivo': clean_text(row[base + 4]),
                }
        if len(row) > 23 and clean_text(row[23]):
            stu['visitas']['plantaoPedagogico'] = clean_text(row[23])

    for row in _sheet_rows(_find_sheet(wb, ['BASICOS']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu or len(row) < 18:
            continue
        stu['basicos'] = {
            'cpf': clean_text(row[1]),
            'matriculaSiaep': stu['basicos'].get('matriculaSiaep', ''),
            'dataNascimento': clean_text(row[2]),
            'sexo': clean_text(row[3]),
            'raca': clean_text(row[4]),
            'nomeMae': clean_text(row[5]),
            'profissaoMae': clean_text(row[6]),
            'nomePai': clean_text(row[7]),
            'profissaoPai': clean_text(row[8]),
            'outroResponsavel': clean_text(row[9]),
            'parentesco': clean_text(row[10]),
            'contato1': clean_text(row[11]),
            'pertence1': clean_text(row[12]),
            'contato2': clean_text(row[13]),
            'pertence2': clean_text(row[14]),
            'contato3': clean_text(row[15]),
            'pertence3': clean_text(row[16]),
            'email': clean_text(row[17]),
        }

    for row in _sheet_rows(_find_sheet(wb, ['DOCUMENTOS']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu or len(row) < 12:
            continue
        stu['documentos'] = {
            'rg': clean_text(row[1]),
            'orgaoEmissor': clean_text(row[2]),
            'uf': clean_text(row[3]) or 'MA',
            'dataEmissao': clean_text(row[4]),
            'nacionalidade': clean_text(row[5]) or 'BRASILEIRA',
            'estadoCivil': clean_text(row[6]) or 'SOLTEIRO(A)',
            'municipioNascimento': clean_text(row[7]) or 'SÃO LUÍS',
            'ufNascimento': clean_text(row[8]) or 'MA',
            'nisResponsavel': clean_text(row[9]),
            'bolsaFamilia': clean_text(row[10]) or 'NÃO',
            'cartaoSus': clean_text(row[11]),
        }

    for row in _sheet_rows(_find_sheet(wb, ['ENDERECO']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu or len(row) < 14:
            continue
        stu['endereco'] = {
            'moraCom': clean_text(row[1]),
            'logradouro': clean_text(row[2]),
            'numero': clean_text(row[3]),
            'complemento': clean_text(row[4]),
            'bairro': clean_text(row[5]),
            'tipoImovel': clean_text(row[6]),
            'zonaResidencia': clean_text(row[7]) or 'URBANA',
            'distanciaEscola': clean_text(row[8]),
            'meioTransporte': clean_text(row[9]),
            'cep': clean_text(row[10]),
            'contratoEnergia': clean_text(row[11]),
            'municipio': clean_text(row[12]) or 'SÃO LUÍS',
            'estado': clean_text(row[13]) or 'MA',
        }

    for row in _sheet_rows(_find_sheet(wb, ['SAUDE']))[2:]:
        if not row:
            continue
        stu = get_or_create(row[0])
        if not stu or len(row) < 10:
            continue
        stu['saude'] = {
            'necessidadeEspecial': clean_text(row[1]).upper() or 'NÃO',
            'deficiencia': clean_text(row[2]),
            'usoMedicacao': clean_text(row[3]),
            'tratamentoMedico': clean_text(row[4]),
            'acompanhamentoEspecializado': clean_text(row[5]),
            'alergia': clean_text(row[6]),
            'evitaAlimento': clean_text(row[7]),
            'motivoAlimento': clean_text(row[8]),
            'outrasInformacoes': clean_text(row[9]),
        }

    students = list(students_map.values())
    if not students:
        raise ValueError("Nenhum estudante encontrado na planilha enviada.")

    return {
        'config': config,
        'students': students,
        'ui': {
            'activeTab': 'dashboard',
            'selectedStudentId': students[0]['id'],
            'searchQuery': '',
            'statusFilter': 'TODOS',
        },
    }
