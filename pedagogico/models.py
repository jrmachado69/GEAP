from django.db import models
from django.contrib.auth.models import User


class EstadoSistemaGEAP(models.Model):
    turma = models.CharField(max_length=30)
    periodo = models.CharField(max_length=30)
    ano_letivo = models.CharField(max_length=10, default='2026')
    dados_json = models.JSONField(default=dict)
    atualizado_por = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('turma', 'periodo', 'ano_letivo')
        verbose_name = 'Estado da Turma/Período'
        verbose_name_plural = 'Estados das Turmas/Períodos'

    def __str__(self):
        return f"Turma {self.turma} - {self.periodo} ({self.ano_letivo})"


class GradeHorarioGEAP(models.Model):
    ano_letivo = models.CharField(max_length=10, default='2026')
    semana_label = models.CharField(max_length=80, default='GRADE PADRÃO')
    grade_json = models.JSONField(default=dict)
    atualizado_por = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('ano_letivo', 'semana_label')
        verbose_name = 'Grade de Horário Semanal'
        verbose_name_plural = 'Grades de Horário Semanais'

    def __str__(self):
        return f"Grade {self.semana_label} ({self.ano_letivo})"


class PerfilAcessoGEAP(models.Model):
    PAPEL_CHOICES = [
        ('GESTOR_GERAL', 'Gestor Geral (Acesso Total)'),
        ('GESTOR_PEDAGOGICO', 'Gestor Pedagógico (Acesso Total)'),
        ('GESTOR_FINANCEIRO', 'Gestor Administrativo/Financeiro (Acesso Total)'),
        ('PCA', 'PCA — Professor Coordenador de Área'),
        ('PROFESSOR', 'Professor(a)'),
        ('SECRETARIA', 'Secretaria Escolar'),
        ('ALUNO', 'Estudante (Somente Leitura Individual)'),
    ]

    AREA_CHOICES = [
        ('NENHUMA', 'Nenhuma (Não é PCA)'),
        ('LINGUAGENS', 'Linguagens, Códigos e suas Tecnologias'),
        ('MATEMATICA', 'Matemática e suas Tecnologias'),
        ('NATUREZA', 'Ciências da Natureza e suas Tecnologias'),
        ('HUMANAS', 'Ciências Humanas e Sociais Aplicadas'),
        ('TECNICA', 'Base Técnica / Parte Diversificada'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='perfil_geap')
    papel = models.CharField(max_length=30, choices=PAPEL_CHOICES, default='PROFESSOR', verbose_name='Cargo / Papel')
    area_pca = models.CharField(
        max_length=20,
        choices=AREA_CHOICES,
        default='NENHUMA',
        verbose_name='Área Coordenada (apenas para PCA)'
    )
    disciplinas_proprias = models.JSONField(
        default=list,
        blank=True,
        verbose_name='Disciplinas Vinculadas ao Docente'
    )
    eh_tutor = models.BooleanField(
        default=False,
        verbose_name='Atua como Professor Tutor?',
        help_text='Habilita a aba "Meus Tutorandos" e permite editar Tutoria/Visitas dos alunos tutorados.'
    )
    nomes_tutorandos = models.TextField(
        blank=True,
        default='',
        verbose_name='Nomes dos Alunos Tutorados (um por linha)',
        help_text='Digite o nome completo de cada aluno tutorado em uma linha.'
    )
    nome_estudante_vinculado = models.CharField(
        max_length=200,
        blank=True,
        default='',
        verbose_name='Nome Completo do Estudante (apenas papel ALUNO)'
    )
    turma_estudante = models.CharField(
        max_length=30,
        blank=True,
        default='100',
        verbose_name='Turma do Estudante (apenas papel ALUNO)'
    )

    class Meta:
        verbose_name = 'Perfil de Acesso GEAP'
        verbose_name_plural = 'Perfis de Acesso GEAP'

    def __str__(self):
        return f"{self.user.username} — {self.get_papel_display()}"
