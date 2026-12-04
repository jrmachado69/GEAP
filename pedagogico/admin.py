from django import forms
from django.contrib import admin
from .models import EstadoSistemaGEAP, PerfilAcessoGEAP, GradeHorarioGEAP
from .services.calculos import ALL_SUBJECTS

DISCIPLINA_CHOICES = [(s['key'], s['label']) for s in ALL_SUBJECTS]


class PerfilAcessoGEAPForm(forms.ModelForm):
    disciplinas_proprias = forms.MultipleChoiceField(
        choices=DISCIPLINA_CHOICES,
        widget=forms.CheckboxSelectMultiple,
        required=False,
        label='Disciplinas que o docente ministra'
    )

    class Meta:
        model = PerfilAcessoGEAP
        fields = '__all__'


@admin.register(PerfilAcessoGEAP)
class PerfilAcessoGEAPAdmin(admin.ModelAdmin):
    form = PerfilAcessoGEAPForm
    list_display = ('user', 'papel', 'area_pca', 'eh_tutor', 'turma_estudante')
    list_filter = ('papel', 'area_pca', 'eh_tutor')
    search_fields = ('user__username', 'user__first_name', 'nome_estudante_vinculado')
    fieldsets = (
        ('Usuário e Papel Principal', {
            'fields': ('user', 'papel')
        }),
        ('Vínculo Docente / PCA', {
            'fields': ('area_pca', 'disciplinas_proprias')
        }),
        ('Vínculo de Tutoria', {
            'fields': ('eh_tutor', 'nomes_tutorandos')
        }),
        ('Vínculo de Estudante (apenas quando papel = ALUNO)', {
            'fields': ('nome_estudante_vinculado', 'turma_estudante')
        }),
    )


@admin.register(EstadoSistemaGEAP)
class EstadoSistemaGEAPAdmin(admin.ModelAdmin):
    list_display = ('turma', 'periodo', 'ano_letivo', 'atualizado_por', 'atualizado_em')
    list_filter = ('periodo', 'ano_letivo', 'turma')


@admin.register(GradeHorarioGEAP)
class GradeHorarioGEAPAdmin(admin.ModelAdmin):
    list_display = ('semana_label', 'ano_letivo', 'atualizado_por', 'atualizado_em')
    list_filter = ('ano_letivo',)
